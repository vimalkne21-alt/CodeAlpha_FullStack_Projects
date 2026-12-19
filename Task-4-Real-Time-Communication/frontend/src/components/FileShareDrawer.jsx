import React, { useState, useEffect, useContext } from 'react';
import { UploadCloud, Download, FileText, CheckCircle2 } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

export default function FileShareDrawer({ socket, roomId }) {
  const { token } = useContext(AuthContext);
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const fetchFiles = async () => {
    if (!token) return;
    try {
      const res = await fetch(`/api/files/room/${roomId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setFiles(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchFiles();

    if (socket) {
      socket.on('fileShared', ({ file }) => {
        setFiles(prev => [file, ...prev.filter(f => f._id !== file._id)]);
      });
    }

    return () => {
      if (socket) socket.off('fileShared');
    };
  }, [roomId, socket, token]);

  const handleFileUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) return;
    setUploading(true);
    setErrorMsg('');
    setSuccessMsg('');

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('roomId', roomId);

    try {
      const res = await fetch('/api/files/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');

      setFiles([data, ...files]);
      setSelectedFile(null);
      setSuccessMsg('File uploaded and shared with room!');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (fileId, originalName) => {
    try {
      const res = await fetch(`/api/files/download/${fileId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) throw new Error('Download failed');

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = originalName;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="card" style={{ padding: '1.25rem', marginTop: '1.5rem', background: '#1e293b' }}>
      <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <UploadCloud size={18} color="#38bdf8" /> Real-Time Meeting File Sharing
      </h3>

      {errorMsg && <div className="alert-error">{errorMsg}</div>}
      {successMsg && <p style={{ color: '#4ade80', fontSize: '0.85rem', marginBottom: '0.5rem', fontWeight: 600 }}>{successMsg}</p>}

      {/* Upload Form */}
      <form onSubmit={handleFileUpload} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <input
          type="file"
          onChange={(e) => setSelectedFile(e.target.files[0])}
          style={{ fontSize: '0.85rem', color: '#cbd5e1' }}
        />

        <button type="submit" disabled={uploading || !selectedFile} className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}>
          {uploading ? 'Uploading...' : 'Share File (Max 10MB)'}
        </button>
      </form>

      {/* File List */}
      <div style={{ display: 'grid', gap: '0.5rem' }}>
        {files.length === 0 ? (
          <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>No files shared in this meeting yet.</p>
        ) : (
          files.map(f => (
            <div key={f._id} style={{ background: '#0f172a', padding: '0.75rem 1rem', borderRadius: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', border: '1px solid #334155' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FileText size={16} color="#38bdf8" />
                <div>
                  <div style={{ fontWeight: 600 }}>{f.originalName}</div>
                  <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                    {(f.fileSize / 1024).toFixed(1)} KB • Uploaded by {f.uploader?.name || 'Participant'}
                  </span>
                </div>
              </div>

              <button onClick={() => handleDownload(f._id, f.originalName)} className="btn btn-secondary" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}>
                <Download size={14} /> Download
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
