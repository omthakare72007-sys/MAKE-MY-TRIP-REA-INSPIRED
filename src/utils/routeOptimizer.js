import { haversineKm } from './geo';

function pathDistanceKm(anchor, orderedStops, returnToStart = true) {
  if (!anchor || orderedStops.length === 0) return 0;
  let total = haversineKm(anchor, orderedStops[0]);
  for (let i = 0; i < orderedStops.length - 1; i++) {
    total += haversineKm(orderedStops[i], orderedStops[i + 1]);
  }
  if (returnToStart) {
    total += haversineKm(orderedStops[orderedStops.length - 1], anchor);
  }
  return total;
}

/**
 * Nearest-neighbor greedy initial tour starting from `anchor`.
 */
function nearestNeighborTour(anchor, stops) {
  const remaining = [...stops];
  const tour = [];
  let current = anchor;

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const d = haversineKm(current, remaining[i]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const [next] = remaining.splice(bestIdx, 1);
    tour.push(next);
    current = next;
  }

  return tour;
}

/**
 * 2-opt local search improvement to remove crossing edges and shorten total loop.
 */
function twoOptImprove(anchor, initialTour, returnToStart = true) {
  if (initialTour.length < 3) return initialTour;
  let best = [...initialTour];
  let bestDist = pathDistanceKm(anchor, best, returnToStart);
  let improved = true;
  let guard = 0;

  while (improved && guard < 40) {
    improved = false;
    guard += 1;
    for (let i = 0; i < best.length - 1; i++) {
      for (let j = i + 1; j < best.length; j++) {
        const candidate = [
          ...best.slice(0, i),
          ...best.slice(i, j + 1).reverse(),
          ...best.slice(j + 1),
        ];
        const candDist = pathDistanceKm(anchor, candidate, returnToStart);
        if (candDist + 0.001 < bestDist) {
          best = candidate;
          bestDist = candDist;
          improved = true;
        }
      }
    }
  }

  return best;
}

/**
 * Builds route metrics, legs, and savings comparison between original order and
 * Nearest-Neighbor + 2-opt optimized order.
 */
export function buildOptimizedRoute(anchor, stops, transportRate, options = {}) {
  const { optimize = true, returnToStart = true } = options;
  const validStops = (stops || []).filter(
    (s) => s && Number.isFinite(s.lat) && Number.isFinite(s.lng)
  );

  if (!anchor || validStops.length === 0) {
    return {
      orderedStops: [],
      legs: [],
      totalRoadKm: 0,
      originalRoadKm: 0,
      savedKm: 0,
      savedPct: 0,
      totalTravelMins: 0,
      estimatedFare: 0,
      isOptimized: optimize,
    };
  }

  const roadFactor = transportRate?.roadFactor ?? 1.25;
  const speedKmh = transportRate?.speedKmh ?? 24;
  const perKm = transportRate?.perKm ?? 15;

  const originalRoadKm = pathDistanceKm(anchor, validStops, returnToStart) * roadFactor;
  const nnTour = nearestNeighborTour(anchor, validStops);
  const optimizedTour = twoOptImprove(anchor, nnTour, returnToStart);
  const optimizedRoadKm = pathDistanceKm(anchor, optimizedTour, returnToStart) * roadFactor;

  const orderedStops = optimize ? optimizedTour : validStops;
  const nodes = [
    { ...anchor, isAnchor: true, stopType: 'hotel' },
    ...orderedStops,
  ];
  if (returnToStart) {
    nodes.push({ ...anchor, isAnchor: true, isReturn: true, stopType: 'hotel' });
  }

  const legs = [];
  let totalRoadKm = 0;
  let totalTravelMins = 0;

  for (let i = 0; i < nodes.length - 1; i++) {
    const from = nodes[i];
    const to = nodes[i + 1];
    const straightKm = haversineKm(from, to);
    const roadKm = straightKm * roadFactor;
    const travelMins = (roadKm / speedKmh) * 60 + (roadKm > 0.2 ? 3 : 0);
    const legFare = Math.round(roadKm * perKm);

    totalRoadKm += roadKm;
    totalTravelMins += travelMins;

    legs.push({
      index: i + 1,
      from,
      to,
      roadKm,
      travelMins,
      legFare,
    });
  }

  const savedKm = Math.max(0, originalRoadKm - optimizedRoadKm);
  const savedPct = originalRoadKm > 0.1 ? Math.round((savedKm / originalRoadKm) * 100) : 0;

  return {
    orderedStops,
    legs,
    totalRoadKm,
    originalRoadKm,
    savedKm,
    savedPct,
    totalTravelMins,
    estimatedFare: Math.round(totalRoadKm * perKm),
    isOptimized: optimize,
  };
}
