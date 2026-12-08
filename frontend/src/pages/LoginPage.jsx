import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Home,
  Package,
  ScanLine,
  Search,
  ShieldCheck,
  Truck,
  User,
  Zap,
} from 'lucide-react';
import API_URL from '../api/config';
import { useAuth } from '../context/AuthContext';
import heroLogisticsImg from '../assets/hero-logistics.jpg';

const TRACKING_STAGES = [
  { key: 'picked-up', label: 'Picked Up', icon: Package },
  { key: 'in-transit', label: 'In Transit', icon: Truck },
  { key: 'out-for-delivery', label: 'Out for Delivery', icon: Home },
  { key: 'delivered', label: 'Delivered', icon: CheckCircle2 },
];

const getStageIndex = (status) => {
  switch (status) {
    case 'booked':
      return 0;
    case 'in-transit':
      return 1;
    case 'out-for-delivery':
      return 2;
    case 'delivered':
      return 3;
    default:
      return -1;
  }
};

const LoginPage = () => {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [panelTab, setPanelTab] = useState('track'); // 'track' | 'auth'
  const [isRegister, setIsRegister] = useState(false);

  // Track Package state
  const [trackInput, setTrackInput] = useState('');
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState('');
  const [trackedParcel, setTrackedParcel] = useState(null);

  // Auth state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  if (token) {
    return <Navigate to={role === 'agent' ? '/agent' : '/my-parcels'} replace />;
  }

  const handleTrackLookup = async (e) => {
    e.preventDefault();
    const cleaned = trackInput.trim();
    if (!cleaned) {
      setTrackError('Please enter a valid tracking number.');
      return;
    }

    setTrackError('');
    setTrackLoading(true);
    try {
      const response = await fetch(
        `${API_URL}/api/v1/parcels/track/${encodeURIComponent(cleaned)}`
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Tracking ID not found.');
      }
      setTrackedParcel(data.parcel);
    } catch (err) {
      setTrackedParcel(null);
      setTrackError(err.message || 'Unable to look up tracking number.');
    } finally {
      setTrackLoading(false);
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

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
      setAuthError(err.message || 'Unable to connect to the server.');
    } finally {
      setAuthLoading(false);
    }
  };

  const fillDemo = (demoEmail, demoPassword) => {
    setPanelTab('auth');
    setIsRegister(false);
    setEmail(demoEmail);
    setPassword(demoPassword);
    setAuthError('');
  };

  const activeStageIdx = trackedParcel ? getStageIndex(trackedParcel.status) : 0;
  const progressPercent =
    trackedParcel?.status === 'cancelled'
      ? 0
      : Math.round(((activeStageIdx + 1) / TRACKING_STAGES.length) * 100);

  return (
    <section className="enterprise-landing">
      <div className="landing-grid">
        {/* Left: Enterprise Hero + 3D Logistics Visual */}
        <div className="landing-hero-col">
          <div className="hero-copy">
            <span className="hero-eyebrow">
              <span className="eyebrow-dot" />
              Real-Time Tracking
            </span>

            <h1>
              Track Your Parcel.{' '}
              <span className="hero-accent">Anytime.</span> Anywhere.
            </h1>

            <p className="hero-description">
              From regional dispatch hubs to your doorstep — engineered for fast
              delivery, secure handling, and live route visibility.
            </p>

            <div className="trust-indicators">
              <div className="trust-item">
                <Zap size={16} />
                <span>Fast Delivery</span>
              </div>
              <div className="trust-item">
                <ShieldCheck size={16} />
                <span>Secure Shipping</span>
              </div>
              <div className="trust-item">
                <Activity size={16} />
                <span>Real-Time Updates</span>
              </div>
            </div>
          </div>

          <div className="hero-visual-frame">
            <img
              src={heroLogisticsImg}
              alt="SwiftParcel regional delivery fleet on highway with city skyline"
              className="hero-visual-img"
            />
            <div className="hero-visual-overlay">
              <div className="network-badge">
                <span className="pulse-dot" />
                <span>Active Regional Network · Standard &amp; Express Corridors</span>
              </div>
              <svg
                className="hero-route-arc"
                viewBox="0 0 360 56"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M12 42 C 110 8, 250 8, 348 38"
                  stroke="#FF5A36"
                  strokeWidth="2.5"
                  strokeDasharray="6 6"
                  className="animated-arc-path"
                />
                <circle cx="12" cy="42" r="4.5" fill="#18181B" stroke="#FFFFFF" strokeWidth="2" />
                <circle cx="348" cy="38" r="4.5" fill="#FF5A36" stroke="#FFFFFF" strokeWidth="2" />
              </svg>
            </div>
          </div>
        </div>

        {/* Right: Tracking & Sign In Panel */}
        <div className="card enterprise-panel">
          <div className="panel-segmented-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={panelTab === 'track'}
              className={`seg-tab ${panelTab === 'track' ? 'active' : ''}`}
              onClick={() => setPanelTab('track')}
            >
              <Search size={15} />
              <span>Track Package</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={panelTab === 'auth'}
              className={`seg-tab ${panelTab === 'auth' ? 'active' : ''}`}
              onClick={() => setPanelTab('auth')}
            >
              <User size={15} />
              <span>Sign In</span>
            </button>
          </div>

          {panelTab === 'track' ? (
            <div className="panel-body fade-swap">
              <form onSubmit={handleTrackLookup} className="form-stack">
                <div className="form-group">
                  <label htmlFor="landingTrackInput">Enter Your Tracking Number</label>
                  <div className="tracking-input-box">
                    <input
                      id="landingTrackInput"
                      type="text"
                      value={trackInput}
                      onChange={(e) => setTrackInput(e.target.value)}
                      placeholder="e.g. SP17967192413777299"
                    />
                    <ScanLine size={17} className="input-trailing-icon" />
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-block"
                  disabled={trackLoading}
                >
                  <Search size={16} />
                  <span>{trackLoading ? 'Locating Shipment...' : 'Track Now'}</span>
                  {!trackLoading && <ArrowRight size={15} />}
                </button>
              </form>

              {trackError && <div className="alert alert-error">{trackError}</div>}

              <div className="shipment-progress-widget">
                <div className="widget-header">
                  <span className="widget-title">Shipment Progress</span>
                  {trackedParcel ? (
                    <span className="widget-status-tag capitalize">
                      {trackedParcel.status}
                    </span>
                  ) : (
                    <span className="widget-hint">4-Stage Live Pipeline</span>
                  )}
                </div>

                <div className="mini-progress-track">
                  <div
                    className="mini-progress-fill"
                    style={{
                      width: trackedParcel ? `${progressPercent}%` : '25%',
                    }}
                  />
                </div>

                <div className="mini-stages-row">
                  {TRACKING_STAGES.map((stage, idx) => {
                    const Icon = stage.icon;
                    const state = !trackedParcel
                      ? idx === 0
                        ? 'current'
                        : 'upcoming'
                      : trackedParcel.status === 'cancelled'
                      ? 'upcoming'
                      : idx < activeStageIdx
                      ? 'done'
                      : idx === activeStageIdx
                      ? 'current'
                      : 'upcoming';

                    return (
                      <div key={stage.key} className={`mini-stage ${state}`}>
                        <div className="mini-stage-icon">
                          <Icon size={14} />
                        </div>
                        <span>{stage.label}</span>
                      </div>
                    );
                  })}
                </div>

                {trackedParcel && (
                  <div className="tracked-summary-box">
                    <div className="tracked-route-line">
                      <strong>
                        {trackedParcel.originHubId?.city || 'Origin Hub'} →{' '}
                        {trackedParcel.destinationCity}
                      </strong>
                      <span className="capitalize">
                        {trackedParcel.serviceType} · {trackedParcel.weightKg} kg
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-dark btn-sm btn-block"
                      onClick={() => setPanelTab('auth')}
                    >
                      <span>Sign in to view full interactive map</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                )}
              </div>

              <div className="panel-footer-callout">
                <div>
                  <strong>Ready to ship a new parcel?</strong>
                  <span>Sign in to book pickups and manage deliveries.</span>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setPanelTab('auth')}
                >
                  Sign In
                </button>
              </div>
            </div>
          ) : (
            <div className="panel-body fade-swap">
              <div className="auth-mode-switch">
                <button
                  type="button"
                  className={!isRegister ? 'mode-link active' : 'mode-link'}
                  onClick={() => {
                    setIsRegister(false);
                    setAuthError('');
                  }}
                >
                  Existing Account
                </button>
                <button
                  type="button"
                  className={isRegister ? 'mode-link active' : 'mode-link'}
                  onClick={() => {
                    setIsRegister(true);
                    setAuthError('');
                  }}
                >
                  Create Customer Account
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="form-stack">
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
                    placeholder="you@company.com"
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

                {authError && <div className="alert alert-error">{authError}</div>}

                <button
                  type="submit"
                  className="btn btn-primary btn-block"
                  disabled={authLoading}
                >
                  <span>
                    {authLoading
                      ? 'Authenticating...'
                      : isRegister
                      ? 'Create Account'
                      : 'Sign In to SwiftParcel'}
                  </span>
                  {!authLoading && <ArrowRight size={16} />}
                </button>
              </form>

              <div className="demo-box">
                <span className="demo-title">Demo Credentials</span>
                <div className="demo-actions">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() =>
                      fillDemo('customer@swiftparcel.in', 'Customer@123')
                    }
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
          )}
        </div>
      </div>
    </section>
  );
};

export default LoginPage;
