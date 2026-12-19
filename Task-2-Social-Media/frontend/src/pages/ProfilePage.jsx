import React, { useState, useEffect, useContext } from 'react';
import { useParams, Link } from 'react-router-dom';
import { UserPlus, UserCheck, Edit3, X } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import PostCard from '../components/PostCard';

export default function ProfilePage() {
  const { username } = useParams();
  const { user: currentUser, token, updateUser } = useContext(AuthContext);

  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);

  // Followers / Following modal
  const [followModal, setFollowModal] = useState({ open: false, title: '', users: [] });

  // Profile Edit modal
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', bio: '', avatarUrl: '', website: '' });

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const headers = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`/api/users/profile/${username}`, { headers });
      const data = await res.json();
      if (res.ok) {
        setProfileData(data);
        setIsFollowing(data.isFollowing);
        setFollowersCount(data.stats.followersCount);
        setEditForm({
          name: data.user.name,
          bio: data.user.bio || '',
          avatarUrl: data.user.avatarUrl || '',
          website: data.user.website || ''
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [username, token]);

  const handleFollowToggle = async () => {
    if (!token) return alert('Please login to follow users.');
    try {
      const res = await fetch(`/api/users/follow/${profileData.user._id}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setIsFollowing(data.isFollowing);
        setFollowersCount(data.followersCount);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(editForm)
      });
      const data = await res.json();
      if (res.ok) {
        setProfileData(prev => ({ ...prev, user: data }));
        updateUser(data);
        setIsEditing(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openFollowList = async (type) => {
    try {
      const res = await fetch(`/api/users/${profileData.user._id}/${type}`);
      const data = await res.json();
      if (res.ok) {
        setFollowModal({
          open: true,
          title: type === 'followers' ? 'Followers' : 'Following',
          users: Array.isArray(data) ? data : []
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Delete this post?')) return;
    try {
      const res = await fetch(`/api/posts/${postId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setProfileData(prev => ({
          ...prev,
          posts: prev.posts.filter(p => p._id !== postId),
          stats: { ...prev.stats, postsCount: Math.max(0, prev.stats.postsCount - 1) }
        }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdatePost = (updatedPost) => {
    setProfileData(prev => ({
      ...prev,
      posts: prev.posts.map(p => (p._id === updatedPost._id ? { ...p, ...updatedPost } : p))
    }));
  };

  if (loading) return <div style={{ padding: '3rem 0', textAlign: 'center' }}>Loading user profile...</div>;
  if (!profileData) return <div style={{ padding: '3rem 0', textAlign: 'center' }}>User not found.</div>;

  const isSelf = currentUser && currentUser.username === profileData.user.username;

  return (
    <div style={{ padding: '2rem 0', maxWidth: '720px', margin: '0 auto' }}>
      {/* Profile Header Card */}
      <div className="card" style={{ padding: '2rem', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <img src={profileData.user.avatarUrl} alt={profileData.user.name} className="avatar" style={{ width: '90px', height: '90px' }} />

          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 800, lineHeight: '1.2' }}>{profileData.user.name}</h2>
                <p style={{ color: '#64748b', fontSize: '0.9rem' }}>@{profileData.user.username}</p>
              </div>

              {isSelf ? (
                <button onClick={() => setIsEditing(true)} className="btn btn-outline">
                  <Edit3 size={16} /> Edit Profile
                </button>
              ) : (
                <button
                  onClick={handleFollowToggle}
                  className={`btn ${isFollowing ? 'btn-secondary' : 'btn-primary'}`}
                >
                  {isFollowing ? <UserCheck size={16} /> : <UserPlus size={16} />}
                  {isFollowing ? 'Following' : 'Follow'}
                </button>
              )}
            </div>

            <p style={{ color: '#334155', fontSize: '0.95rem', margin: '0.75rem 0 1rem', lineHeight: '1.5' }}>
              {profileData.user.bio}
            </p>

            <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.9rem', color: '#64748b', flexWrap: 'wrap' }}>
              <span><strong>{profileData.stats.postsCount}</strong> Posts</span>
              <button onClick={() => openFollowList('followers')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontSize: 'inherit', padding: 0 }}>
                <strong>{followersCount}</strong> Followers
              </button>
              <button onClick={() => openFollowList('following')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontSize: 'inherit', padding: 0 }}>
                <strong>{profileData.stats.followingCount}</strong> Following
              </button>
            </div>
          </div>
        </div>

        {/* Edit Modal / Form */}
        {isEditing && (
          <form onSubmit={handleSaveProfile} style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid #e2e8f0', display: 'grid', gap: '1rem' }}>
            <h4 style={{ fontWeight: 700 }}>Edit Your Profile</h4>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.2rem' }}>Display Name</label>
              <input type="text" className="form-input" value={editForm.name} onChange={(e) => setEditForm({...editForm, name: e.target.value})} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.2rem' }}>Bio</label>
              <textarea className="form-input" rows="2" value={editForm.bio} onChange={(e) => setEditForm({...editForm, bio: e.target.value})} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.2rem' }}>Avatar Image URL</label>
              <input type="url" className="form-input" value={editForm.avatarUrl} onChange={(e) => setEditForm({...editForm, avatarUrl: e.target.value})} />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setIsEditing(false)} className="btn btn-secondary">Cancel</button>
              <button type="submit" className="btn btn-primary">Save Profile</button>
            </div>
          </form>
        )}
      </div>

      {/* User Posts Feed */}
      <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>User Posts</h3>
      {profileData.posts.length === 0 ? (
        <div className="card" style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
          No posts published by this user yet.
        </div>
      ) : (
        profileData.posts.map(post => (
          <PostCard key={post._id} post={post} onDeletePost={handleDeletePost} onUpdatePost={handleUpdatePost} />
        ))
      )}

      {followModal.open && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: 'white', borderRadius: '1rem', width: '100%', maxWidth: '420px', padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{followModal.title}</h3>
              <button onClick={() => setFollowModal({ open: false, title: '', users: [] })} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={20} />
              </button>
            </div>
            {followModal.users.length === 0 ? (
              <p style={{ color: '#64748b', textAlign: 'center', padding: '1rem 0' }}>No users to display.</p>
            ) : (
              <div style={{ display: 'grid', gap: '0.75rem', maxHeight: '320px', overflowY: 'auto' }}>
                {followModal.users.map(u => (
                  <Link
                    key={u._id}
                    to={`/profile/${u.username}`}
                    onClick={() => setFollowModal({ open: false, title: '', users: [] })}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.5rem', borderRadius: '0.5rem', background: '#f8fafc' }}
                  >
                    <img src={u.avatarUrl} alt={u.name} className="avatar" />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{u.name}</div>
                      <div style={{ fontSize: '0.8rem', color: '#64748b' }}>@{u.username}</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
