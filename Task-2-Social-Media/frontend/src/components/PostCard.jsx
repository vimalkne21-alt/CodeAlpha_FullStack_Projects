import React, { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageCircle, Trash2, Send, Edit2, Check, X } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

export default function PostCard({ post, onDeletePost, onUpdatePost }) {
  const { user, token } = useContext(AuthContext);

  const [liked, setLiked] = useState(post.isLiked || false);
  const [likesCount, setLikesCount] = useState(post.likesCount || 0);
  const [commentsCount, setCommentsCount] = useState(post.commentsCount || 0);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentInput, setCommentInput] = useState('');
  const [loadingComments, setLoadingComments] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content || '');

  const handleLike = async () => {
    if (!token) return alert('Please login to like posts.');
    try {
      const res = await fetch(`/api/posts/${post._id}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setLiked(data.isLiked);
        setLikesCount(data.likesCount);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleComments = () => {
    if (!showComments && comments.length === 0) {
      setLoadingComments(true);
      fetch(`/api/posts/${post._id}/comments`)
        .then(res => res.json())
        .then(data => setComments(Array.isArray(data) ? data : []))
        .catch(err => console.error(err))
        .finally(() => setLoadingComments(false));
    }
    setShowComments(!showComments);
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentInput.trim() || !token) return;
    try {
      const res = await fetch(`/api/posts/${post._id}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ content: commentInput.trim() })
      });
      const data = await res.json();
      if (res.ok) {
        setComments([...comments, data]);
        setCommentInput('');
        setCommentsCount(commentsCount + 1);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editContent.trim() || !token) return;
    try {
      const res = await fetch(`/api/posts/${post._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ content: editContent.trim() })
      });
      const data = await res.json();
      if (res.ok) {
        if (onUpdatePost) onUpdatePost(data);
        setIsEditing(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const isOwner = user && post.user && (user.id === post.user._id || user._id === post.user._id);

  return (
    <div className="card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
        <Link to={`/profile/${post.user?.username}`} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <img src={post.user?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&q=80'} alt={post.user?.name} className="avatar" />
          <div>
            <h4 style={{ fontWeight: 700, fontSize: '0.95rem', lineHeight: '1.2' }}>{post.user?.name}</h4>
            <span style={{ fontSize: '0.8rem', color: '#64748b' }}>@{post.user?.username} • {new Date(post.createdAt).toLocaleDateString()}</span>
          </div>
        </Link>

        {isOwner && (
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <button onClick={() => { setEditContent(post.content); setIsEditing(!isEditing); }} className="btn btn-secondary" style={{ padding: '0.35rem 0.6rem' }} title="Edit post">
              <Edit2 size={16} />
            </button>
            <button onClick={() => onDeletePost(post._id)} className="btn btn-secondary" style={{ padding: '0.35rem 0.6rem', color: '#ef4444' }} title="Delete post">
              <Trash2 size={16} />
            </button>
          </div>
        )}
      </div>

      {/* Content */}
      {isEditing ? (
        <form onSubmit={handleSaveEdit} style={{ marginBottom: '1rem', display: 'grid', gap: '0.5rem' }}>
          <textarea
            className="form-input"
            rows="3"
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
          />
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setIsEditing(false)} className="btn btn-secondary" style={{ padding: '0.35rem 0.7rem' }}>
              <X size={14} /> Cancel
            </button>
            <button type="submit" className="btn btn-primary" style={{ padding: '0.35rem 0.7rem' }}>
              <Check size={14} /> Save
            </button>
          </div>
        </form>
      ) : (
        <p style={{ fontSize: '0.95rem', lineHeight: '1.5', color: '#1e293b', marginBottom: '1rem', whiteSpace: 'pre-line' }}>
          {post.content}
        </p>
      )}

      {/* Image Attachment */}
      {post.imageUrl && (
        <img
          src={post.imageUrl}
          alt="Post media"
          style={{ width: '100%', maxHeight: '450px', objectFit: 'cover', borderRadius: '0.5rem', marginBottom: '1rem' }}
        />
      )}

      {/* Actions */}
      <div style={{ display: 'flex', gap: '1.5rem', borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem', fontSize: '0.85rem' }}>
        <button onClick={handleLike} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.35rem', color: liked ? '#ef4444' : '#64748b', fontWeight: 600 }}>
          <Heart size={18} fill={liked ? '#ef4444' : 'none'} />
          <span>{likesCount} Likes</span>
        </button>

        <button onClick={toggleComments} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#64748b', fontWeight: 600 }}>
          <MessageCircle size={18} />
          <span>{commentsCount} Comments</span>
        </button>
      </div>

      {/* Comments Drawer */}
      {showComments && (
        <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #f1f5f9' }}>
          {loadingComments ? (
            <p style={{ fontSize: '0.85rem', color: '#64748b' }}>Loading comments...</p>
          ) : (
            <div style={{ display: 'grid', gap: '0.75rem', marginBottom: '1rem' }}>
              {comments.map(c => (
                <div key={c._id} style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '0.5rem', fontSize: '0.85rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                    <span style={{ fontWeight: 700 }}>{c.user?.name} (@{c.user?.username})</span>
                    <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <p style={{ color: '#334155' }}>{c.content}</p>
                </div>
              ))}
            </div>
          )}

          {token && (
            <form onSubmit={handleAddComment} style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Write a comment..."
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                style={{ fontSize: '0.85rem' }}
              />
              <button type="submit" className="btn btn-primary" style={{ padding: '0.45rem 0.8rem' }}>
                <Send size={14} />
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
