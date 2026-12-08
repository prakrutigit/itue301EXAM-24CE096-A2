import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Navigation,
  Package,
  Truck,
  Zap,
} from 'lucide-react';
import API_URL from '../api/config';
import { useAuth } from '../context/AuthContext';

const BookParcelPage = () => {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubsError, setHubsError] = useState('');

  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

  // Derived during render (never stored in separate state)
  const parsedWeight = parseFloat(weightKg);
  const validWeight = Number.isFinite(parsedWeight) && parsedWeight > 0 ? parsedWeight : 0;
  const baseCharge = 50 + 20 * validWeight;
  const estimatedCharge =
    validWeight > 0
      ? Math.round(serviceType === 'express' ? baseCharge * 1.5 : baseCharge)
      : 0;

  const selectedHub = hubs.find((h) => h._id === originHubId);
  const completedSteps =
    (originHubId ? 1 : 0) +
    (destinationCity.trim() && validWeight > 0 ? 1 : 0) +
    (serviceType ? 1 : 0);

  useEffect(() => {
    const fetchHubs = async () => {
      setHubsLoading(true);
      setHubsError('');
      try {
        const res = await fetch(`${API_URL}/api/v1/hubs`);
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || 'Failed to load hubs.');
        }
        setHubs(data.hubs || []);
        const firstOperational = (data.hubs || []).find((h) => h.isOperational);
        if (firstOperational) {
          setOriginHubId(firstOperational._id);
        }
      } catch (err) {
        setHubsError(err.message || 'Unable to load dispatch hubs.');
      } finally {
        setHubsLoading(false);
      }
    };

    fetchHubs();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setBookedParcel(null);
    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/api/v1/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg: Number(weightKg),
          serviceType,
        }),
      });

      if (response.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Booking failed.');
      }

      setBookedParcel(data.parcel);
      setDestinationCity('');
      setWeightKg('');
    } catch (err) {
      setSubmitError(err.message || 'Unable to book parcel.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>Book a Parcel</h1>
          <p className="page-subtitle">
            Dispatch from an operational regional hub with instant transparent pricing.
          </p>
        </div>
        <Link to="/my-parcels" className="btn btn-outline">
          View My Parcels
        </Link>
      </div>

      <div className="wizard-steps-bar">
        <div className={`wizard-step ${originHubId ? 'done' : 'active'}`}>
          <span>1</span> Origin Hub
        </div>
        <div className={`wizard-step ${destinationCity.trim() && validWeight > 0 ? 'done' : ''}`}>
          <span>2</span> Destination &amp; Weight
        </div>
        <div className={`wizard-step ${completedSteps === 3 ? 'done' : ''}`}>
          <span>3</span> Service &amp; Confirm
        </div>
      </div>

      <div className="book-grid">
        <div className="card">
          {hubsLoading ? (
            <div className="skeleton-stack">
              <div className="skeleton-line" />
              <div className="skeleton-line" />
              <div className="skeleton-line short" />
            </div>
          ) : hubsError ? (
            <div className="alert alert-error">{hubsError}</div>
          ) : (
            <form onSubmit={handleSubmit} className="form-stack">
              <div className="form-group">
                <label htmlFor="originHubId">
                  <MapPin size={14} /> Step 1 · Origin Dispatch Hub
                </label>
                <select
                  id="originHubId"
                  value={originHubId}
                  onChange={(e) => setOriginHubId(e.target.value)}
                  required
                >
                  <option value="">-- Select a hub --</option>
                  {hubs.map((hub) => (
                    <option key={hub._id} value={hub._id}>
                      {hub.name} ({hub.city} - {hub.pincode}){' '}
                      {hub.isOperational ? '' : '[Offline / Non-Operational]'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="destinationCity">Step 2 · Destination City</label>
                  <input
                    id="destinationCity"
                    type="text"
                    value={destinationCity}
                    onChange={(e) => setDestinationCity(e.target.value)}
                    placeholder="e.g. Mumbai, Pune, Surat"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="weightKg">Weight (0.1 – 30 kg)</label>
                  <input
                    id="weightKg"
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="30"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    placeholder="e.g. 2"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="serviceType">Step 3 · Service Speed</label>
                <select
                  id="serviceType"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  className="sr-only-select-fallback"
                >
                  <option value="standard">Standard</option>
                  <option value="express">Express (1.5× faster dispatch)</option>
                </select>

                <div className="tier-cards">
                  <button
                    type="button"
                    className={`tier-card ${serviceType === 'standard' ? 'selected' : ''}`}
                    onClick={() => setServiceType('standard')}
                  >
                    <div className="tier-head">
                      <Truck size={18} />
                      <strong>Standard Delivery</strong>
                    </div>
                    <span>Regular regional corridor · Base tariff (1×)</span>
                  </button>

                  <button
                    type="button"
                    className={`tier-card ${serviceType === 'express' ? 'selected' : ''}`}
                    onClick={() => setServiceType('express')}
                  >
                    <div className="tier-head">
                      <Zap size={18} />
                      <strong>Express Priority</strong>
                    </div>
                    <span>Priority tempo dispatch · 1.5× express rate</span>
                  </button>
                </div>
              </div>

              <div className="estimate-banner">
                <div>
                  <span>Estimated charge: ₹{estimatedCharge}</span>
                  <small>Rule: ₹50 + ₹20 × kg (×1.5 rounded for Express)</small>
                </div>
                <Package size={24} className="estimate-icon" />
              </div>

              {submitError && <div className="alert alert-error">{submitError}</div>}

              <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                <span>{submitting ? 'Booking Parcel...' : 'Confirm & Book Parcel'}</span>
                {!submitting && <ArrowRight size={16} />}
              </button>
            </form>
          )}
        </div>

        <aside className="card summary-card">
          <h3>Live Fare Breakdown</h3>
          <ul className="summary-list">
            <li>
              <span>Origin Hub</span>
              <strong>{selectedHub ? selectedHub.city : '—'}</strong>
            </li>
            <li>
              <span>Destination</span>
              <strong>{destinationCity.trim() || '—'}</strong>
            </li>
            <li>
              <span>Base Handling Fee</span>
              <strong>₹50</strong>
            </li>
            <li>
              <span>Weight Rate</span>
              <strong>₹20 / kg</strong>
            </li>
            <li>
              <span>Package Weight</span>
              <strong>{validWeight > 0 ? `${validWeight} kg` : '—'}</strong>
            </li>
            <li>
              <span>Service Tier</span>
              <strong className="capitalize">{serviceType}</strong>
            </li>
            <li className="summary-total">
              <span>Live Estimate</span>
              <strong>₹{estimatedCharge}</strong>
            </li>
          </ul>

          {bookedParcel && (
            <div className="booking-confirmed-card">
              <div className="confirmed-head">
                <CheckCircle2 size={20} />
                <strong>Parcel Booked Successfully!</strong>
              </div>
              <p>
                Tracking ID: <code className="tracking-code">{bookedParcel.trackingId}</code>
              </p>
              <p className="muted">Verified Server Charge: ₹{bookedParcel.charge}</p>
              <Link
                to={`/track/${bookedParcel.trackingId}`}
                className="btn btn-primary btn-sm btn-block"
              >
                <Navigation size={14} />
                <span>Track Parcel Live on Map</span>
              </Link>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
};

export default BookParcelPage;
