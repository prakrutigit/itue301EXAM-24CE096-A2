import {
  Clock,
  MapPin,
  Navigation,
  Pause,
  Play,
  RotateCcw,
  Truck,
  Weight,
  Zap,
} from 'lucide-react';

const STATUS_HEADLINES = {
  booked: 'Order confirmed at origin hub',
  'in-transit': 'Your parcel is on the move!',
  'out-for-delivery': 'Out for final delivery!',
  delivered: 'Delivered to destination!',
  cancelled: 'This shipment was cancelled',
};

const TrackingInfoPanel = ({
  parcel,
  progress01,
  remainingKm,
  currentLocation,
  isPlaying,
  onTogglePlay,
  onRestartDemo,
}) => {
  const pct = Math.round(progress01 * 100);
  const speedKmPerHour = parcel.serviceType === 'express' ? 58 : 42;
  const estMinutes =
    parcel.status === 'delivered'
      ? 0
      : parcel.status === 'cancelled'
      ? null
      : Math.max(2, Math.round((remainingKm / speedKmPerHour) * 60));

  const originText = parcel.originHubId
    ? `${parcel.originHubId.name} (${parcel.originHubId.city})`
    : 'Regional Origin Hub';

  return (
    <aside className="tracking-info-panel">
      <div className="panel-hero-card">
        <div className="panel-top-row">
          <span className="status-live-chip">
            <span className={`live-dot ${parcel.status === 'cancelled' ? 'off' : ''}`} />
            {parcel.status}
          </span>
          {parcel.serviceType === 'express' && (
            <span className="express-pill-premium">
              <Zap size={12} /> EXPRESS
            </span>
          )}
        </div>

        <h2 className="panel-headline">
          {STATUS_HEADLINES[parcel.status] || 'Tracking shipment'}
        </h2>
        <p className="panel-tracking-id">
          Tracking ID: <code>{parcel.trackingId}</code>
        </p>

        <div className="progress-block">
          <div className="progress-labels">
            <span>Journey Progress (Demo Simulation)</span>
            <strong>{pct}%</strong>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>

        {parcel.status !== 'cancelled' && (
          <div className="demo-controls-row">
            <button
              type="button"
              className="btn btn-dark btn-sm"
              onClick={onTogglePlay}
              disabled={parcel.status === 'delivered'}
            >
              {isPlaying ? <Pause size={14} /> : <Play size={14} />}
              <span>{isPlaying ? 'Pause Simulation' : 'Resume Simulation'}</span>
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onRestartDemo}
              title="Restart route demo"
            >
              <RotateCcw size={14} />
              <span>Restart</span>
            </button>
          </div>
        )}
      </div>

      <div className="metrics-grid-2x2">
        <div className="metric-tile">
          <div className="metric-icon">
            <Clock size={16} />
          </div>
          <div>
            <span className="metric-label">Estimated Delivery</span>
            <strong className="metric-value">
              {parcel.status === 'delivered'
                ? 'Arrived'
                : estMinutes === null
                ? 'Cancelled'
                : `${estMinutes} mins`}
            </strong>
          </div>
        </div>

        <div className="metric-tile">
          <div className="metric-icon">
            <Navigation size={16} />
          </div>
          <div>
            <span className="metric-label">Distance Remaining</span>
            <strong className="metric-value">{remainingKm.toFixed(1)} km</strong>
          </div>
        </div>

        <div className="metric-tile wide">
          <div className="metric-icon">
            <Truck size={16} />
          </div>
          <div>
            <span className="metric-label">Current Simulated Location</span>
            <strong className="metric-value">{currentLocation}</strong>
          </div>
        </div>

        <div className="metric-tile wide">
          <div className="metric-icon">
            <MapPin size={16} />
          </div>
          <div>
            <span className="metric-label">Route</span>
            <strong className="metric-value">
              {originText} → {parcel.destinationCity}
            </strong>
          </div>
        </div>
      </div>

      <div className="parcel-specs-strip">
        <div>
          <Weight size={14} />
          <span>{parcel.weightKg} kg</span>
        </div>
        <div>
          <span className="capitalize">{parcel.serviceType} tier</span>
        </div>
        <div>
          <strong>₹{parcel.charge}</strong>
        </div>
      </div>
    </aside>
  );
};

export default TrackingInfoPanel;
