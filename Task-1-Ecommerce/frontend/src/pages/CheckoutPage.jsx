import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, CheckCircle2 } from 'lucide-react';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';

export default function CheckoutPage() {
  const { cart, cartSubtotal, fetchCart } = useContext(CartContext);
  const { token } = useContext(AuthContext);
  const navigate = useNavigate();

  const [address, setAddress] = useState({
    street: '123 Tech Lane',
    city: 'San Francisco',
    state: 'CA',
    zipCode: '94107',
    country: 'USA'
  });

  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [successOrder, setSuccessOrder] = useState(null);

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await fetch('/api/orders/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          shippingAddress: address,
          paymentMethod: 'Simulated Credit Card'
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to place order');
      }

      setSuccessOrder(data.order);
      fetchCart();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (successOrder) {
    return (
      <div style={{ padding: '4rem 0', textAlign: 'center' }}>
        <div style={{ background: 'white', padding: '3rem', borderRadius: '1rem', border: '1px solid #e2e8f0', maxWidth: '550px', margin: '0 auto' }}>
          <CheckCircle2 size={64} color="#16a34a" style={{ margin: '0 auto 1rem' }} />
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.5rem', color: '#166534' }}>Order Confirmed!</h2>
          <p style={{ color: '#475569', marginBottom: '1rem' }}>Order ID: <strong>{successOrder._id}</strong></p>
          <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
            Thank you for your purchase. Inventory has been updated automatically in real time.
          </p>
          <button onClick={() => navigate('/profile')} className="btn btn-primary">
            View Order History
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem 0' }}>
      <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '1.5rem' }}>Checkout</h1>

      {errorMsg && <div className="alert-error">{errorMsg}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
        <form onSubmit={handleSubmitOrder} style={{ background: 'white', padding: '1.5rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1rem' }}>Shipping Address</h3>

          <div style={{ display: 'grid', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.3rem' }}>Street Address</label>
              <input type="text" required className="form-input" value={address.street} onChange={(e) => setAddress({...address, street: e.target.value})} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.3rem' }}>City</label>
                <input type="text" required className="form-input" value={address.city} onChange={(e) => setAddress({...address, city: e.target.value})} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.3rem' }}>State</label>
                <input type="text" required className="form-input" value={address.state} onChange={(e) => setAddress({...address, state: e.target.value})} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.3rem' }}>Zip Code</label>
                <input type="text" required className="form-input" value={address.zipCode} onChange={(e) => setAddress({...address, zipCode: e.target.value})} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.3rem' }}>Country</label>
                <input type="text" required className="form-input" value={address.country} onChange={(e) => setAddress({...address, country: e.target.value})} />
              </div>
            </div>
          </div>

          <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginTop: '2rem', marginBottom: '1rem' }}>Payment Flow</h3>
          <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '0.5rem', border: '1px dashed #cbd5e1', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <CreditCard size={24} color="#2563eb" />
            <div>
              <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>Simulated Instant Gateway</p>
              <p style={{ fontSize: '0.8rem', color: '#64748b' }}>Simulated card validation & automated inventory deduction</p>
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', marginTop: '1.5rem', padding: '0.8rem' }}>
            {loading ? 'Processing Order...' : `Pay $${cartSubtotal.toFixed(2)} & Complete Order`}
          </button>
        </form>

        <div style={{ background: 'white', padding: '1.5rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', height: 'fit-content' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>Items in Order</h3>
          {cart.items.map(item => item.product && (
            <div key={item.product._id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', fontSize: '0.9rem' }}>
              <span>{item.name || item.product.name} (x{item.quantity})</span>
              <span style={{ fontWeight: 600 }}>${(item.product.price * item.quantity).toFixed(2)}</span>
            </div>
          ))}
          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '1rem', marginTop: '1rem', display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
            <span>Total to Pay</span>
            <span>${cartSubtotal.toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
