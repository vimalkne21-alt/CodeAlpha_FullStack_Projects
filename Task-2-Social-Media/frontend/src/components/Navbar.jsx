import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Share2, Compass, Home, User, LogOut, PlusSquare } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

export default function Navbar({ onOpenCreateModal }) {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  return (
    <nav className="navbar">
      <div className="container nav-container">
        <Link to="/" className="logo">
          <Share2 size={26} />
          <span>SocialConnect</span>
        </Link>

        <div className="nav-links">
          <Link to="/" className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600 }}>
            <Home size={18} /> Feed
          </Link>
          <Link to="/explore" className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600 }}>
            <Compass size={18} /> Explore
          </Link>

          {user ? (
            <>
              <button onClick={onOpenCreateModal} className="btn btn-primary" style={{ padding: '0.4rem 0.9rem', fontSize: '0.85rem' }}>
                <PlusSquare size={16} /> New Post
              </button>

              <Link to={`/profile/${user.username}`} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <img src={user.avatarUrl} alt={user.name} className="avatar" style={{ width: '32px', height: '32px' }} />
                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{user.name}</span>
              </Link>

              <button onClick={() => { logout(); navigate('/login'); }} className="btn btn-secondary" style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem' }}>
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-secondary">Login</Link>
              <Link to="/register" className="btn btn-primary">Sign Up</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
