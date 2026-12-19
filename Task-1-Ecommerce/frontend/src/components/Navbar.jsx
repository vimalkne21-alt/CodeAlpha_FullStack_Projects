import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, ShoppingCart, User, LogOut, PackageCheck, Shield } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { CartContext } from '../context/CartContext';

export default function Navbar() {
  const { user, logout, isAdmin } = useContext(AuthContext);
  const { cartCount } = useContext(CartContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="container nav-container">
        <Link to="/" className="logo">
          <ShoppingBag size={24} />
          <span>CodeAlpha Store</span>
        </Link>

        <div className="nav-links">
          <Link to="/products" className="nav-item">Products</Link>

          <Link to="/cart" className="nav-item" style={{ display: 'flex', alignItems: 'center' }}>
            <ShoppingCart size={18} style={{ marginRight: '4px' }} />
            Cart
            {cartCount > 0 && <span className="badge">{cartCount}</span>}
          </Link>

          {user ? (
            <>
              <Link to="/profile" className="nav-item" style={{ display: 'flex', alignItems: 'center' }}>
                <User size={18} style={{ marginRight: '4px' }} />
                {user.name}
              </Link>

              {isAdmin && (
                <Link to="/admin/products" className="nav-item" style={{ color: '#2563eb', fontWeight: 600 }}>
                  <Shield size={16} style={{ display: 'inline', marginRight: '4px' }} />
                  Admin Dashboard
                </Link>
              )}

              <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
                <LogOut size={16} /> Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-item">Login</Link>
              <Link to="/register" className="btn btn-primary" style={{ padding: '0.4rem 0.9rem', fontSize: '0.9rem' }}>
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
