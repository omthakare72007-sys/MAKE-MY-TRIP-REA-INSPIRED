import { haversineKm } from './geo';

export const REST_KIND_META = {
  dharmashala: {
    label: 'Dharmashala',
    shortLabel: 'D',
    color: '#059669',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  rest_shelter: {
    label: 'Rest Shelter',
    shortLabel: 'R',
    color: '#10b981',
    badgeClass: 'bg-teal-100 text-teal-800 border-teal-200',
  },
  ferry_jetty: {
    label: 'Ferry Jetty',
    shortLabel: 'F',
    color: '#0891b2',
    badgeClass: 'bg-cyan-100 text-cyan-800 border-cyan-200',
  },
  lift_access: {
    label: 'Lift / Step-Free',
    shortLabel: 'L',
    color: '#4f46e5',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  },
};

/**
 * Picks the single best Dharmashala / rest shelter / ferry jetty / lift hub
 * near the corridor between `from` and `to` without forcing a large detour.
 */
export function findBestComfortStopForLeg(
  from,
  to,
  restSpots,
  {
    transportMode = 'walk',
    preferDharmashala = true,
    excludeIds = new Set(),
    maxDetourKm = 1.6,
  } = {}
) {
  if (!from || !to || !Array.isArray(restSpots) || restSpots.length === 0) return null;

  const directKm = haversineKm(from, to);
  let best = null;
  let bestScore = Infinity;

  for (const spot of restSpots) {
    if (excludeIds.has(spot.id)) continue;

    // Avoid picking a rest spot sitting right on top of the start/end pin (< 120 m)
    const dFrom = haversineKm(from, spot);
    const dTo = haversineKm(to, spot);
    if (dFrom < 0.12 || dTo < 0.12) continue;

    const detourKm = Math.max(0, dFrom + dTo - directKm);
    if (detourKm > maxDetourKm) continue;

    // Preference bonuses (lower score = better match)
    let bonus = 0;
    if (preferDharmashala && spot.kind === 'dharmashala') bonus -= 0.75;
    if (preferDharmashala && spot.kind === 'rest_shelter') bonus -= 0.4;
    if (transportMode === 'ferry' && spot.kind === 'ferry_jetty') bonus -= 1.2;
    if (transportMode === 'lift' && (spot.kind === 'lift_access' || spot.hasLiftOrRamp)) {
      bonus -= spot.kind === 'lift_access' ? 1.15 : 0.45;
    }
    if (transportMode === 'walk' && spot.hasWater && spot.hasSeating) bonus -= 0.25;

    const score = detourKm + bonus;
    if (score < bestScore) {
      bestScore = score;
      best = { ...spot, detourKm };
    }
  }

  return best;
}

/**
 * Given ordered primary stops (including hotel anchor start/end), inserts
 * helpful Dharmashalas / rest shelters / ferry jetties / lift-access points
 * along qualifying legs so the curved route physically passes through them.
 *
 * Returns a new stop list (excluding anchor hotel) where injected comfort stops
 * have `isComfortStop: true` and `kind`.
 */
export function insertComfortStopsOnRoute(
  anchor,
  orderedStops,
  restSpots,
  {
    transportMode = 'walk',
    preferDharmashala = false,
    returnToStart = true,
  } = {}
) {
  if (!preferDharmashala || !anchor || !orderedStops.length || !restSpots?.length) {
    return orderedStops;
  }

  const minLegKmForStop =
    transportMode === 'walk' ? 0.55 : transportMode === 'lift' ? 0.55 : transportMode === 'ferry' ? 0.45 : 1.0;
  const maxDetourKm = transportMode === 'ferry' ? 2.4 : transportMode === 'lift' ? 1.5 : 1.4;

  const nodes = [anchor, ...orderedStops];
  if (returnToStart) nodes.push(anchor);

  const usedIds = new Set();
  const result = [];

  for (let i = 0; i < nodes.length - 1; i++) {
    const from = nodes[i];
    const to = nodes[i + 1];
    const legKm = haversineKm(from, to);

    if (legKm >= minLegKmForStop) {
      const candidate = findBestComfortStopForLeg(from, to, restSpots, {
        transportMode,
        preferDharmashala,
        excludeIds: usedIds,
        maxDetourKm,
      });

      if (candidate) {
        usedIds.add(candidate.id);
        result.push({
          uid: `comfort-${candidate.id}-${i}`,
          refId: candidate.id,
          type: 'comfort',
          isComfortStop: true,
          kind: candidate.kind,
          name: candidate.name,
          neighborhood: candidate.neighborhood,
          lat: candidate.lat,
          lng: candidate.lng,
          costLabel: candidate.costLabel,
          hours: candidate.hours,
          hasLiftOrRamp: candidate.hasLiftOrRamp,
          hasSeating: candidate.hasSeating,
          hasWater: candidate.hasWater,
          hasRestrooms: candidate.hasRestrooms,
          hasMeals: candidate.hasMeals,
          note: candidate.note,
          entryFee: 0,
          avgCostForTwo: 0,
          dayNumber: orderedStops[Math.min(i, orderedStops.length - 1)]?.dayNumber ?? 1,
        });
      }
    }

    if (i < orderedStops.length) {
      result.push(orderedStops[i]);
    }
  }

  return result;
}
