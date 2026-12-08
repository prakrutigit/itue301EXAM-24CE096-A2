import L from 'leaflet';

/**
 * Generates an oriented SVG Courier Mini-Truck / Tempo marker icon for Leaflet.
 * Vehicle rotates along its travel bearing without flipping upside down on westbound routes.
 */
export const createCourierTempoIcon = (bearingDeg = 90, isMoving = true) => {
  const isFacingLeft = bearingDeg > 180 && bearingDeg < 360;
  const tilt = isFacingLeft ? bearingDeg - 270 : bearingDeg - 90;
  const clampedTilt = Math.max(-35, Math.min(35, tilt));
  const flipTransform = isFacingLeft ? 'scaleX(-1)' : '';

  const html = `
    <div class="tempo-marker-wrap ${isMoving ? 'is-moving' : ''}">
      <div class="tempo-pulse-ring"></div>
      <div class="tempo-svg-rotator" style="transform: rotate(${clampedTilt}deg) ${flipTransform};">
        <svg width="52" height="36" viewBox="0 0 64 44" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="SwiftParcel Courier Tempo">
          <ellipse cx="32" cy="40" rx="26" ry="3" fill="rgba(15, 23, 42, 0.24)" />
          <!-- Cargo Box -->
          <rect x="4" y="9" width="35" height="23" rx="4" fill="#FF5A36" stroke="#FFFFFF" stroke-width="2" />
          <!-- Parcel Badge inside Cargo -->
          <rect x="11" y="14" width="12" height="10" rx="2" fill="#FFF7ED" />
          <path d="M11 18H23M17 14V24" stroke="#EA580C" stroke-width="1.5" />
          <text x="26" y="22" fill="#FFFFFF" font-size="7" font-weight="800" font-family="Inter, sans-serif">SP</text>
          <!-- Tempo Cab -->
          <path d="M39 14H50.5C52.5 14 54.2 15.1 55.1 16.9L58.5 23.5C59 24.4 59.2 25.4 59.2 26.4V32H39V14Z" fill="#1E293B" stroke="#FFFFFF" stroke-width="2" />
          <!-- Windshield -->
          <path d="M43 17H49.6C50.7 17 51.7 17.6 52.2 18.6L54.4 23H43V17Z" fill="#93C5FD" />
          <!-- Headlight -->
          <rect x="57" y="26" width="3" height="3.5" rx="1" fill="#FDE047" />
          <!-- Wheels -->
          <circle cx="16" cy="33" r="5.5" fill="#0F172A" stroke="#FFFFFF" stroke-width="2" />
          <circle cx="16" cy="33" r="2" fill="#94A3B8" />
          <circle cx="48" cy="33" r="5.5" fill="#0F172A" stroke="#FFFFFF" stroke-width="2" />
          <circle cx="48" cy="33" r="2" fill="#94A3B8" />
        </svg>
      </div>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'swift-tempo-div-icon',
    iconSize: [56, 40],
    iconAnchor: [28, 22],
    popupAnchor: [0, -18],
  });
};

export const createEndpointMarkerIcon = (kind = 'origin') => {
  const isOrigin = kind === 'origin';
  const html = isOrigin
    ? `<div class="map-pin-badge origin"><span class="pin-dot"></span><span>HUB</span></div>`
    : `<div class="map-pin-badge destination"><span class="pin-dot"></span><span>DEST</span></div>`;

  return L.divIcon({
    html,
    className: 'swift-endpoint-div-icon',
    iconSize: [54, 28],
    iconAnchor: [27, 14],
    popupAnchor: [0, -14],
  });
};
