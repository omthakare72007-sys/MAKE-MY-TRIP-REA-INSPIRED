const EARTH_RADIUS_KM = 6371;

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function haversineKm(a, b) {
  if (!a || !b) return 0;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatINR(amount) {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatDistance(km) {
  if (!Number.isFinite(km) || km < 0) return '0 km';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

export function formatDuration(mins) {
  if (!Number.isFinite(mins) || mins <= 0) return '0 min';
  const rounded = Math.max(1, Math.round(mins));
  if (rounded < 60) return `${rounded} min`;
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
}

/**
 * Combined hotel ranking score (0–100):
 * - 40% Proximity score (exponential decay from chosen city hub)
 * - 40% Positive rating score (normalized across 3.5–5.0)
 * - 20% Review volume trust (log-scaled against max review count in city)
 */
export function rankHotels(hotels, anchorPoint) {
  const maxReviews = Math.max(1, ...hotels.map((h) => h.reviewCount || 1));
  const maxLog = Math.log10(maxReviews + 10);

  return hotels
    .map((hotel) => {
      const distanceKm = haversineKm(anchorPoint, hotel);
      const proximityScore = Math.max(0, Math.min(100, Math.exp(-distanceKm / 7.5) * 100));
      const ratingScore = Math.max(0, Math.min(100, ((hotel.rating - 3.5) / 1.5) * 100));
      const reviewScore = Math.max(
        0,
        Math.min(100, (Math.log10((hotel.reviewCount || 1) + 10) / maxLog) * 100)
      );
      const combinedScore = Math.round(
        proximityScore * 0.4 + ratingScore * 0.4 + reviewScore * 0.2
      );

      return {
        ...hotel,
        distanceKm,
        scoreBreakdown: {
          proximity: Math.round(proximityScore),
          rating: Math.round(ratingScore),
          reviews: Math.round(reviewScore),
        },
        combinedScore,
      };
    })
    .sort((a, b) => b.combinedScore - a.combinedScore);
}

/**
 * Attaches live straight-line distance from the currently selected hotel (or hub)
 * and computes a dining value/rating rank score.
 */
export function rankRestaurants(restaurants, anchorPoint) {
  const maxReviews = Math.max(1, ...restaurants.map((r) => r.reviewCount || 1));
  const maxLog = Math.log10(maxReviews + 10);

  return restaurants
    .map((r) => {
      const distanceKm = haversineKm(anchorPoint, r);
      const proxScore = Math.exp(-distanceKm / 6.5) * 100;
      const ratingScore = ((r.rating - 3.5) / 1.5) * 100;
      const reviewScore = (Math.log10((r.reviewCount || 1) + 10) / maxLog) * 100;
      const diningScore = Math.round(
        Math.max(0, Math.min(100, proxScore * 0.35 + ratingScore * 0.45 + reviewScore * 0.2))
      );

      return {
        ...r,
        distanceKm,
        diningScore,
      };
    })
    .sort((a, b) => b.diningScore - a.diningScore);
}
