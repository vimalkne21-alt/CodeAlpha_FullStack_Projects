import React from 'react';

export default function Footer() {
  return (
    <footer style={{ background: '#0f172a', color: '#94a3b8', padding: '3rem 0', marginTop: '4rem', borderTop: '1px solid #1e293b' }}>
      <div className="container" style={{ textCenter: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
        <p style={{ fontWeight: 600, color: '#f8fafc' }}>CodeAlpha Full Stack Internship - Task 1 E-Commerce Store</p>
        <p style={{ fontSize: '0.85rem' }}>Built with React, Express, Node.js & MongoDB</p>
        <p style={{ fontSize: '0.75rem', color: '#64748b' }}>© 2025 CodeAlpha Internship Submission. All rights reserved.</p>
      </div>
    </footer>
  );
}
