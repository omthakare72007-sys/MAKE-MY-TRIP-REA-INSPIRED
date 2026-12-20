import { haversineKm } from './geo';

const TIME_SLOT_ORDER = {
  morning: 0,
  breakfast: 0,
  afternoon: 1,
  lunch: 1,
  snacks: 2,
  evening: 2,
  dinner: 3,
  night: 3,
  nightlife: 3,
};

function scoreAttraction(item, selectedInterests) {
  const interestSet = new Set(selectedInterests || []);
  const overlap = (item.interests || []).filter((tag) => interestSet.has(tag)).length;
  const budgetBonus = interestSet.has('budget') && (item.entryFee || 0) <= 30 ? 1.8 : 0;
  return overlap * 2.5 + budgetBonus + (item.rating || 4.0) * 1.1;
}

function scoreRestaurant(rest, selectedInterests) {
  const interestSet = new Set(selectedInterests || []);
  let bonus = 0;
  if (interestSet.has('budget') && rest.avgCostForTwo <= 600) bonus += 2.2;
  if (interestSet.has('food')) bonus += 1.5;
  if (interestSet.has('nightlife') && rest.bestFor === 'nightlife') bonus += 2.5;
  return (rest.rating || 4.0) * 1.3 + bonus;
}

/**
 * Generates an interactive day-by-day itinerary (1–5 days) combining
 * top interest-matched attractions and a standout nearby dining spot each day.
 * Stops are grouped near each day's seed attraction to minimize zig-zagging.
 */
export function generateItinerary({
  attractions,
  restaurants,
  durationDays = 3,
  interests = ['heritage', 'food'],
  hotel,
}) {
  const daysCount = Math.max(1, Math.min(5, durationDays));
  const rankedAttractions = [...(attractions || [])].sort(
    (a, b) => scoreAttraction(b, interests) - scoreAttraction(a, interests)
  );
  const rankedRestaurants = [...(restaurants || [])].sort(
    (a, b) => scoreRestaurant(b, interests) - scoreRestaurant(a, interests)
  );

  // Target 2–3 attractions + 1 curated restaurant per day depending on catalog size
  const attractionsPerDay = daysCount <= 2 ? 3 : daysCount <= 4 ? 2 : 2;
  const usedAttrIds = new Set();
  const usedRestIds = new Set();
  const days = [];

  for (let d = 0; d < daysCount; d++) {
    const dayStops = [];
    const remainingAttr = rankedAttractions.filter((a) => !usedAttrIds.has(a.id));

    // Seed each day with the next highest-scoring unused attraction
    if (remainingAttr.length > 0) {
      const seed = remainingAttr[0];
      usedAttrIds.add(seed.id);
      dayStops.push(toItineraryStop(seed, 'attraction'));

      // Pull remaining stops for this day near the seed attraction
      const pool = remainingAttr
        .slice(1)
        .sort((a, b) => {
          const distDiff = haversineKm(seed, a) - haversineKm(seed, b);
          const scoreDiff = scoreAttraction(b, interests) - scoreAttraction(a, interests);
          return distDiff * 0.45 + scoreDiff * 0.65;
        });

      for (const candidate of pool) {
        if (dayStops.length >= attractionsPerDay) break;
        usedAttrIds.add(candidate.id);
        dayStops.push(toItineraryStop(candidate, 'attraction'));
      }
    }

    // Add 1 curated restaurant near this day's cluster (or hotel if empty)
    const pivot = dayStops[0] || hotel;
    const availRest = rankedRestaurants.filter((r) => !usedRestIds.has(r.id));
    if (availRest.length > 0 && pivot) {
      const chosenRest = [...availRest].sort((a, b) => {
        const distDiff = haversineKm(pivot, a) - haversineKm(pivot, b);
        const scoreDiff = scoreRestaurant(b, interests) - scoreRestaurant(a, interests);
        return distDiff * 0.55 + scoreDiff * 0.5;
      })[0];
      usedRestIds.add(chosenRest.id);
      dayStops.push(toItineraryStop(chosenRest, 'food'));
    }

    // If user picked `food` interest and it's a shorter trip, include a bonus breakfast/cafe stop
    if (interests.includes('food') && daysCount <= 3) {
      const bonusRest = rankedRestaurants.find(
        (r) => !usedRestIds.has(r.id) && (r.bestFor === 'breakfast' || r.bestFor === 'snacks')
      );
      if (bonusRest) {
        usedRestIds.add(bonusRest.id);
        dayStops.push(toItineraryStop(bonusRest, 'food'));
      }
    }

    // Sort naturally from morning to night
    dayStops.sort((a, b) => {
      const oa = TIME_SLOT_ORDER[a.slot] ?? 2;
      const ob = TIME_SLOT_ORDER[b.slot] ?? 2;
      return oa - ob;
    });

    const theme = inferDayTheme(dayStops, d + 1);
    days.push({
      dayNumber: d + 1,
      title: theme,
      stops: dayStops,
    });
  }

  return days;
}

export function toItineraryStop(item, type) {
  if (type === 'food') {
    return {
      uid: `food-${item.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      refId: item.id,
      type: 'food',
      name: item.name,
      neighborhood: item.neighborhood,
      lat: item.lat,
      lng: item.lng,
      slot: item.bestFor || 'dinner',
      durationMins: 75,
      entryFee: 0,
      avgCostForTwo: item.avgCostForTwo || 600,
      rating: item.rating,
      cuisine: item.cuisine,
      dietary: item.dietary,
      mustTry: item.mustTry,
      interests: ['food'],
    };
  }

  return {
    uid: `attr-${item.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    refId: item.id,
    type: item.type || 'attraction',
    name: item.name,
    neighborhood: item.neighborhood,
    lat: item.lat,
    lng: item.lng,
    slot: item.bestTime || 'morning',
    durationMins: item.durationMins || 90,
    entryFee: item.entryFee ?? 0,
    avgCostForTwo: 0,
    rating: item.rating,
    description: item.description,
    tip: item.tip,
    interests: item.interests || [],
  };
}

function inferDayTheme(stops, dayNumber) {
  const counts = {};
  for (const s of stops) {
    for (const tag of s.interests || []) {
      counts[tag] = (counts[tag] || 0) + 1;
    }
  }
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
  const labels = {
    heritage: 'Heritage & Landmarks',
    nature: 'Hills, Coast & Nature',
    food: 'Local Flavors & Cafes',
    nightlife: 'Evenings & Nightlife',
    budget: 'Classic Highlights',
  };
  return labels[top] || `Explore Day ${dayNumber}`;
}
