import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Package,
  RefreshCw,
  Search,
  Truck,
} from 'lucide-react';
import API_URL from '../api/config';
import { useAuth } from '../context/AuthContext';

const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const AgentPanel = () => {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [cacheHeader, setCacheHeader] = useState('');
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const loadAgentData = async () => {
    setLoading(true);
    setError('');
    try {
      const [hubsRes, parcelsRes] = await Promise.all([
        fetch(`${API_URL}/api/v1/hubs`),
        fetch(`${API_URL}/api/v1/parcels`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (parcelsRes.status === 401) {
        logout();
        navigate('/');
        return;
      }

      setCacheHeader(hubsRes.headers.get('X-Cache') || '');
      const hubsData = await hubsRes.json();
      const parcelsData = await parcelsRes.json();

      if (!hubsRes.ok || !hubsData.success) {
        throw new Error(hubsData.message || 'Failed to load hubs');
      }
      if (!parcelsRes.ok || !parcelsData.success) {
        throw new Error(parcelsData.message || 'Failed to load parcels');
      }

      setHubs(hubsData.hubs || []);
      setParcels(parcelsData.parcels || []);
    } catch (err) {
      setError(err.message || 'Failed to load agent operations data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAgentData();
  }, [token]);

  const handleToggleHub = async (hubId) => {
    setStatusMessage('');
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/hubs/${hubId}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Unable to update hub.');
      }

      setHubs((prev) => prev.map((h) => (h._id === data.hub._id ? data.hub : h)));
      setCacheHeader('INVALIDATED');
      setStatusMessage(
        `Hub "${data.hub.name}" is now ${
          data.hub.isOperational ? 'Operational' : 'Offline'
        } (cache cleared).`
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const getNextStatus = (currentStatus) => {
    const idx = STATUS_FLOW.indexOf(currentStatus);
    if (idx === -1 || idx >= STATUS_FLOW.length - 1) return null;
    return STATUS_FLOW[idx + 1];
  };

  const handleAdvanceStatus = async (parcelId, nextStatus) => {
    setStatusMessage('');
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/parcels/${parcelId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Unable to advance parcel status.');
      }

      setParcels((prev) =>
        prev.map((p) => (p._id === data.parcel._id ? data.parcel : p))
      );
      setStatusMessage(
        `Parcel ${data.parcel.trackingId} moved to "${data.parcel.status}".`
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const operationalCount = hubs.filter((h) => h.isOperational).length;
  const activeQueueCount = parcels.filter(
    (p) => p.status !== 'delivered' && p.status !== 'cancelled'
  ).length;
  const deliveredCount = parcels.filter((p) => p.status === 'delivered').length;

  const q = searchQuery.trim().toLowerCase();
  const filteredParcels = parcels.filter((parcel) => {
    const matchesStatus = statusFilter === 'All' || parcel.status === statusFilter;
    const matchesSearch =
      !q ||
      parcel.trackingId.toLowerCase().includes(q) ||
      parcel.destinationCity.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <span className="welcome-eyebrow">Operations Command</span>
          <h1>Agent Operations Panel</h1>
          <p className="page-subtitle">
            Manage regional hub availability and advance parcel delivery stages sequentially.
          </p>
        </div>
        <button type="button" onClick={loadAgentData} className="btn btn-outline">
          <RefreshCw size={15} />
          <span>Refresh Data</span>
        </button>
      </div>

      <div className="stats-strip">
        <div className="stat-card">
          <span className="stat-icon blue">
            <Building2 size={18} />
          </span>
          <div>
            <span className="stat-label">Operational Hubs</span>
            <strong className="stat-value">
              {operationalCount} / {hubs.length}
            </strong>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon coral">
            <Truck size={18} />
          </span>
          <div>
            <span className="stat-label">Active Dispatch Queue</span>
            <strong className="stat-value">{activeQueueCount}</strong>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon green">
            <CheckCircle2 size={18} />
          </span>
          <div>
            <span className="stat-label">Delivered Parcels</span>
            <strong className="stat-value">{deliveredCount}</strong>
          </div>
        </div>
      </div>

      {statusMessage && <div className="alert alert-info">{statusMessage}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card loading-state">Loading hub &amp; parcel operations...</div>
      ) : (
        <div className="agent-grid">
          <div className="card">
            <div className="section-title-row">
              <h2>Regional Hubs</h2>
              {cacheHeader && <span className="cache-tag">X-Cache: {cacheHeader}</span>}
            </div>
            <div className="table-wrap">
              <table className="data-table responsive-stack-table">
                <thead>
                  <tr>
                    <th>Hub</th>
                    <th>City / Pincode</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {hubs.map((hub) => (
                    <tr key={hub._id}>
                      <td data-label="Hub">
                        <strong>{hub.name}</strong>
                      </td>
                      <td data-label="City / Pincode">
                        {hub.city} ({hub.pincode})
                      </td>
                      <td data-label="Status">
                        <span className={hub.isOperational ? 'badge-ok' : 'badge-off'}>
                          {hub.isOperational ? 'Operational' : 'Offline'}
                        </span>
                      </td>
                      <td data-label="Action">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleToggleHub(hub._id)}
                        >
                          Toggle Status
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="section-title-row">
              <div>
                <h2>Parcel Status Queue</h2>
                <span className="flow-hint">
                  booked → in-transit → out-for-delivery → delivered
                </span>
              </div>

              <div className="toolbar">
                <div className="search-input-wrap">
                  <Search size={14} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search ID or city..."
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="compact-select"
                >
                  <option value="All">All statuses</option>
                  {STATUS_FLOW.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                  <option value="cancelled">cancelled</option>
                </select>
              </div>
            </div>

            {filteredParcels.length === 0 ? (
              <div className="empty-state">
                <Package size={28} />
                <p className="muted">No parcels match the current filter.</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table responsive-stack-table">
                  <thead>
                    <tr>
                      <th>Tracking ID</th>
                      <th>Route</th>
                      <th>Tier &amp; Weight</th>
                      <th>Current Status</th>
                      <th>Next Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredParcels.map((parcel) => {
                      const next = getNextStatus(parcel.status);
                      return (
                        <tr key={parcel._id}>
                          <td data-label="Tracking ID">
                            <code className="table-code">{parcel.trackingId}</code>
                          </td>
                          <td data-label="Route">
                            {parcel.originHubId?.city || 'Hub'} → {parcel.destinationCity}
                          </td>
                          <td data-label="Tier & Weight">
                            <span className="capitalize">{parcel.serviceType}</span> ·{' '}
                            {parcel.weightKg} kg
                          </td>
                          <td data-label="Current Status">
                            <span className="status-text">{parcel.status}</span>
                          </td>
                          <td data-label="Next Action">
                            {next ? (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => handleAdvanceStatus(parcel._id, next)}
                              >
                                <span>Move to {next}</span>
                                <ArrowRight size={13} />
                              </button>
                            ) : (
                              <span className="muted">Completed</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default AgentPanel;
