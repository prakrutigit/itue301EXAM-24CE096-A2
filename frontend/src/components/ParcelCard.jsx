import { MapPin, Navigation, Package, Weight, Zap } from 'lucide-react';

const STATUS_COLOR_MAP = {
  booked: '#2563eb',
  'in-transit': '#ea580c',
  'out-for-delivery': '#7c3aed',
  delivered: '#16a34a',
  cancelled: '#6b7280',
};

const ParcelCard = ({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
  onTrack,
}) => {
  const badgeColor = STATUS_COLOR_MAP[status] || '#6b7280';

  return (
    <article className="parcel-card">
      <div className="parcel-card-top">
        <div className="parcel-meta-row">
          <span className="parcel-label">
            <Package size={12} /> Tracking ID
          </span>
          <div className="parcel-badges">
            {serviceType === 'express' && (
              <span className="express-tag">
                <Zap size={11} /> EXPRESS
              </span>
            )}
            <span
              className="status-pill"
              style={{ backgroundColor: badgeColor }}
            >
              {status}
            </span>
          </div>
        </div>
        <h3 className="parcel-tracking" title={trackingId}>
          {trackingId}
        </h3>
      </div>

      <div className="parcel-details-grid">
        <div className="parcel-detail">
          <span className="detail-label">
            <MapPin size={12} /> Destination
          </span>
          <span className="detail-value">{destinationCity}</span>
        </div>
        <div className="parcel-detail">
          <span className="detail-label">
            <Weight size={12} /> Weight
          </span>
          <span className="detail-value">{weightKg} kg</span>
        </div>
        <div className="parcel-detail">
          <span className="detail-label">Service</span>
          <span className="detail-value capitalize">{serviceType}</span>
        </div>
        <div className="parcel-detail">
          <span className="detail-label">Charge</span>
          <span className="detail-value price">₹{charge}</span>
        </div>
      </div>

      <div className="parcel-card-footer">
        {onTrack && (
          <button
            type="button"
            className="btn btn-track btn-sm"
            onClick={() => onTrack(trackingId)}
          >
            <Navigation size={14} />
            <span>Track Live</span>
          </button>
        )}
        {status === 'booked' && (
          <button
            type="button"
            className="btn btn-danger-outline btn-sm"
            onClick={() => onCancel(trackingId)}
          >
            Cancel
          </button>
        )}
      </div>
    </article>
  );
};

export default ParcelCard;
