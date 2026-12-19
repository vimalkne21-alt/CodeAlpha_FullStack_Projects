import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';

export default function ExplorePage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchUsers = async (searchQuery = '') => {
    setLoading(true);
    try {
      const url = searchQuery.trim()
        ? `/api/users/search?q=${encodeURIComponent(searchQuery.trim())}`
        : '/api/users/search';
      const res = await fetch(url);
      const data = await res.json();
      setResults(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleSearch = async (e) => {
    e.preventDefault();
    fetchUsers(query);
  };

  return (
    <div style={{ padding: '2rem 0', maxWidth: '640px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '1.5rem' }}>Explore Users & Community</h1>

      <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem' }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input
            type="text"
            className="form-input"
            placeholder="Search creators by name or @username..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ paddingLeft: '2.5rem' }}
          />
        </div>
        <button type="submit" className="btn btn-primary">
          Search
        </button>
      </form>

      {loading ? (
        <p style={{ textAlign: 'center', color: '#64748b' }}>Searching users...</p>
      ) : results.length > 0 ? (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {results.map(u => (
            <div key={u._id} className="card" style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Link to={`/profile/${u.username}`} style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <img src={u.avatarUrl} alt={u.name} className="avatar" />
                <div>
                  <h4 style={{ fontWeight: 700, fontSize: '0.95rem' }}>{u.name}</h4>
                  <p style={{ fontSize: '0.8rem', color: '#64748b' }}>@{u.username}</p>
                </div>
              </Link>
              <Link to={`/profile/${u.username}`} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
                View Profile
              </Link>
            </div>
          ))}
        </div>
      ) : (
        <div className="card" style={{ padding: '3rem 1rem', textAlign: 'center', color: '#64748b' }}>
          Type a name or username above to discover developers & creators.
        </div>
      )}
    </div>
  );
}
