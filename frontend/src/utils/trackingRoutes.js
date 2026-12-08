// City & Hub coordinate catalog + deterministic route geometry helpers
// Keeps map simulation strictly separated from UI presentation and ready for real GPS feeds.

const CITY_COORDINATES = {
  anand: { lat: 22.5645, lng: 72.9289, label: 'Anand Central Hub' },
  ahmedabad: { lat: 23.0225, lng: 72.5714, label: 'Ahmedabad Airport Hub' },
  vadodara: { lat: 22.3072, lng: 73.1812, label: 'Vadodara South Hub' },
  surat: { lat: 21.1702, lng: 72.8311, label: 'Surat Ring Road Hub' },
  mumbai: { lat: 19.076, lng: 72.8777, label: 'Mumbai Metro Hub' },
  pune: { lat: 18.5204, lng: 73.8567, label: 'Pune Logistics Park' },
  rajkot: { lat: 22.3039, lng: 70.8022, label: 'Rajkot Saurashtra Hub' },
  gandhinagar: { lat: 23.2156, lng: 72.6369, label: 'Gandhinagar Sector Hub' },
  bharuch: { lat: 21.7051, lng: 72.9959, label: 'Bharuch NH-48 Junction' },
  navsari: { lat: 20.9467, lng: 72.952, label: 'Navsari Bypass' },
  vapi: { lat: 20.3893, lng: 72.9106, label: 'Vapi Industrial Corridor' },
  nadiad: { lat: 22.6916, lng: 72.8634, label: 'Nadiad Express Plaza' },
  nashik: { lat: 19.9975, lng: 73.7898, label: 'Nashik Highway Hub' },
  jaipur: { lat: 26.9124, lng: 75.7873, label: 'Jaipur North Hub' },
  delhi: { lat: 28.6139, lng: 77.209, label: 'Delhi NCR Hub' },
  bengaluru: { lat: 12.9716, lng: 77.5946, label: 'Bengaluru Tech Hub' },
};

const HIGHWAY_CORRIDORS = [
  { name: 'Nadiad Expressway Toll', lat: 22.6916, lng: 72.8634 },
  { name: 'Vasad River Bridge', lat: 22.463, lng: 73.065 },
  { name: 'Vadodara Bypass NH-48', lat: 22.3072, lng: 73.1812 },
  { name: 'Karjan Highway Corridor', lat: 22.054, lng: 73.122 },
  { name: 'Bharuch Narmada Bridge', lat: 21.7051, lng: 72.9959 },
  { name: 'Ankleshwar GIDC Corridor', lat: 21.6264, lng: 73.0152 },
  { name: 'Kim Express Junction', lat: 21.402, lng: 72.927 },
  { name: 'Surat Ring Road', lat: 21.1702, lng: 72.8311 },
  { name: 'Navsari Highway Sector', lat: 20.9467, lng: 72.952 },
  { name: 'Valsad NH-48 Checkpost', lat: 20.5992, lng: 72.9342 },
  { name: 'Vapi Logistics Gate', lat: 20.3893, lng: 72.9106 },
  { name: 'Manor Highway Plaza', lat: 19.754, lng: 72.916 },
  { name: 'Thane Ghodbunder Corridor', lat: 19.2183, lng: 72.9781 },
];

export const getCityCoordinates = (cityName = '') => {
  const key = String(cityName).trim().toLowerCase();
  if (CITY_COORDINATES[key]) {
    return CITY_COORDINATES[key];
  }
  // Deterministic offset near western India for unknown custom city names
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) % 1000;
  }
  const latOffset = ((hash % 40) - 20) * 0.045;
  const lngOffset = (((hash >> 3) % 40) - 20) * 0.045;
  return {
    lat: 22.3 + latOffset,
    lng: 72.9 + lngOffset,
    label: cityName || 'Destination City',
  };
};

export const haversineKm = (a, b) => {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.sqrt(h));
};

export const computeBearingDeg = (from, to) => {
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const dLng = toRad(to.lng - from.lng);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
};

export const buildFallbackRoute = (originCity, destinationCity) => {
  const start = getCityCoordinates(originCity);
  const end = getCityCoordinates(destinationCity);

  // Pick corridor waypoints whose latitude lies roughly between start and end
  const minLat = Math.min(start.lat, end.lat) - 0.12;
  const maxLat = Math.max(start.lat, end.lat) + 0.12;
  const minLng = Math.min(start.lng, end.lng) - 0.5;
  const maxLng = Math.max(start.lng, end.lng) + 0.5;

  const intermediate = HIGHWAY_CORRIDORS.filter(
    (pt) =>
      pt.lat >= minLat &&
      pt.lat <= maxLat &&
      pt.lng >= minLng &&
      pt.lng <= maxLng &&
      haversineKm(pt, start) > 12 &&
      haversineKm(pt, end) > 12
  );

  // Sort intermediate points by distance from start so route never zig-zags
  intermediate.sort((a, b) => haversineKm(start, a) - haversineKm(start, b));

  if (intermediate.length === 0) {
    // Generate smooth 6-point curved highway approximation
    const points = [{ ...start, name: `${originCity} Hub` }];
    const steps = 5;
    for (let i = 1; i < steps; i += 1) {
      const t = i / steps;
      const curve = Math.sin(t * Math.PI) * 0.08;
      points.push({
        lat: start.lat + (end.lat - start.lat) * t + curve,
        lng: start.lng + (end.lng - start.lng) * t - curve * 0.6,
        name: `Highway Sector ${i}`,
      });
    }
    points.push({ ...end, name: `${destinationCity} Delivery Zone` });
    return points;
  }

  return [
    { ...start, name: `${originCity} Hub` },
    ...intermediate,
    { ...end, name: `${destinationCity} Delivery Zone` },
  ];
};

