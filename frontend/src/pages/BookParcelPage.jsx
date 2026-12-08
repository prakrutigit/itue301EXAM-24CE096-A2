import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
            Schedule a pickup from an operational SwiftParcel hub with transparent pricing.
          </p>
        </div>
        <Link to="/my-parcels" className="btn btn-outline">
          View My Parcels
        </Link>
      </div>

      <div className="book-grid">
        <div className="card">
          {hubsLoading ? (
            <div className="loading-state">Loading available hubs...</div>
          ) : hubsError ? (
            <div className="alert alert-error">{hubsError}</div>
          ) : (
            <form onSubmit={handleSubmit} className="form-stack">
              <div className="form-group">
                <label htmlFor="originHubId">Origin Hub</label>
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
                      {hub.isOperational ? '' : '[Non-Operational]'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="destinationCity">Destination City</label>
                <input
                  id="destinationCity"
                  type="text"
                  value={destinationCity}
                  onChange={(e) => setDestinationCity(e.target.value)}
                  placeholder="e.g. Mumbai"
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="weightKg">Weight (kg)</label>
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

                <div className="form-group">
                  <label htmlFor="serviceType">Service Type</label>
                  <select
                    id="serviceType"
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value)}
                  >
                    <option value="standard">Standard</option>
                    <option value="express">Express (1.5× faster dispatch)</option>
                  </select>
                </div>
              </div>

              <div className="estimate-banner">
                <span>Estimated charge: ₹{estimatedCharge}</span>
                <small>Rule: ₹50 + ₹20 × kg (×1.5 for Express)</small>
              </div>

              {submitError && <div className="alert alert-error">{submitError}</div>}

              <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                {submitting ? 'Booking Parcel...' : 'Confirm & Book Parcel'}
              </button>
            </form>
          )}
        </div>

        <aside className="card summary-card">
          <h3>Booking Summary</h3>
          <ul className="summary-list">
            <li>
              <span>Base Handling Fee</span>
              <strong>₹50</strong>
            </li>
            <li>
              <span>Weight Rate</span>
              <strong>₹20 / kg</strong>
            </li>
            <li>
              <span>Selected Weight</span>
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
            <div className="alert alert-success">
              <strong>Parcel Booked Successfully!</strong>
              <p>
                Tracking ID: <code className="tracking-code">{bookedParcel.trackingId}</code>
              </p>
              <p>Final Server Charge: ₹{bookedParcel.charge}</p>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
};

export default BookParcelPage;
