import { Check, Package, Truck, MapPin, CheckCircle2, XCircle } from 'lucide-react';

const JOURNEY_STAGES = [
  {
    key: 'booked',
    label: 'Booked',
    description: 'Order confirmed and shipping label created',
    icon: Package,
  },
  {
    key: 'picked-up',
    label: 'Picked Up',
    description: 'Scanned at origin courier hub',
    icon: Check,
  },
  {
    key: 'in-transit',
    label: 'In Transit',
    description: 'Moving along inter-city highway corridor',
    icon: Truck,
  },
  {
    key: 'out-for-delivery',
    label: 'Out for Delivery',
    description: 'Courier tempo is near destination zone',
    icon: MapPin,
  },
  {
    key: 'delivered',
    label: 'Delivered',
    description: 'Handed over to recipient',
    icon: CheckCircle2,
  },
];

const getStageIndexForBackendStatus = (status) => {
  switch (status) {
    case 'booked':
      return 0;
    case 'in-transit':
      return 2; // Booked & Picked Up completed, In Transit active
    case 'out-for-delivery':
      return 3;
    case 'delivered':
      return 4;
    default:
      return 0;
  }
};

const formatRealTimestamp = (iso) => {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return null;
  }
};

const DeliveryTimeline = ({ status, createdAt, updatedAt }) => {
  if (status === 'cancelled') {
    return (
      <div className="timeline-cancelled-banner">
        <XCircle size={20} />
        <div>
          <strong>Shipment Cancelled</strong>
          <span>
            This booking was cancelled
            {updatedAt ? ` on ${formatRealTimestamp(updatedAt)}` : ''}.
          </span>
        </div>
      </div>
    );
  }

  const activeIdx = getStageIndexForBackendStatus(status);
  const bookedTime = formatRealTimestamp(createdAt);
  const latestUpdateTime = formatRealTimestamp(updatedAt);

  return (
    <div className="journey-timeline" aria-label="Parcel delivery journey">
      {JOURNEY_STAGES.map((stage, idx) => {
        const Icon = stage.icon;
        const isCompleted = status === 'delivered' ? idx <= activeIdx : idx < activeIdx;
        const isCurrent = status !== 'delivered' && idx === activeIdx;

        // Only show real backend timestamps where they actually exist
        let stageTime = null;
        if (idx === 0 && bookedTime) {
          stageTime = bookedTime;
        } else if (idx === activeIdx && idx > 0 && latestUpdateTime) {
          stageTime = latestUpdateTime;
        }

        const stateClass = isCompleted
          ? 'completed'
          : isCurrent
          ? 'current'
          : 'upcoming';

        return (
          <div key={stage.key} className={`timeline-step ${stateClass}`}>
            <div className="timeline-rail">
              <div className="timeline-node">
                {isCompleted ? <Check size={15} strokeWidth={2.75} /> : <Icon size={15} />}
              </div>
              {idx < JOURNEY_STAGES.length - 1 && <div className="timeline-connector" />}
            </div>

            <div className="timeline-body">
              <div className="timeline-head">
                <span className="timeline-title">{stage.label}</span>
                {stageTime && <span className="timeline-time">{stageTime}</span>}
              </div>
              <p className="timeline-desc">{stage.description}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default DeliveryTimeline;
