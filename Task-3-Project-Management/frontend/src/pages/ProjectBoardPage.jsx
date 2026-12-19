import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { Plus, Users, Activity, UserPlus, ArrowLeft, Send } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import TaskCard from '../components/TaskCard';
import CreateTaskModal from '../components/CreateTaskModal';

export default function ProjectBoardPage() {
  const { id: projectId } = useParams();
  const navigate = useNavigate();
  const { token, user } = useContext(AuthContext);

  const [projectData, setProjectData] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [memberEmail, setMemberEmail] = useState('');
  const [memberMsg, setMemberMsg] = useState({ type: '', text: '' });

  // Task Details Modal / Edit / Comments
  const [selectedTask, setSelectedTask] = useState(null);
  const [editTaskForm, setEditTaskForm] = useState(null);
  const [taskComments, setTaskComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [notification, setNotification] = useState('');
  const [dragOverCol, setDragOverCol] = useState(null);

  const showToast = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 3500);
  };

  const fetchProjectData = async () => {
    if (!token) return;
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setProjectData(data.project);
        setTasks(data.tasks || []);
        setMembers(data.members || []);
        setActivities(data.activities || []);
      } else {
        alert(data.error || 'Failed to load project board');
        navigate('/');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectData();
  }, [projectId, token]);

  // Socket.IO Integration for Real-Time Board Sync
  useEffect(() => {
    const socketUrl = import.meta.env.VITE_SOCKET_URL || window.location.origin;
    const socket = io(socketUrl, { transports: ['websocket', 'polling'] });

    socket.emit('joinProject', projectId);

    socket.on('taskCreated', ({ task, activity }) => {
      setTasks(prev => [task, ...prev.filter(t => t._id !== task._id)]);
      if (activity) {
        setActivities(prev => [activity, ...prev.filter(a => a._id !== activity._id)].slice(0, 20));
        showToast(activity.details);
      }
    });

    socket.on('taskUpdated', ({ task, activity }) => {
      setTasks(prev => prev.map(t => t._id === task._id ? task : t));
      if (activity) {
        setActivities(prev => [activity, ...prev.filter(a => a._id !== activity._id)].slice(0, 20));
        showToast(activity.details);
      }
    });

    socket.on('taskDeleted', ({ taskId, activity }) => {
      setTasks(prev => prev.filter(t => t._id !== taskId));
      if (activity) {
        setActivities(prev => [activity, ...prev.filter(a => a._id !== activity._id)].slice(0, 20));
        showToast(activity.details);
      }
    });

    socket.on('memberAdded', ({ member, activity }) => {
      setMembers(prev => [...prev.filter(m => m._id !== member._id), member]);
      if (activity) {
        setActivities(prev => [activity, ...prev.filter(a => a._id !== activity._id)].slice(0, 20));
        showToast(activity.details);
      }
    });

    socket.on('memberRemoved', ({ userId }) => {
      setMembers(prev => prev.filter(m => m.user?._id !== userId));
      showToast('A team member was removed from the project.');
    });

    socket.on('commentAdded', ({ taskId, comment }) => {
      setSelectedTask(curr => {
        if (curr && curr._id === taskId) {
          setTaskComments(prev => [...prev.filter(c => c._id !== comment._id), comment]);
        }
        return curr;
      });
      showToast(`${comment.user?.name || 'Teammate'} commented on a task.`);
    });

    return () => {
      socket.emit('leaveProject', projectId);
      socket.disconnect();
    };
  }, [projectId]);

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      const updated = await res.json();
      if (res.ok) {
        setTasks(prev => prev.map(t => t._id === taskId ? updated : t));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setTasks(prev => prev.filter(t => t._id !== taskId));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    setMemberMsg({ type: '', text: '' });
    if (!memberEmail.trim()) return;

    try {
      const res = await fetch(`/api/projects/${projectId}/members`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ email: memberEmail.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add member');

      setMembers([...members, data]);
      setMemberEmail('');
      setMemberMsg({ type: 'success', text: 'Team member added!' });
    } catch (err) {
      setMemberMsg({ type: 'error', text: err.message });
    }
  };

  // Task Details Comments & Editing
  const openTaskDetails = (task) => {
    setSelectedTask(task);
    setEditTaskForm({
      title: task.title || '',
      description: task.description || '',
      priority: task.priority || 'Medium',
      assigneeId: task.assignee?._id || '',
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : ''
    });
    fetch(`/api/tasks/${task._id}/comments`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setTaskComments(Array.isArray(data) ? data : []))
      .catch(err => console.error(err));
  };

  const handleSaveTaskEdit = async (e) => {
    e.preventDefault();
    if (!selectedTask || !editTaskForm?.title?.trim()) return;
    try {
      const res = await fetch(`/api/tasks/${selectedTask._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: editTaskForm.title.trim(),
          description: editTaskForm.description,
          priority: editTaskForm.priority,
          assigneeId: editTaskForm.assigneeId || null,
          dueDate: editTaskForm.dueDate || null
        })
      });
      const updated = await res.json();
      if (res.ok) {
        setTasks(prev => prev.map(t => (t._id === updated._id ? updated : t)));
        setSelectedTask(updated);
        showToast('Task updated');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRemoveMember = async (memberUserId) => {
    if (!window.confirm('Remove this member from the project?')) return;
    try {
      const res = await fetch(`/api/projects/${projectId}/members/${memberUserId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setMembers(prev => prev.filter(m => m.user?._id !== memberUserId));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || !selectedTask) return;
    try {
      const res = await fetch(`/api/tasks/${selectedTask._id}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ text: commentText.trim() })
      });
      const data = await res.json();
      if (res.ok) {
        setTaskComments([...taskComments, data]);
        setCommentText('');
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div style={{ padding: '3rem 0' }}>Loading project board...</div>;
  if (!projectData) return null;

  const columns = ['To Do', 'In Progress', 'Review', 'Done'];

  return (
    <div style={{ padding: '2rem 0' }}>
      {notification && (
        <div style={{ position: 'fixed', bottom: '1.5rem', right: '1.5rem', background: '#0f172a', color: 'white', padding: '0.75rem 1.25rem', borderRadius: '0.5rem', zIndex: 200, boxShadow: '0 10px 15px -3px rgba(0,0,0,0.2)', fontSize: '0.85rem', fontWeight: 600 }}>
          {notification}
        </div>
      )}
      <button onClick={() => navigate('/')} className="btn btn-secondary" style={{ marginBottom: '1.25rem' }}>
        <ArrowLeft size={16} /> Back to Dashboard
      </button>

      {/* Header Banner */}
      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>{projectData.name}</h1>
          <p style={{ color: '#64748b', fontSize: '0.9rem' }}>{projectData.description}</p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '-0.4rem' }}>
            {members.map(m => (
              <div key={m._id} title={m.user?.name} style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#0284c7', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700, border: '2px solid white' }}>
                {m.user?.name[0]}
              </div>
            ))}
          </div>

          <button onClick={() => setIsTaskModalOpen(true)} className="btn btn-primary">
            <Plus size={16} /> Add Task
          </button>
        </div>
      </div>

      {/* Add Team Member Section */}
      <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <UserPlus size={18} color="#0284c7" />
          <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Invite Team Member:</span>
        </div>

        <form onSubmit={handleAddMember} style={{ display: 'flex', gap: '0.5rem', flex: 1, maxWidth: '400px' }}>
          <input
            type="email"
            required
            className="form-input"
            placeholder="member@example.com"
            value={memberEmail}
            onChange={(e) => setMemberEmail(e.target.value)}
            style={{ fontSize: '0.85rem' }}
          />
          <button type="submit" className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
            Add Member
          </button>
        </form>

        {memberMsg.text && (
          <span style={{ fontSize: '0.85rem', color: memberMsg.type === 'success' ? '#16a34a' : '#dc2626', fontWeight: 600 }}>
            {memberMsg.text}
          </span>
        )}
      </div>

      {/* Kanban Board Columns */}
      <div className="kanban-grid">
        {columns.map(col => {
          const colTasks = tasks.filter(t => t.status === col);
          return (
            <div
              key={col}
              className="kanban-column"
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverCol(col);
              }}
              onDragLeave={() => setDragOverCol(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverCol(null);
                const taskId = e.dataTransfer.getData('text/plain');
                if (taskId) {
                  handleStatusChange(taskId, col);
                }
              }}
              style={{ outline: dragOverCol === col ? '2px dashed #0284c7' : 'none', transition: 'outline 0.15s' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#334155' }}>{col}</h3>
                <span style={{ background: '#cbd5e1', color: '#1e293b', fontSize: '0.75rem', fontWeight: 700, padding: '0.1rem 0.4rem', borderRadius: '9999px' }}>
                  {colTasks.length}
                </span>
              </div>

              {colTasks.map(task => (
                <TaskCard
                  key={task._id}
                  task={task}
                  onStatusChange={handleStatusChange}
                  onDeleteTask={handleDeleteTask}
                  onSelectTask={openTaskDetails}
                />
              ))}
            </div>
          );
        })}
      </div>

      {/* Activity Log */}
      <div className="card" style={{ marginTop: '2rem', padding: '1.5rem' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Activity size={18} color="#0284c7" /> Audit Trail & Activity Log
        </h3>
        <div style={{ display: 'grid', gap: '0.5rem', maxHeight: '180px', overflowY: 'auto', fontSize: '0.85rem', color: '#475569' }}>
          {activities.map(act => (
            <div key={act._id} style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '0.3rem', display: 'flex', justifyContent: 'space-between' }}>
              <span>{act.details}</span>
              <span style={{ color: '#94a3b8', fontSize: '0.75rem' }}>{new Date(act.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Task Details, Editing & Comments Drawer Modal */}
      {selectedTask && editTaskForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: 'white', borderRadius: '1rem', width: '100%', maxWidth: '540px', padding: '1.5rem', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Edit Task & Comments</h3>
              <button onClick={() => setSelectedTask(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>✕</button>
            </div>

            <form onSubmit={handleSaveTaskEdit} style={{ display: 'grid', gap: '0.75rem', marginBottom: '1.25rem', paddingBottom: '1.25rem', borderBottom: '1px solid #e2e8f0' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.2rem' }}>Title</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={editTaskForm.title}
                  onChange={(e) => setEditTaskForm({ ...editTaskForm, title: e.target.value })}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.2rem' }}>Description</label>
                <textarea
                  className="form-input"
                  rows="2"
                  value={editTaskForm.description}
                  onChange={(e) => setEditTaskForm({ ...editTaskForm, description: e.target.value })}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.2rem' }}>Priority</label>
                  <select
                    className="form-input"
                    value={editTaskForm.priority}
                    onChange={(e) => setEditTaskForm({ ...editTaskForm, priority: e.target.value })}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.2rem' }}>Assignee</label>
                  <select
                    className="form-input"
                    value={editTaskForm.assigneeId}
                    onChange={(e) => setEditTaskForm({ ...editTaskForm, assigneeId: e.target.value })}
                  >
                    <option value="">Unassigned</option>
                    {members.map(m => (
                      <option key={m.user._id} value={m.user._id}>{m.user.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.2rem' }}>Due Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editTaskForm.dueDate}
                    onChange={(e) => setEditTaskForm({ ...editTaskForm, dueDate: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }}>
                  Save Changes
                </button>
              </div>
            </form>

            <h4 style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.75rem' }}>Task Comments</h4>
            <div style={{ display: 'grid', gap: '0.5rem', marginBottom: '1rem', maxHeight: '200px', overflowY: 'auto' }}>
              {taskComments.map(c => (
                <div key={c._id} style={{ background: '#f8fafc', padding: '0.6rem 0.8rem', borderRadius: '0.5rem', fontSize: '0.85rem' }}>
                  <div style={{ fontWeight: 700, marginBottom: '0.1rem' }}>{c.user?.name}</div>
                  <p style={{ color: '#334155' }}>{c.text}</p>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddComment} style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Write a task comment..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                style={{ fontSize: '0.85rem' }}
              />
              <button type="submit" className="btn btn-primary" style={{ padding: '0.45rem 0.8rem' }}>
                <Send size={14} />
              </button>
            </form>
          </div>
        </div>
      )}

      <CreateTaskModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        projectId={projectId}
        members={members}
        onTaskCreated={(task) => setTasks([task, ...tasks])}
      />
    </div>
  );
}
