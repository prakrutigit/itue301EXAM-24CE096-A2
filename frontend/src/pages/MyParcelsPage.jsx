import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Navigation,
  Package,
  PackagePlus,
  Search,
  Truck,
} from 'lucide-react';
import API_URL from '../api/config';
import { useAuth } from '../context/AuthContext';
import ParcelCard from '../components/ParcelCard';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

const MyParcelsPage = () => {
  const { customer, token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  useEffect(() => {
    const fetchMyParcels = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(`${API_URL}/api/v1/parcels/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.status === 401) {
          logout();
          navigate('/');
          return;
        }

        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.message || 'Request failed');
        }

        setParcels(data.parcels || []);
      } catch {
        setError('Unable to load your parcels. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchMyParcels();
  }, [token, logout, navigate]);

  const handleCancel = async (trackingId) => {
    const target = parcels.find((p) => p.trackingId === trackingId);
    if (!target) return;

    setActionMessage('');
    try {
      const response = await fetch(`${API_URL}/api/v1/parcels/${target._id}/cancel`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to cancel parcel.');
      }

      // Update parcel directly in state from response (no full re-fetch)
      setParcels((prev) =>
        prev.map((p) => (p._id === data.parcel._id ? data.parcel : p))
      );
      setActionMessage(`Parcel ${trackingId} has been cancelled.`);
    } catch (err) {
      setActionMessage(err.message || 'Unable to cancel parcel.');
    }
  };

  // Client-side filtering derived at render time from already-fetched array
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredParcels = parcels.filter((parcel) => {
    const matchesStatus = statusFilter === 'All' || parcel.status === statusFilter;
    const matchesSearch =
      !normalizedSearch ||
      parcel.trackingId.toLowerCase().includes(normalizedSearch) ||
      parcel.destinationCity.toLowerCase().includes(normalizedSearch);
    return matchesStatus && matchesSearch;
  });

  const activeParcel = parcels.find(
    (p) => p.status === 'in-transit' || p.status === 'out-for-delivery' || p.status === 'booked'
  );
  const activeCount = parcels.filter(
    (p) => p.status !== 'delivered' && p.status !== 'cancelled'
  ).length;
  const deliveredCount = parcels.filter((p) => p.status === 'delivered').length;

  return (
    <section className="page-container">
      <div className="dashboard-welcome-card">
        <div>
          <span className="welcome-eyebrow">Customer Logistics Hub</span>
          <h1>Welcome back, {customer?.name || 'Customer'}</h1>
          <p className="page-subtitle">
            Monitor live shipments, open the interactive tracking map, or schedule a new dispatch.
          </p>
        </div>

        <div className="welcome-actions">
          {activeParcel && (
            <button
              type="button"
              className="btn btn-dark"
              onClick={() => navigate(`/track/${activeParcel.trackingId}`)}
            >
              <Navigation size={15} />
              <span>Track Active Shipment</span>
            </button>
          )}
          <Link to="/book" className="btn btn-primary">
            <PackagePlus size={16} />
            <span>Book Parcel</span>
          </Link>
        </div>
      </div>

      <div className="stats-strip">
        <div className="stat-card">
          <span className="stat-icon blue">
            <Package size={18} />
          </span>
          <div>
            <span className="stat-label">Total Shipments</span>
            <strong className="stat-value">{parcels.length}</strong>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon coral">
            <Truck size={18} />
          </span>
          <div>
            <span className="stat-label">Active / En Route</span>
            <strong className="stat-value">{activeCount}</strong>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon green">
            <CheckCircle2 size={18} />
          </span>
          <div>
            <span className="stat-label">Delivered</span>
            <strong className="stat-value">{deliveredCount}</strong>
          </div>
        </div>
      </div>

      {activeParcel && !loading && !error && (
        <div className="active-spotlight">
          <div className="spotlight-left">
            <span className="spotlight-badge">
              <span className="pulse-dot" /> Live Map Ready
            </span>
            <h3>
              {activeParcel.trackingId} → {activeParcel.destinationCity}
            </h3>
            <p>
              Current status: <strong className="capitalize">{activeParcel.status}</strong> ·{' '}
              {activeParcel.weightKg} kg ({activeParcel.serviceType})
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate(`/track/${activeParcel.trackingId}`)}
          >
            <Navigation size={15} />
            <span>Open Live Map</span>
          </button>
        </div>
      )}

      <div className="page-header shipments-header">
        <div>
          <h2>Recent &amp; All Shipments</h2>
          <p className="page-subtitle">
            {filteredParcels.length} of {parcels.length} shipment{parcels.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="toolbar">
          <div className="search-input-wrap">
            <Search size={15} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tracking ID or city..."
              aria-label="Search by tracking ID"
            />
          </div>

          <select
            id="statusFilter"
            aria-label="Status Filter"
            className="status-filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option === 'All' ? 'Status: All' : option}
              </option>
            ))}
          </select>
        </div>
      </div>

      {actionMessage && <div className="alert alert-info">{actionMessage}</div>}

      {loading ? (
        <div className="parcel-grid">
          {[1, 2, 3].map((n) => (
            <div key={n} className="card skeleton-card">
              <div className="skeleton-line short" />
              <div className="skeleton-line" />
              <div className="skeleton-line" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="alert alert-error">{error}</div>
      ) : filteredParcels.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-illustration">
            <Truck size={38} strokeWidth={1.6} />
          </div>
          <h3>No parcels found</h3>
          <p>
            {statusFilter === 'All' && !normalizedSearch
              ? 'You have not booked any parcels yet. Schedule your first shipment in seconds.'
              : 'No shipments match your current status filter or search query.'}
          </p>
          <Link to="/book" className="btn btn-primary btn-sm">
            Book Your First Parcel
          </Link>
        </div>
      ) : (
        <div className="parcel-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleCancel}
              onTrack={(id) => navigate(`/track/${id}`)}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default MyParcelsPage;
