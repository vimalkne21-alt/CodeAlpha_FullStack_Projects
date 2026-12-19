import React, { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Star, Check } from 'lucide-react';
import { CartContext } from '../context/CartContext';

export default function ProductCard({ product }) {
  const { addToCart } = useContext(CartContext);
  const [added, setAdded] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setErrorMsg('');
    const res = await addToCart(product._id, 1);
    if (res.success) {
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    } else {
      setErrorMsg(res.error || 'Failed to add item');
    }
  };

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Link to={`/products/${product._id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
        <img
          src={product.imageUrl}
          alt={product.name}
          style={{ width: '100%', height: '200px', objectFit: 'cover' }}
        />
        <div style={{ padding: '1.25rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#2563eb', textTransform: 'uppercase', background: '#eff6ff', padding: '0.2rem 0.5rem', borderRadius: '0.25rem' }}>
              {product.category}
            </span>
            <span style={{ fontSize: '0.85rem', color: '#eab308', display: 'flex', alignItems: 'center', gap: '0.2rem', fontWeight: 600 }}>
              <Star size={14} fill="#eab308" /> {product.rating}
            </span>
          </div>

          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.5rem', lineHeight: '1.3' }}>
            {product.name}
          </h3>

          <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1rem', lineClamp: 2, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {product.description}
          </p>

          <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9' }}>
            <div>
              <span style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a' }}>
                ${product.price.toFixed(2)}
              </span>
              <span style={{ display: 'block', fontSize: '0.75rem', color: product.stock > 0 ? '#16a34a' : '#dc2626' }}>
                {product.stock > 0 ? `${product.stock} in stock` : 'Out of Stock'}
              </span>
            </div>

            <button
              onClick={handleAdd}
              disabled={product.stock <= 0}
              className={`btn ${added ? 'btn-secondary' : 'btn-primary'}`}
              style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem' }}
            >
              {added ? <Check size={16} /> : <ShoppingCart size={16} />}
              {added ? 'Added' : 'Add'}
            </button>
          </div>

          {errorMsg && (
            <p style={{ color: '#dc2626', fontSize: '0.75rem', marginTop: '0.5rem' }}>{errorMsg}</p>
          )}
        </div>
      </Link>
    </div>
  );
}