export const fetchRoadRoute = async (originCity, destinationCity) => {
  const fallback = buildFallbackRoute(originCity, destinationCity);
  const start = fallback[0];
  const end = fallback[fallback.length - 1];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${start.lng},${start.lat};${end.lng},${end.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return { points: fallback, source: 'corridor-fallback' };

    const data = await res.json();
    const coords = data?.routes?.[0]?.geometry?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) {
      return { points: fallback, source: 'corridor-fallback' };
    }

    // Downsample evenly to ~80 points for buttery smooth frame updates
    const step = Math.max(1, Math.floor(coords.length / 80));
    const sampled = coords
      .filter((_, idx) => idx % step === 0 || idx === coords.length - 1)
      .map(([lng, lat]) => ({ lat, lng }));

    return { points: sampled, source: 'osrm-road' };
  } catch {
    clearTimeout(timeout);
    return { points: fallback, source: 'corridor-fallback' };
  }
};

export const interpolateAlongRoute = (points, progress01) => {
  if (!points || points.length === 0) {
    return { lat: 22.5645, lng: 72.9289, bearing: 90, remainingKm: 0, totalKm: 0, passedIndex: 0 };
  }
  if (points.length === 1) {
    return { ...points[0], bearing: 90, remainingKm: 0, totalKm: 0, passedIndex: 0 };
  }

  const clamped = Math.max(0, Math.min(1, progress01));
  const segLengths = [];
  let totalKm = 0;

  for (let i = 0; i < points.length - 1; i += 1) {
    const d = haversineKm(points[i], points[i + 1]);
    segLengths.push(d);
    totalKm += d;
  }

  if (totalKm === 0) {
    return { ...points[0], bearing: 90, remainingKm: 0, totalKm: 0, passedIndex: 0 };
  }

  const targetDist = totalKm * clamped;
  let accum = 0;

  for (let i = 0; i < segLengths.length; i += 1) {
    const segLen = segLengths[i];
    if (accum + segLen >= targetDist || i === segLengths.length - 1) {
      const localT = segLen > 0 ? Math.min(1, Math.max(0, (targetDist - accum) / segLen)) : 0;
      const p1 = points[i];
      const p2 = points[i + 1];
      return {
        lat: p1.lat + (p2.lat - p1.lat) * localT,
        lng: p1.lng + (p2.lng - p1.lng) * localT,
        bearing: computeBearingDeg(p1, p2),
        remainingKm: Math.max(0, totalKm - targetDist),
        totalKm,
        passedIndex: i,
      };
    }
    accum += segLen;
  }

  const last = points[points.length - 1];
  return {
    lat: last.lat,
    lng: last.lng,
    bearing: computeBearingDeg(points[points.length - 2], last),
    remainingKm: 0,
    totalKm,
    passedIndex: points.length - 1,
  };
};

export const getNearestLocationLabel = (coord, originCity, destinationCity, progress01) => {
  if (progress01 <= 0.04) return `${originCity} Origin Hub`;
  if (progress01 >= 0.96) return `${destinationCity} Delivery Hub`;

  let closest = null;
  let minKm = Infinity;
  for (const cp of HIGHWAY_CORRIDORS) {
    const d = haversineKm(coord, cp);
    if (d < minKm) {
      minKm = d;
      closest = cp;
    }
  }
  if (closest && minKm < 28) {
    return closest.name;
  }
  return `En route to ${destinationCity}`;
};

export const getInitialProgressForStatus = (status) => {
  switch (status) {
    case 'booked':
      return 0.06;
    case 'in-transit':
      return 0.35;
    case 'out-for-delivery':
      return 0.8;
    case 'delivered':
      return 1;
    case 'cancelled':
      return 0;
    default:
      return 0.1;
  }
};

export const getTargetCapForStatus = (status) => {
  switch (status) {
    case 'booked':
      return 0.25;
    case 'in-transit':
      return 0.78;
    case 'out-for-delivery':
      return 0.96;
    case 'delivered':
      return 1;
    case 'cancelled':
      return 0;
    default:
      return 0.95;
  }
};
