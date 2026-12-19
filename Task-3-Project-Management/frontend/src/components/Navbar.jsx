import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Kanban, LogOut, Plus, User } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

export default function Navbar({ onOpenCreateProject }) {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  return (
    <nav className="navbar">
      <div className="container nav-container">
        <Link to="/" className="logo">
          <Kanban size={26} />
          <span>CodeAlpha TaskFlow</span>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {user ? (
            <>
              <button onClick={onOpenCreateProject} className="btn btn-primary" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }}>
                <Plus size={16} /> New Project
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', fontWeight: 600 }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#e0f2fe', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
                  {user.name[0]}
                </div>
                <span>{user.name}</span>
              </div>

              <button onClick={() => { logout(); navigate('/login'); }} className="btn btn-secondary" style={{ padding: '0.4rem 0.7rem' }}>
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
