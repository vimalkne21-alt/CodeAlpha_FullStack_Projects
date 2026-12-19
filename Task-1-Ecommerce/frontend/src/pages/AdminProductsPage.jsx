import React, { useState, useEffect, useContext } from 'react';
import { Plus, Trash2, Edit3, ShieldAlert } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

export default function AdminProductsPage() {
  const { token, isAdmin } = useContext(AuthContext);
  const [products, setProducts] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    stock: '',
    imageUrl: '',
    rating: 4.5
  });
  const [msg, setMsg] = useState({ type: '', text: '' });

  const fetchProducts = () => {
    fetch('/api/products')
      .then(res => res.json())
      .then(data => setProducts(data.products || []))
      .catch(err => console.error(err));
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  if (!isAdmin) {
    return (
      <div style={{ padding: '4rem 0', textAlign: 'center' }}>
        <ShieldAlert size={48} color="#ef4444" style={{ margin: '0 auto 1rem' }} />
        <h2>Access Denied</h2>
        <p style={{ color: '#64748b' }}>Admin privileges are required to view this panel.</p>
      </div>
    );
  }

  const handleEdit = (prod) => {
    setEditingId(prod._id);
    setForm({
      name: prod.name,
      description: prod.description,
      price: prod.price,
      category: prod.category,
      stock: prod.stock,
      imageUrl: prod.imageUrl,
      rating: prod.rating
    });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setForm({ name: '', description: '', price: '', category: '', stock: '', imageUrl: '', rating: 4.5 });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });

    const url = editingId ? `/api/products/${editingId}` : '/api/products';
    const method = editingId ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(form)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save product');

      setMsg({ type: 'success', text: editingId ? 'Product updated!' : 'New product created!' });
      handleCancelEdit();
      fetchProducts();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setMsg({ type: 'success', text: 'Product deleted successfully' });
        fetchProducts();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div style={{ padding: '2rem 0' }}>
      <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '1.5rem' }}>Admin Product Management</h1>

      {msg.text && (
        <div className={msg.type === 'success' ? 'alert-success' : 'alert-error'}>
          {msg.text}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
        {/* Product Form */}
        <form onSubmit={handleSubmit} style={{ background: 'white', padding: '1.5rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', height: 'fit-content' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1rem' }}>
            {editingId ? 'Edit Product' : 'Add New Product'}
          </h3>

          <div style={{ display: 'grid', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.3rem' }}>Product Name</label>
              <input type="text" required className="form-input" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} placeholder="Wireless Speaker" />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.3rem' }}>Description</label>
              <textarea required className="form-input" rows="3" value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} placeholder="High clarity sound..." />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.3rem' }}>Price ($)</label>
                <input type="number" step="0.01" required className="form-input" value={form.price} onChange={(e) => setForm({...form, price: e.target.value})} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.3rem' }}>Stock Quantity</label>
                <input type="number" required className="form-input" value={form.stock} onChange={(e) => setForm({...form, stock: e.target.value})} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.3rem' }}>Category</label>
                <input type="text" required className="form-input" value={form.category} onChange={(e) => setForm({...form, category: e.target.value})} placeholder="Electronics" />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.3rem' }}>Rating (0 - 5)</label>
                <input type="number" step="0.1" min="0" max="5" className="form-input" value={form.rating} onChange={(e) => setForm({...form, rating: e.target.value})} />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.3rem' }}>Image URL</label>
              <input type="url" required className="form-input" value={form.imageUrl} onChange={(e) => setForm({...form, imageUrl: e.target.value})} placeholder="https://images.unsplash.com/..." />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.5rem' }}>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
              {editingId ? 'Update Product' : 'Create Product'}
            </button>
            {editingId && (
              <button type="button" onClick={handleCancelEdit} className="btn btn-secondary">
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Product Table */}
        <div style={{ background: 'white', padding: '1.5rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', overflowX: 'auto' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1rem' }}>Existing Products</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e2e8f0', color: '#64748b' }}>
                <th style={{ padding: '0.5rem' }}>Product</th>
                <th style={{ padding: '0.5rem' }}>Price</th>
                <th style={{ padding: '0.5rem' }}>Stock</th>
                <th style={{ padding: '0.5rem' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map(prod => (
                <tr key={prod._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '0.75rem 0.5rem', fontWeight: 600 }}>{prod.name}</td>
                  <td style={{ padding: '0.75rem 0.5rem' }}>${prod.price.toFixed(2)}</td>
                  <td style={{ padding: '0.75rem 0.5rem' }}>{prod.stock}</td>
                  <td style={{ padding: '0.75rem 0.5rem' }}>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button onClick={() => handleEdit(prod)} className="btn btn-secondary" style={{ padding: '0.3rem 0.6rem' }}>
                        <Edit3 size={14} />
                      </button>
                      <button onClick={() => handleDelete(prod._id)} className="btn btn-danger" style={{ padding: '0.3rem 0.6rem' }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
