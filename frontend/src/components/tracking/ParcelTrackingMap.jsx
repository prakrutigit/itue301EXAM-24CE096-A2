import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Minus, Plus, Route as RouteIcon } from 'lucide-react';
import {
  createCourierTempoIcon,
  createEndpointMarkerIcon,
} from './AnimatedDeliveryVehicle';

const ParcelTrackingMap = ({
  routePoints,
  vehicleState,
  trackingId,
  originLabel,
  destinationLabel,
  status,
  isPlaying,
  routeSource,
}) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const baseLineRef = useRef(null);
  const dashLineRef = useRef(null);
  const completedLineRef = useRef(null);
  const originMarkerRef = useRef(null);
  const destMarkerRef = useRef(null);
  const vehicleMarkerRef = useRef(null);

  const [followVehicle, setFollowVehicle] = useState(true);
  const [tileError, setTileError] = useState(false);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;

    const initialCenter = routePoints?.[0]
      ? [routePoints[0].lat, routePoints[0].lng]
      : [22.5645, 72.9289];

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: 9,
      zoomControl: false,
      attributionControl: true,
    });

    const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    });

    tileLayer.on('tileerror', () => {
      setTileError(true);
    });
    tileLayer.on('tileload', () => {
      setTileError(false);
    });

    tileLayer.addTo(map);

    map.on('dragstart', () => {
      setFollowVehicle(false);
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Draw or update route polylines and endpoint markers when routePoints changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !routePoints || routePoints.length < 2) return;

    const latLngs = routePoints.map((pt) => [pt.lat, pt.lng]);

    if (baseLineRef.current) baseLineRef.current.remove();
    if (dashLineRef.current) dashLineRef.current.remove();
    if (originMarkerRef.current) originMarkerRef.current.remove();
    if (destMarkerRef.current) destMarkerRef.current.remove();

    baseLineRef.current = L.polyline(latLngs, {
      color: '#cbd5e1',
      weight: 6,
      opacity: 0.9,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(map);

    dashLineRef.current = L.polyline(latLngs, {
      color: '#ff5a36',
      weight: 3,
      opacity: 0.55,
      dashArray: '8, 10',
      className: 'animated-route-dash',
    }).addTo(map);

    const startPt = latLngs[0];
    const endPt = latLngs[latLngs.length - 1];

    originMarkerRef.current = L.marker(startPt, {
      icon: createEndpointMarkerIcon('origin'),
    })
      .bindPopup(`<strong>Origin Hub</strong><br/>${originLabel}`)
      .addTo(map);

    destMarkerRef.current = L.marker(endPt, {
      icon: createEndpointMarkerIcon('destination'),
    })
      .bindPopup(`<strong>Destination</strong><br/>${destinationLabel}`)
      .addTo(map);

    const bounds = L.latLngBounds(latLngs);
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 11 });
  }, [routePoints, originLabel, destinationLabel]);

  // Update moving courier tempo marker & completed route trail smoothly
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !vehicleState || !routePoints || routePoints.length === 0) return;

    const pos = [vehicleState.lat, vehicleState.lng];
    const icon = createCourierTempoIcon(vehicleState.bearing, isPlaying && status !== 'delivered' && status !== 'cancelled');

    const popupHtml = `
      <div class="tempo-popup">
        <strong>SwiftParcel Courier Tempo</strong>
        <div>Tracking: <code>${trackingId}</code></div>
        <div>Status: <b>${status}</b></div>
        <div>Remaining: ${vehicleState.remainingKm.toFixed(1)} km</div>
        <span class="tempo-popup-demo">DEMO / SIMULATED ROUTE</span>
      </div>
    `;

    if (!vehicleMarkerRef.current) {
      vehicleMarkerRef.current = L.marker(pos, { icon, zIndexOffset: 500 })
        .bindPopup(popupHtml)
        .addTo(map);
    } else {
      vehicleMarkerRef.current.setLatLng(pos);
      vehicleMarkerRef.current.setIcon(icon);
      vehicleMarkerRef.current.setPopupContent(popupHtml);
    }

    const passedTrail = routePoints
      .slice(0, Math.max(1, vehicleState.passedIndex + 1))
      .map((pt) => [pt.lat, pt.lng]);
    passedTrail.push(pos);

    if (completedLineRef.current) {
      completedLineRef.current.setLatLngs(passedTrail);
    } else {
      completedLineRef.current = L.polyline(passedTrail, {
        color: '#ff5a36',
        weight: 5,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(map);
    }

    if (followVehicle) {
      map.panTo(pos, { animate: true, duration: 0.35 });
    }
  }, [vehicleState, routePoints, trackingId, status, isPlaying, followVehicle]);

  const handleFitRoute = () => {
    const map = mapRef.current;
    if (!map || !routePoints || routePoints.length < 2) return;
    setFollowVehicle(false);
    map.fitBounds(
      L.latLngBounds(routePoints.map((pt) => [pt.lat, pt.lng])),
      { padding: [48, 48] }
    );
  };

  const handleCenterTempo = () => {
    const map = mapRef.current;
    if (!map || !vehicleState) return;
    setFollowVehicle(true);
    map.setView([vehicleState.lat, vehicleState.lng], Math.max(map.getZoom(), 10), {
      animate: true,
    });
  };

  return (
    <div className="tracking-map-shell">
      <div className="map-top-badges">
        <span className="demo-gps-pill">
          <span className="pulse-dot" />
          DEMO / SIMULATED TRACKING
        </span>
        <span className="route-source-pill">
          {routeSource === 'osrm-road' ? 'OpenStreetMap Road Route' : 'Regional Highway Corridor'}
        </span>
      </div>

      <div ref={containerRef} className="leaflet-map-canvas" />

      {tileError && (
        <div className="map-tile-warning">
          Map tiles could not load from OpenStreetMap right now; route polyline and live tempo simulation remain active.
        </div>
      )}

      <div className="map-floating-controls">
        <button
          type="button"
          className={`map-ctrl-btn ${followVehicle ? 'active' : ''}`}
          onClick={handleCenterTempo}
          title="Follow Courier Tempo"
        >
          <Crosshair size={16} />
          <span>Follow</span>
        </button>
        <button
          type="button"
          className="map-ctrl-btn"
          onClick={handleFitRoute}
          title="Show Full Route"
        >
          <RouteIcon size={16} />
          <span>Full Route</span>
        </button>
        <div className="map-zoom-group">
          <button
            type="button"
            className="map-ctrl-btn icon-only"
            onClick={() => mapRef.current?.zoomIn()}
            aria-label="Zoom in"
          >
            <Plus size={16} />
          </button>
          <button
            type="button"
            className="map-ctrl-btn icon-only"
            onClick={() => mapRef.current?.zoomOut()}
            aria-label="Zoom out"
          >
            <Minus size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ParcelTrackingMap;
