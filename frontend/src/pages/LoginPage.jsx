import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import API_URL from '../api/config';
import { useAuth } from '../context/AuthContext';

const LoginPage = () => {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (token) {
    return <Navigate to={role === 'agent' ? '/agent' : '/my-parcels'} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const endpoint = isRegister ? '/api/v1/auth/register' : '/api/v1/auth/login';
    const payload = isRegister
      ? { name, email, password, phone }
      : { email, password };

    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Authentication failed.');
      }

      login(data.customer, data.token);
      navigate(data.customer.role === 'agent' ? '/agent' : '/my-parcels');
    } catch (err) {
      setError(err.message || 'Unable to connect to the server.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail, demoPassword) => {
    setIsRegister(false);
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <section className="auth-layout">
      <div className="auth-hero">
        <span className="hero-eyebrow">Regional Courier Platform</span>
        <h1>Ship faster, track every mile with SwiftParcel.</h1>
        <p>
          Book standard or express parcels across regional hubs, get transparent instant pricing,
          and monitor live delivery status from pickup to doorstep.
        </p>
        <div className="feature-list">
          <div className="feature-item">
            <strong>Live Charge Estimation</strong>
            <span>₹50 base + ₹20/kg · 1.5× express multiplier</span>
          </div>
          <div className="feature-item">
            <strong>Real-Time Status Tracking</strong>
            <span>Booked → In-Transit → Out for Delivery → Delivered</span>
          </div>
        </div>
      </div>

      <div className="card auth-card">
        <div className="auth-tabs">
          <button
            type="button"
            className={!isRegister ? 'auth-tab active' : 'auth-tab'}
            onClick={() => {
              setIsRegister(false);
              setError('');
            }}
          >
            Customer / Agent Login
          </button>
          <button
            type="button"
            className={isRegister ? 'auth-tab active' : 'auth-tab'}
            onClick={() => {
              setIsRegister(true);
              setError('');
            }}
          >
            Register Customer
          </button>
        </div>

        <form onSubmit={handleSubmit} className="form-stack">
          {isRegister && (
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aarav Patel"
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              required
            />
          </div>

          {isRegister && (
            <div className="form-group">
              <label htmlFor="phone">Phone (10 digits, optional)</label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
              />
            </div>
          )}

          {error && <div className="alert alert-error">{error}</div>}

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading
              ? 'Please wait...'
              : isRegister
              ? 'Create Customer Account'
              : 'Sign In to SwiftParcel'}
          </button>
        </form>

        <div className="demo-box">
          <span className="demo-title">Demo Accounts (Seeded)</span>
          <div className="demo-actions">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => fillDemo('customer@swiftparcel.in', 'Customer@123')}
            >
              Fill Customer
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => fillDemo('agent@swiftparcel.in', 'Agent@123')}
            >
              Fill Agent
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default LoginPage;
