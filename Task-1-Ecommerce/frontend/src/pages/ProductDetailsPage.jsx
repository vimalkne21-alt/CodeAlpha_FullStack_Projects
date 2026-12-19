import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Star, ShoppingCart, ArrowLeft, Check, ShieldCheck } from 'lucide-react';
import { CartContext } from '../context/CartContext';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useContext(CartContext);

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [added, setAdded] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetch(`/api/products/${id}`)
      .then(res => res.json())
      .then(data => setProduct(data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, [id]);

  const handleAddToCart = async () => {
    setErrorMsg('');
    const res = await addToCart(product._id, quantity);
    if (res.success) {
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    } else {
      setErrorMsg(res.error || 'Failed to add item');
    }
  };

  if (loading) return <div style={{ padding: '3rem 0' }}>Loading product details...</div>;
  if (!product) return <div style={{ padding: '3rem 0' }}>Product not found.</div>;

  return (
    <div style={{ padding: '2rem 0' }}>
      <button onClick={() => navigate(-1)} className="btn btn-secondary" style={{ marginBottom: '1.5rem' }}>
        <ArrowLeft size={16} /> Back to Catalog
      </button>

      <div style={{ background: 'white', borderRadius: '1rem', border: '1px solid #e2e8f0', padding: '2rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2.5rem' }}>
        <img
          src={product.imageUrl}
          alt={product.name}
          style={{ width: '100%', maxHeight: '420px', objectFit: 'cover', borderRadius: '0.75rem' }}
        />

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#2563eb', textTransform: 'uppercase', background: '#eff6ff', padding: '0.25rem 0.6rem', borderRadius: '0.25rem', width: 'fit-content', marginBottom: '0.75rem' }}>
            {product.category}
          </span>

          <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '0.75rem' }}>{product.name}</h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
            <span style={{ color: '#eab308', display: 'flex', alignItems: 'center', gap: '0.2rem', fontWeight: 600 }}>
              <Star size={18} fill="#eab308" /> {product.rating}
            </span>
            <span style={{ color: '#94a3b8' }}>•</span>
            <span style={{ color: product.stock > 0 ? '#16a34a' : '#dc2626', fontWeight: 600 }}>
              {product.stock > 0 ? `In Stock (${product.stock} units left)` : 'Out of Stock'}
            </span>
          </div>

          <p style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', marginBottom: '1.5rem' }}>
            ${product.price.toFixed(2)}
          </p>

          <p style={{ color: '#475569', lineHeight: '1.6', marginBottom: '2rem' }}>
            {product.description}
          </p>

          {product.stock > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
              <label style={{ fontWeight: 600 }}>Quantity:</label>
              <input
                type="number"
                min="1"
                max={product.stock}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Math.min(product.stock, Number(e.target.value))))}
                className="form-input"
                style={{ width: '80px', textAlign: 'center' }}
              />
            </div>
          )}

          {errorMsg && <div className="alert-error">{errorMsg}</div>}

          <div style={{ display: 'flex', gap: '1rem', marginTop: 'auto' }}>
            <button
              onClick={handleAddToCart}
              disabled={product.stock <= 0}
              className={`btn ${added ? 'btn-secondary' : 'btn-primary'}`}
              style={{ flex: 1, padding: '0.8rem' }}
            >
              {added ? <Check size={20} /> : <ShoppingCart size={20} />}
              {added ? 'Added to Shopping Cart' : 'Add to Cart'}
            </button>
          </div>

          <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid #f1f5f9', display: 'flex', gap: '1rem', color: '#64748b', fontSize: '0.85rem' }}>
            <ShieldCheck size={20} color="#2563eb" />
            <span>Guaranteed authentic product with 30-day money-back guarantee.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
