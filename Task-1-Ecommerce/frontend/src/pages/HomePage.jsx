import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, ArrowRight, ShieldCheck, Truck, RefreshCw } from 'lucide-react';
import ProductCard from '../components/ProductCard';

export default function HomePage() {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/products')
      .then(res => res.json())
      .then(data => {
        setFeaturedProducts((data.products || []).slice(0, 4));
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="hero">
        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '1rem' }}>
          Discover Next-Gen Products
        </h1>
        <p style={{ fontSize: '1.1rem', maxWidth: '600px', margin: '0 auto 2rem', opacity: 0.9 }}>
          Explore premium tech gear, wearables, and lifestyle essentials with fast checkout & stock updates.
        </p>
        <Link to="/products" className="btn btn-primary" style={{ background: 'white', color: '#1e3a8a', padding: '0.8rem 1.8rem', fontSize: '1rem' }}>
          Shop Collection <ArrowRight size={18} />
        </Link>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', margin: '3rem 0' }}>
        <div style={{ background: 'white', padding: '1.5rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <Truck size={32} color="#2563eb" />
          <div>
            <h4 style={{ fontWeight: 600 }}>Free Shipping</h4>
            <p style={{ fontSize: '0.85rem', color: '#64748b' }}>On orders over $50</p>
          </div>
        </div>

        <div style={{ background: 'white', padding: '1.5rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <ShieldCheck size={32} color="#2563eb" />
          <div>
            <h4 style={{ fontWeight: 600 }}>Secure Payment</h4>
            <p style={{ fontSize: '0.85rem', color: '#64748b' }}>Encrypted transactions</p>
          </div>
        </div>

        <div style={{ background: 'white', padding: '1.5rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <RefreshCw size={32} color="#2563eb" />
          <div>
            <h4 style={{ fontWeight: 600 }}>Instant Updates</h4>
            <p style={{ fontSize: '0.85rem', color: '#64748b' }}>Automated stock reduction</p>
          </div>
        </div>
      </div>

      <div style={{ marginTop: '3rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Featured Products</h2>
          <Link to="/products" style={{ color: '#2563eb', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            View All <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <p>Loading products...</p>
        ) : (
          <div className="grid-products">
            {featuredProducts.map(product => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
