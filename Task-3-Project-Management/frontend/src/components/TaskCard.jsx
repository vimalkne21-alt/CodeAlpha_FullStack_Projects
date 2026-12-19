import React, { useState, useContext } from 'react';
import { Clock, User, MessageSquare, Trash2, ArrowRightLeft } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

export default function TaskCard({ task, onStatusChange, onDeleteTask, onSelectTask }) {
  const { token } = useContext(AuthContext);

  const getPriorityColor = (p) => {
    switch (p) {
      case 'Urgent': return { bg: '#fef2f2', text: '#991b1b', border: '#fecaca' };
      case 'High': return { bg: '#fff7ed', text: '#c2410c', border: '#ffedd5' };
      case 'Medium': return { bg: '#eff6ff', text: '#1d4ed8', border: '#dbeafe' };
      default: return { bg: '#f8fafc', text: '#475569', border: '#e2e8f0' };
    }
  };

  const pColor = getPriorityColor(task.priority);

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', task._id);
      }}
      onClick={() => onSelectTask(task)}
      className="card"
      style={{ padding: '1rem', marginBottom: '0.85rem', cursor: 'grab', borderLeft: `4px solid ${pColor.text}` }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '0.15rem 0.5rem', borderRadius: '0.25rem', background: pColor.bg, color: pColor.text, border: `1px solid ${pColor.border}` }}>
          {task.priority} Priority
        </span>

        <button
          onClick={(e) => { e.stopPropagation(); onDeleteTask(task._id); }}
          style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
        >
          <Trash2 size={14} />
        </button>
      </div>

      <h4 style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.4rem', color: '#0f172a' }}>
        {task.title}
      </h4>

      {task.description && (
        <p style={{ fontSize: '0.825rem', color: '#64748b', marginBottom: '0.75rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {task.description}
        </p>
      )}

      {/* Footer / Assignee / Due date */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.5rem', borderTop: '1px solid #f1f5f9', fontSize: '0.75rem', color: '#64748b' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
          {task.assignee ? (
            <span style={{ fontWeight: 600, color: '#334155' }}>👤 {task.assignee.name}</span>
          ) : (
            <span style={{ italic: 'true' }}>Unassigned</span>
          )}
        </div>

        {task.dueDate && (
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
            <Clock size={12} /> {new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </span>
        )}
      </div>

      {/* Quick Move Selector */}
      <div style={{ marginTop: '0.6rem', paddingTop: '0.5rem', borderTop: '1px dashed #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }} onClick={e => e.stopPropagation()}>
        <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Move to:</span>
        <select
          value={task.status}
          onChange={(e) => onStatusChange(task._id, e.target.value)}
          style={{ fontSize: '0.75rem', padding: '0.2rem 0.4rem', borderRadius: '0.25rem', border: '1px solid #cbd5e1', outline: 'none' }}
        >
          <option value="To Do">To Do</option>
          <option value="In Progress">In Progress</option>
          <option value="Review">Review</option>
          <option value="Done">Done</option>
        </select>
      </div>
    </div>
  );
}
