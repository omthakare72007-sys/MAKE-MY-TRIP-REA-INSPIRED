/**
 * Road-snapped routing utilities (OSRM public API + smooth curved Bezier fallback).
 *
 * Uses https://router.project-osrm.org (no API key required) to fetch real street
 * geometry, distances, and step-by-step per-leg coordinates. If offline, rate-limited,
 * or timed out, seamlessly falls back to smooth quadratic Bezier curves so paths
 * always look fluid rather than rigid straight segments.
 */

const routeCache = new Map();

function haversineSimpleKm(a, b) {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  const h = s1 * s1 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * s2 * s2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Generates a smooth quadratic Bezier curve between two lat/lng points.
 * Used as an immediate loading preview and offline fallback.
 */
export function buildCurvedLegCoords(from, to, legIndex = 0, steps = 26) {
  if (!from || !to) return [];
  const dLat = to.lat - from.lat;
  const dLng = to.lng - from.lng;
  const dist = Math.hypot(dLat, dLng);

  if (dist < 0.0004) {
    return [
      [from.lat, from.lng],
      [to.lat, to.lng],
    ];
  }

  // Alternate gentle arch direction so overlapping legs separate nicely
  const sign = legIndex % 2 === 0 ? 1 : -1;
  const curveStrength = Math.min(0.24, Math.max(0.14, 0.19 - dist * 0.15));
  const midLat = (from.lat + to.lat) / 2;
  const midLng = (from.lng + to.lng) / 2;
  const perpLat = (-dLng / dist) * (dist * curveStrength) * sign;
  const perpLng = (dLat / dist) * (dist * curveStrength) * sign;

  const ctrlLat = midLat + perpLat;
  const ctrlLng = midLng + perpLng;

  const points = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const lat = inv * inv * from.lat + 2 * inv * t * ctrlLat + t * t * to.lat;
    const lng = inv * inv * from.lng + 2 * inv * t * ctrlLng + t * t * to.lng;
    points.push([lat, lng]);
  }
  return points;
}

function stitchStepCoords(steps, from, to, legIndex) {
  const coords = [];
  for (const step of steps || []) {
    const raw = step?.geometry?.coordinates;
    if (!Array.isArray(raw)) continue;
    for (const pair of raw) {
      const lat = pair[1];
      const lng = pair[0];
      const prev = coords[coords.length - 1];
      if (!prev || prev[0] !== lat || prev[1] !== lng) {
        coords.push([lat, lng]);
      }
    }
  }
  if (coords.length >= 2) return coords;
  return buildCurvedLegCoords(from, to, legIndex);
}

/**
 * Fetches real street-level geometry for ordered waypoints via OSRM.
 * Returns { source: 'osrm', legs: [{ coords, roadKm, durationMins }] } or throws on failure.
 */
export async function fetchOsrmRoute(waypoints, transportMode = 'cab', externalSignal) {
  if (!Array.isArray(waypoints) || waypoints.length < 2) {
    return { source: 'empty', legs: [] };
  }

  const profile =
    transportMode === 'walk' || transportMode === 'lift' || transportMode === 'ferry'
      ? 'foot'
      : 'driving';
  const coordStr = waypoints
    .map((p) => `${Number(p.lng).toFixed(5)},${Number(p.lat).toFixed(5)}`)
    .join(';');
  const cacheKey = `${profile}|${coordStr}`;

  if (routeCache.has(cacheKey)) {
    return routeCache.get(cacheKey);
  }

  // Timeout cleanly after 6.5s so slow networks fall back swiftly to smooth curves
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6500);
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutId);
      throw new DOMException('Aborted', 'AbortError');
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const url = `https://router.project-osrm.org/route/v1/${profile}/${coordStr}?overview=full&geometries=geojson&steps=true`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`OSRM HTTP ${res.status}`);
    }
    const data = await res.json();
    if (data?.code !== 'Ok' || !Array.isArray(data.routes) || !data.routes[0]) {
      throw new Error(`OSRM invalid response: ${data?.code || 'unknown'}`);
    }

    const osrmRoute = data.routes[0];
    const osrmLegs = osrmRoute.legs || [];

    const legs = [];
    for (let i = 0; i < waypoints.length - 1; i++) {
      const from = waypoints[i];
      const to = waypoints[i + 1];
      const rawLeg = osrmLegs[i];
      const coords = stitchStepCoords(rawLeg?.steps, from, to, i);
      const roadKm =
        Number.isFinite(rawLeg?.distance) && rawLeg.distance > 0
          ? rawLeg.distance / 1000
          : haversineSimpleKm(from, to) * 1.25;
      const durationMins =
        Number.isFinite(rawLeg?.duration) && rawLeg.duration > 0
          ? rawLeg.duration / 60
          : null;

      legs.push({ coords, roadKm, durationMins });
    }

    const result = { source: 'osrm', profile, legs };
    routeCache.set(cacheKey, result);
    return result;
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

/**
 * Finds the point at fraction `ratio` (0–1) along a polyline and computes screen-space
 * compass rotation degrees (0° = North/Up, 90° = East/Right) for directional chevrons.
 */
export function getPointAndBearingAt(coords, ratio = 0.5) {
  if (!Array.isArray(coords) || coords.length < 2) return null;

  const segLengths = [];
  let total = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    const a = coords[i];
    const b = coords[i + 1];
    // Account for cos(lat) so East-West angle matches Web Mercator map visually
    const latMidRad = (((a[0] + b[0]) / 2) * Math.PI) / 180;
    const dx = (b[1] - a[1]) * Math.cos(latMidRad);
    const dy = b[0] - a[0];
    const len = Math.hypot(dx, dy);
    segLengths.push(len);
    total += len;
  }

  if (total === 0) return null;
  const target = total * ratio;
  let acc = 0;

  for (let i = 0; i < segLengths.length; i++) {
    const len = segLengths[i];
    if (acc + len >= target || i === segLengths.length - 1) {
      const a = coords[i];
      const b = coords[i + 1];
      const t = len > 0 ? Math.max(0, Math.min(1, (target - acc) / len)) : 0;
      const lat = a[0] + (b[0] - a[0]) * t;
      const lng = a[1] + (b[1] - a[1]) * t;
      const latMidRad = (lat * Math.PI) / 180;
      const dx = (b[1] - a[1]) * Math.cos(latMidRad);
      const dy = b[0] - a[0];
      // atan2(dx, dy) yields angle clockwise from North (0 = up, 90 = right)
      const angleDeg = (Math.atan2(dx, dy) * 180) / Math.PI;
      return { point: [lat, lng], angleDeg };
    }
    acc += len;
  }

  return null;
}
