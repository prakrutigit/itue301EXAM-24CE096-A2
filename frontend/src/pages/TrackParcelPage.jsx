import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import API_URL from '../api/config';
import { useAuth } from '../context/AuthContext';
import ParcelTrackingMap from '../components/tracking/ParcelTrackingMap';
import TrackingInfoPanel from '../components/tracking/TrackingInfoPanel';
import DeliveryTimeline from '../components/tracking/DeliveryTimeline';
import {
  buildFallbackRoute,
  fetchRoadRoute,
  getInitialProgressForStatus,
  getNearestLocationLabel,
  getTargetCapForStatus,
  interpolateAlongRoute,
} from '../utils/trackingRoutes';

const TrackParcelPage = () => {
  const { trackingId } = useParams();
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcel, setParcel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [routePoints, setRoutePoints] = useState([]);
  const [routeSource, setRouteSource] = useState('corridor-fallback');
  const [progress01, setProgress01] = useState(0.1);
  const [isPlaying, setIsPlaying] = useState(true);

  const loadParcel = async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError('');

    try {
      const response = await fetch(`${API_URL}/api/v1/parcels/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to load tracking details.');
      }

      const list = data.parcels || [];
      const found = trackingId
        ? list.find((p) => p.trackingId === trackingId)
        : list[0];

      if (!found) {
        setError(`No parcel found with tracking ID "${trackingId}".`);
        setParcel(null);
      } else {
        setParcel(found);
        setProgress01((prev) => {
          const init = getInitialProgressForStatus(found.status);
          return isManualRefresh ? Math.max(prev, init) : init;
        });
      }
    } catch (err) {
      setError(err.message || 'Unable to fetch tracking data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadParcel(false);
  }, [trackingId, token]);

  // Resolve road-following route (OSRM with deterministic corridor fallback)
  useEffect(() => {
    if (!parcel) return undefined;

    const originCity = parcel.originHubId?.city || 'Anand';
    const destCity = parcel.destinationCity || 'Mumbai';

    // Set immediate fallback first so map renders instantaneously
    setRoutePoints(buildFallbackRoute(originCity, destCity));
    setRouteSource('corridor-fallback');

    let cancelled = false;
    fetchRoadRoute(originCity, destCity).then((result) => {
      if (!cancelled && result?.points?.length >= 2) {
        setRoutePoints(result.points);
        setRouteSource(result.source);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [parcel?._id, parcel?.originHubId?.city, parcel?.destinationCity]);

  // Smooth demo movement loop bounded by actual parcel status
  useEffect(() => {
    if (!parcel || !isPlaying) return undefined;
    if (parcel.status === 'delivered' || parcel.status === 'cancelled') return undefined;

    const cap = getTargetCapForStatus(parcel.status);
    const stepPerTick = parcel.serviceType === 'express' ? 0.0028 : 0.0018;

    const timer = setInterval(() => {
      setProgress01((prev) => {
        if (prev >= cap) {
          // Loop gently within the active status window so demo motion stays visible
          const startFloor = getInitialProgressForStatus(parcel.status);
          return startFloor;
        }
        return Math.min(cap, prev + stepPerTick);
      });
    }, 180);

    return () => clearInterval(timer);
  }, [parcel?.status, parcel?.serviceType, isPlaying]);

  const vehicleState = useMemo(
    () => interpolateAlongRoute(routePoints, progress01),
    [routePoints, progress01]
  );

  const originCity = parcel?.originHubId?.city || 'Origin Hub';
  const currentLocation = useMemo(() => {
    if (!parcel) return '';
    return getNearestLocationLabel(
      vehicleState,
      originCity,
      parcel.destinationCity,
      progress01
    );
  }, [vehicleState, originCity, parcel, progress01]);

  const handleRestartDemo = () => {
    if (!parcel) return;
    setProgress01(getInitialProgressForStatus(parcel.status));
    setIsPlaying(true);
  };

  if (loading) {
    return (
      <section className="page-container">
        <div className="tracking-skeleton-grid">
          <div className="skeleton-box tall" />
          <div className="skeleton-box side" />
        </div>
      </section>
    );
  }

  if (error || !parcel) {
    return (
      <section className="page-container">
        <div className="card empty-state">
          <h3>Tracking Unavailable</h3>
          <p>{error || 'We could not find that shipment.'}</p>
          <Link to="/my-parcels" className="btn btn-primary">
            <ArrowLeft size={16} /> Back to My Parcels
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="page-container tracking-page">
      <div className="tracking-topbar">
        <div className="tracking-back-group">
          <Link to="/my-parcels" className="btn btn-outline btn-sm">
            <ArrowLeft size={15} />
            <span>My Parcels</span>
          </Link>
          <div>
            <h1>Live Parcel Tracking</h1>
            <p className="page-subtitle">
              Real shipment status synced with MongoDB · Simulated highway route visualization
            </p>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => loadParcel(true)}
          disabled={refreshing}
        >
          <RefreshCw size={15} className={refreshing ? 'spin' : ''} />
          <span>{refreshing ? 'Syncing...' : 'Refresh Status'}</span>
        </button>
      </div>

      <div className="tracking-hero-layout">
        <ParcelTrackingMap
          routePoints={routePoints}
          vehicleState={vehicleState}
          trackingId={parcel.trackingId}
          originLabel={
            parcel.originHubId
              ? `${parcel.originHubId.name}, ${parcel.originHubId.city}`
              : 'Origin Hub'
          }
          destinationLabel={parcel.destinationCity}
          status={parcel.status}
          isPlaying={isPlaying}
          routeSource={routeSource}
        />

        <TrackingInfoPanel
          parcel={parcel}
          progress01={progress01}
          remainingKm={vehicleState.remainingKm}
          currentLocation={currentLocation}
          isPlaying={isPlaying}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onRestartDemo={handleRestartDemo}
        />
      </div>

      <div className="card timeline-card">
        <div className="timeline-card-header">
          <h3>Shipment Journey</h3>
          <span className="muted">
            Backend status: <strong className="capitalize">{parcel.status}</strong>
          </span>
        </div>
        <DeliveryTimeline
          status={parcel.status}
          createdAt={parcel.createdAt}
          updatedAt={parcel.updatedAt}
        />
      </div>
    </section>
  );
};

export default TrackParcelPage;
