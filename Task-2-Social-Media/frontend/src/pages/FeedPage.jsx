import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import PostCard from '../components/PostCard';
import CreatePostModal from '../components/CreatePostModal';
import { Sparkles, Users, Image as ImageIcon } from 'lucide-react';

export default function FeedPage({ isCreateOpen, setIsCreateOpen }) {
  const { user, token } = useContext(AuthContext);
  const [posts, setPosts] = useState([]);
  const [feedType, setFeedType] = useState('all');
  const [loading, setLoading] = useState(true);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const headers = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`/api/posts?feedType=${feedType}`, { headers });
      const data = await res.json();
      setPosts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch posts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [feedType, token]);

  const handlePostCreated = (newPost) => {
    setPosts([newPost, ...posts]);
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Delete this post?')) return;
    try {
      const res = await fetch(`/api/posts/${postId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setPosts(posts.filter(p => p._id !== postId));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdatePost = (updatedPost) => {
    setPosts(posts.map(p => (p._id === updatedPost._id ? { ...p, ...updatedPost } : p)));
  };

  return (
    <div style={{ padding: '2rem 0', maxWidth: '680px', margin: '0 auto' }}>
      {/* Create Post Prompt Card */}
      {user && (
        <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <img src={user.avatarUrl} alt={user.name} className="avatar" />
          <button
            onClick={() => setIsCreateOpen(true)}
            style={{ flex: 1, background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '2rem', padding: '0.7rem 1.2rem', textAlign: 'left', color: '#64748b', fontSize: '0.9rem', cursor: 'pointer' }}
          >
            What's on your mind, {user.name.split(' ')[0]}?
          </button>
        </div>
      )}

      {/* Feed Filter Tabs */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid #cbd5e1', paddingBottom: '0.5rem' }}>
        <button
          onClick={() => setFeedType('all')}
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.95rem', fontWeight: 700, color: feedType === 'all' ? '#6366f1' : '#64748b', display: 'flex', alignItems: 'center', gap: '0.3rem', borderBottom: feedType === 'all' ? '2px solid #6366f1' : 'none', paddingBottom: '0.5rem' }}
        >
          <Sparkles size={16} /> Discover All
        </button>
        {user && (
          <button
            onClick={() => setFeedType('following')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.95rem', fontWeight: 700, color: feedType === 'following' ? '#6366f1' : '#64748b', display: 'flex', alignItems: 'center', gap: '0.3rem', borderBottom: feedType === 'following' ? '2px solid #6366f1' : 'none', paddingBottom: '0.5rem' }}
          >
            <Users size={16} /> Following Feed
          </button>
        )}
      </div>

      {loading ? (
        <p style={{ textAlign: 'center', color: '#64748b' }}>Loading feed posts...</p>
      ) : posts.length === 0 ? (
        <div className="card" style={{ padding: '3rem 1rem', textAlign: 'center' }}>
          <p style={{ color: '#64748b' }}>No posts to show right now.</p>
        </div>
      ) : (
        posts.map(post => (
          <PostCard key={post._id} post={post} onDeletePost={handleDeletePost} onUpdatePost={handleUpdatePost} />
        ))
      )}

      <CreatePostModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onPostCreated={handlePostCreated}
      />
    </div>
  );
}
