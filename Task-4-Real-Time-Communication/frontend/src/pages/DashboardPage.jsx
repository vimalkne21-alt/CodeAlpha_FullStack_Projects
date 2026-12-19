import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { Video, KeyRound, Plus, LogIn } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

export default function DashboardPage() {
  const { token, user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [joinRoomId, setJoinRoomId] = useState('');
  const [joinPasscode, setJoinPasscode] = useState('');

  const [createTitle, setCreateTitle] = useState('');
  const [createPasscode, setCreatePasscode] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreateMeeting = async (e) => {
    e.preventDefault();
    if (!token) return navigate('/login');
    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/meetings/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ title: createTitle, passcode: createPasscode })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create meeting');

      navigate(`/room/${data.roomId}`);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinMeeting = async (e) => {
    e.preventDefault();
    if (!token) return navigate('/login');
    if (!joinRoomId.trim()) return;

    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/meetings/join', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ roomId: joinRoomId.trim(), passcode: joinPasscode })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Join failed');

      navigate(`/room/${data.meeting.roomId}`);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '3rem 0', maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '0.75rem', color: '#f8fafc' }}>
          Real-Time Video Conferencing & Collaboration
        </h1>
        <p style={{ color: '#94a3b8', fontSize: '1.1rem', maxWidth: '600px', margin: '0 auto' }}>
          Connect seamlessly with WebRTC multi-user video calling, screen sharing, live collaborative whiteboard, and secure file sharing.
        </p>
      </div>

      {errorMsg && <div className="alert-error">{errorMsg}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
        {/* Create Meeting Card */}
        <div className="card" style={{ padding: '2rem' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '0.75rem', background: '#0284c7', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
            <Video size={24} />
          </div>
          <h3 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '0.5rem' }}>Start New Meeting</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '1.5rem' }}>Create an instant meeting room ID with optional passcode.</p>

          <form onSubmit={handleCreateMeeting} style={{ display: 'grid', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Meeting Topic</label>
              <input type="text" className="form-input" placeholder="e.g. Architecture Sync" value={createTitle} onChange={(e) => setCreateTitle(e.target.value)} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Passcode (Optional)</label>
              <input type="password" className="form-input" placeholder="••••" value={createPasscode} onChange={(e) => setCreatePasscode(e.target.value)} />
            </div>

            <button type="submit" disabled={loading} className="btn btn-primary" style={{ padding: '0.75rem', marginTop: '0.5rem' }}>
              <Plus size={18} /> {loading ? 'Creating Room...' : 'Create Meeting'}
            </button>
          </form>
        </div>

        {/* Join Meeting Card */}
        <div className="card" style={{ padding: '2rem' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '0.75rem', background: '#334155', color: '#38bdf8', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
            <KeyRound size={24} />
          </div>
          <h3 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '0.5rem' }}>Join Meeting</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '1.5rem' }}>Enter an active 9-character room ID to join video room.</p>

          <form onSubmit={handleJoinMeeting} style={{ display: 'grid', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Room ID</label>
              <input type="text" required className="form-input" placeholder="e.g. abc-def-ghi" value={joinRoomId} onChange={(e) => setJoinRoomId(e.target.value)} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>Passcode (If required)</label>
              <input type="password" className="form-input" placeholder="••••" value={joinPasscode} onChange={(e) => setJoinPasscode(e.target.value)} />
            </div>

            <button type="submit" disabled={loading} className="btn btn-secondary" style={{ padding: '0.75rem', marginTop: '0.5rem' }}>
              <LogIn size={18} /> {loading ? 'Joining...' : 'Join Meeting'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
