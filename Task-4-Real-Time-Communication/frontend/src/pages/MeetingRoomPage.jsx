import React, { useState, useEffect, useRef, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import {
  Mic, MicOff, Video as VideoIcon, VideoOff, Monitor, PhoneOff,
  Edit2, UploadCloud, Users, Copy, Check
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import Whiteboard from '../components/Whiteboard';
import FileShareDrawer from '../components/FileShareDrawer';

export default function MeetingRoomPage() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user, token } = useContext(AuthContext);

  const [socket, setSocket] = useState(null);
  const [meeting, setMeeting] = useState(null);

  // Local Media Stream & Controls
  const [localStream, setLocalStream] = useState(null);
  const [micEnabled, setMicEnabled] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);

  // Remote WebRTC Peers
  const [remoteStreams, setRemoteStreams] = useState({});
  const [participants, setParticipants] = useState([]);

  // Active Tab View: Video Grid | Whiteboard | File Share
  const [activeTab, setActiveTab] = useState('video');
  const [copied, setCopied] = useState(false);

  const localVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const socketRef = useRef(null);
  const peerConnectionsRef = useRef({});
  const [mediaError, setMediaError] = useState('');

  // STUN/TURN Servers configuration for WebRTC NAT traversal
  const iceServers = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ];
  if (import.meta.env.VITE_TURN_URL) {
    iceServers.push({
      urls: import.meta.env.VITE_TURN_URL,
      username: import.meta.env.VITE_TURN_USERNAME || '',
      credential: import.meta.env.VITE_TURN_CREDENTIAL || ''
    });
  }
  const rtcConfig = { iceServers };

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }

    let isCancelled = false;

    // 1. Fetch meeting info
    fetch(`/api/meetings/${roomId}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (!isCancelled) setMeeting(data);
      })
      .catch(err => console.error(err));

    // 2. Initialize Local Audio/Video Media (gracefully fall back if unavailable)
    const initRoom = async () => {
      let stream = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (isCancelled) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        localStreamRef.current = stream;
        setLocalStream(stream);
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.warn('Camera/microphone unavailable:', err);
        if (!isCancelled) {
          setMediaError('Camera/microphone unavailable. Joined in listen/collaboration mode.');
        }
      }

      if (isCancelled) return;

      // 3. Setup Socket.IO WebRTC Signaling
      const socketUrl = import.meta.env.VITE_SOCKET_URL || window.location.origin;
      const newSocket = io(socketUrl, { transports: ['websocket', 'polling'] });
      socketRef.current = newSocket;
      setSocket(newSocket);

      newSocket.emit('joinRoom', { roomId, user });

      // Event: Existing Participants when joining
      newSocket.on('existingParticipants', (usersList) => {
        setParticipants(usersList);
        usersList.forEach(({ socketId }) => {
          if (socketId !== newSocket.id) {
            createPeerConnection(socketId, newSocket, stream);
          }
        });
      });

      // Event: New User Joined
      newSocket.on('userConnected', ({ socketId, user: newUser }) => {
        setParticipants(prev => [...prev.filter(p => p.socketId !== socketId), { socketId, user: newUser }]);
      });

      // Event: Receive Offer
      newSocket.on('webrtcOffer', async ({ senderSocketId, offer }) => {
        const pc = getOrCreatePeerConnection(senderSocketId, newSocket, stream);
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        newSocket.emit('webrtcAnswer', { targetSocketId: senderSocketId, answer });
      });

      // Event: Receive Answer
      newSocket.on('webrtcAnswer', async ({ senderSocketId, answer }) => {
        const pc = peerConnectionsRef.current[senderSocketId];
        if (pc) {
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
        }
      });

      // Event: Receive ICE Candidate
      newSocket.on('webrtcIceCandidate', async ({ senderSocketId, candidate }) => {
        const pc = peerConnectionsRef.current[senderSocketId];
        if (pc && candidate) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
          } catch (e) {
            console.error('ICE Candidate Error:', e);
          }
        }
      });

      // Event: User Disconnected
      newSocket.on('userDisconnected', ({ socketId }) => {
        if (peerConnectionsRef.current[socketId]) {
          peerConnectionsRef.current[socketId].close();
          delete peerConnectionsRef.current[socketId];
        }
        setRemoteStreams(prev => {
          const next = { ...prev };
          delete next[socketId];
          return next;
        });
        setParticipants(prev => prev.filter(p => p.socketId !== socketId));
      });
    };

    initRoom();

    return () => {
      isCancelled = true;
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
        localStreamRef.current = null;
      }
      Object.values(peerConnectionsRef.current).forEach(pc => pc.close());
      peerConnectionsRef.current = {};
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [roomId, token]);

  const createPeerConnection = async (targetSocketId, socketInstance, stream) => {
    const pc = getOrCreatePeerConnection(targetSocketId, socketInstance, stream);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    socketInstance.emit('webrtcOffer', { targetSocketId, offer });
  };

  const getOrCreatePeerConnection = (targetSocketId, socketInstance, stream) => {
    if (peerConnectionsRef.current[targetSocketId]) {
      return peerConnectionsRef.current[targetSocketId];
    }

    const pc = new RTCPeerConnection(rtcConfig);
    peerConnectionsRef.current[targetSocketId] = pc;

    // Add local tracks to peer connection
    if (stream) {
      stream.getTracks().forEach(track => pc.addTrack(track, stream));
    }

    // Handle ICE Candidates
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socketInstance.emit('webrtcIceCandidate', {
          targetSocketId,
          candidate: event.candidate
        });
      }
    };

    // Handle incoming remote media stream
    pc.ontrack = (event) => {
      setRemoteStreams(prev => ({
        ...prev,
        [targetSocketId]: event.streams[0]
      }));
    };

    return pc;
  };

  // Toggle Mic Audio
  const toggleMic = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setMicEnabled(audioTrack.enabled);
      }
    }
  };

  // Toggle Camera Video
  const toggleCamera = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setCameraEnabled(videoTrack.enabled);
      }
    }
  };

  // Screen Sharing via Display Media API
  const toggleScreenShare = async () => {
    if (!isScreenSharing) {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const screenTrack = screenStream.getVideoTracks()[0];

        // Replace video track in peer connections
        Object.values(peerConnectionsRef.current).forEach(pc => {
          const sender = pc.getSenders().find(s => s.track?.kind === 'video');
          if (sender) sender.replaceTrack(screenTrack);
        });

        if (localVideoRef.current) localVideoRef.current.srcObject = screenStream;
        setIsScreenSharing(true);

        screenTrack.onended = () => {
          stopScreenSharing();
        };
      } catch (err) {
        console.error('Screen share error:', err);
      }
    } else {
      stopScreenSharing();
    }
  };

  const stopScreenSharing = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      Object.values(peerConnectionsRef.current).forEach(pc => {
        const sender = pc.getSenders().find(s => s.track?.kind === 'video');
        if (sender) sender.replaceTrack(videoTrack);
      });
      if (localVideoRef.current) localVideoRef.current.srcObject = localStream;
    }
    setIsScreenSharing(false);
  };

  const handleLeaveMeeting = () => {
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
    }
    navigate('/');
  };

  const copyRoomLink = () => {
    navigator.clipboard.writeText(roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ padding: '1.5rem 0', minHeight: 'calc(100vh - 4rem)', display: 'flex', flexDirection: 'column' }}>
      {/* Top Controls Bar */}
      <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{meeting?.title || 'Video Meeting'}</h2>
          <span style={{ fontSize: '0.85rem', color: '#38bdf8', fontWeight: 600 }}>Room ID: {roomId}</span>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button onClick={copyRoomLink} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
            {copied ? <Check size={16} color="#4ade80" /> : <Copy size={16} />}
            {copied ? 'Room ID Copied' : 'Copy Room ID'}
          </button>

          {/* Navigation Tabs */}
          <div style={{ background: '#0f172a', padding: '0.25rem', borderRadius: '0.5rem', display: 'flex', gap: '0.25rem' }}>
            <button onClick={() => setActiveTab('video')} className={`btn ${activeTab === 'video' ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}>
              <VideoIcon size={14} /> Video Call
            </button>
            <button onClick={() => setActiveTab('whiteboard')} className={`btn ${activeTab === 'whiteboard' ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}>
              <Edit2 size={14} /> Whiteboard
            </button>
            <button onClick={() => setActiveTab('files')} className={`btn ${activeTab === 'files' ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}>
              <UploadCloud size={14} /> Files
            </button>
          </div>
        </div>
      </div>

      {/* Main View Area */}
      <div style={{ flex: 1 }}>
        {activeTab === 'video' && (
          <div>
            <div className="video-grid">
              {/* Local Participant Video Card */}
              <div className="video-container">
                <video ref={localVideoRef} autoPlay playsInline muted className="video-element" />
                <div className="video-overlay">
                  {user?.name || 'You'} (Host) {!micEnabled && '🔇'}
                </div>
              </div>

              {/* Remote Participant WebRTC Streams */}
              {Object.keys(remoteStreams).map(socketId => (
                <div key={socketId} className="video-container">
                  <video
                    autoPlay
                    playsInline
                    ref={el => { if (el && remoteStreams[socketId]) el.srcObject = remoteStreams[socketId]; }}
                    className="video-element"
                  />
                  <div className="video-overlay">
                    {participants.find(p => p.socketId === socketId)?.user?.name || 'Remote Participant'}
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Floating Control Dock */}
            <div className="card" style={{ padding: '0.75rem 1.5rem', margin: '0 auto', maxWidth: '420px', display: 'flex', justifyContent: 'center', gap: '1rem', background: '#1e293b' }}>
              <button onClick={toggleMic} className={`btn ${micEnabled ? 'btn-secondary' : 'btn-danger'}`} style={{ borderRadius: '50%', width: '48px', height: '48px', padding: 0 }}>
                {micEnabled ? <Mic size={20} /> : <MicOff size={20} />}
              </button>

              <button onClick={toggleCamera} className={`btn ${cameraEnabled ? 'btn-secondary' : 'btn-danger'}`} style={{ borderRadius: '50%', width: '48px', height: '48px', padding: 0 }}>
                {cameraEnabled ? <VideoIcon size={20} /> : <VideoOff size={20} />}
              </button>

              <button onClick={toggleScreenShare} className={`btn ${isScreenSharing ? 'btn-primary' : 'btn-secondary'}`} style={{ borderRadius: '50%', width: '48px', height: '48px', padding: 0 }}>
                <Monitor size={20} />
              </button>

              <button onClick={handleLeaveMeeting} className="btn btn-danger" style={{ borderRadius: '50%', width: '48px', height: '48px', padding: 0 }}>
                <PhoneOff size={20} />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'whiteboard' && (
          <Whiteboard socket={socket} roomId={roomId} />
        )}

        {activeTab === 'files' && (
          <FileShareDrawer socket={socket} roomId={roomId} />
        )}
      </div>
    </div>
  );
}
