import { buildOptimizedRoute } from './routeOptimizer';

/**
 * Computes real-time INR trip cost breakdown across:
 * 1. Stay (hotel × rooms × nights)
 * 2. Food (base daily meals + curated restaurant stops)
 * 3. Local Transport (optimized daily route km × rate + base + round-trip hub transfer)
 * 4. Tickets & Activities (entry fees × guests)
 * 5. Buffer (10% of subtotal)
 */
export function calculateBudget({
  city,
  hotel,
  days,
  nights: nightsOverride,
  guests = 2,
  rooms,
  mealTier = 'standard',
  transportMode = 'cab',
  optimizeRoute = true,
  targetBudget = 18000,
  includeTransfers = true,
  hotelsCatalog = [],
}) {
  const dayCount = Math.max(1, days.length || 1);
  const nights =
    Number.isFinite(nightsOverride) && nightsOverride >= 0
      ? Math.floor(nightsOverride)
      : Math.max(0, dayCount - 1);
  const safeGuests = Math.max(1, guests);
  const roomCount = Math.max(1, rooms ?? Math.ceil(safeGuests / 2));

  // 1. Stay (0 nights = day trip with no hotel stay cost)
  const stayCost = hotel && nights > 0 ? hotel.pricePerNight * roomCount * nights : 0;

  // 2. Food
  const dailyBasePerPerson = city?.dailyFoodBasePerPerson?.[mealTier] ?? 900;
  const foodStops = days.flatMap((d) => d.stops.filter((s) => s.type === 'food'));
  const specialtyMealCost = foodStops.reduce(
    (sum, s) => sum + ((s.avgCostForTwo || 600) / 2) * safeGuests,
    0
  );
  // Avoid double-counting meals replaced by selected restaurant stops (credit ~35% of base meal)
  const replacedMealCredit = Math.min(
    dailyBasePerPerson * safeGuests * dayCount * 0.65,
    foodStops.length * (dailyBasePerPerson * 0.35) * safeGuests
  );
  const baseFoodCost = dailyBasePerPerson * safeGuests * dayCount;
  const foodCost = Math.max(0, Math.round(baseFoodCost - replacedMealCredit + specialtyMealCost));

  // 3. Local Transport (sum optimized round-trip routes across all itinerary days)
  const rate = city?.transportRates?.[transportMode] || city?.transportRates?.cab;
  let totalRouteKm = 0;
  let totalTravelMins = 0;
  let totalRouteSavedKm = 0;

  for (const day of days) {
    if (!hotel || !day.stops.length) continue;
    const r = buildOptimizedRoute(hotel, day.stops, rate, {
      optimize: optimizeRoute,
      returnToStart: true,
    });
    totalRouteKm += r.totalRoadKm;
    totalTravelMins += r.totalTravelMins;
    totalRouteSavedKm += r.savedKm;
  }

  const transferCost = includeTransfers ? (city?.transferCostPerTrip ?? 400) * 2 : 0;
  const localRideCost =
    days.length * (rate?.basePerDay ?? 0) + totalRouteKm * (rate?.perKm ?? 0);
  const transportCost = Math.round(localRideCost + transferCost);

  // 4. Tickets & Activities
  const attractionStops = days.flatMap((d) => d.stops.filter((s) => s.type !== 'food'));
  const activitiesCost = Math.round(
    attractionStops.reduce((sum, s) => sum + (s.entryFee || 0) * safeGuests, 0)
  );

  // 5. Subtotal & 10% Buffer
  const subtotal = stayCost + foodCost + transportCost + activitiesCost;
  const bufferCost = Math.round(subtotal * 0.1);
  const totalCost = subtotal + bufferCost;

  const delta = targetBudget - totalCost;
  const isOverBudget = delta < 0;
  const overAmount = Math.max(0, -delta);
  const utilizationPct = targetBudget > 0 ? Math.round((totalCost / targetBudget) * 100) : 0;

  const categories = [
    {
      key: 'stay',
      label: 'Stay & Hotel',
      amount: stayCost,
      sharePct: totalCost > 0 ? Math.round((stayCost / totalCost) * 100) : 0,
      color: 'bg-sky-500',
      textColor: 'text-sky-700',
      detail:
        nights === 0
          ? 'Day trip · 0 nights (no hotel stay cost)'
          : hotel
          ? `${roomCount} room${roomCount > 1 ? 's' : ''} × ${nights} night${nights > 1 ? 's' : ''} at ${hotel.name}`
          : 'No hotel selected',
    },
    {
      key: 'food',
      label: 'Food & Dining',
      amount: foodCost,
      sharePct: totalCost > 0 ? Math.round((foodCost / totalCost) * 100) : 0,
      color: 'bg-orange-500',
      textColor: 'text-orange-700',
      detail: `${mealTier} plan × ${safeGuests} guest${safeGuests > 1 ? 's' : ''} + ${foodStops.length} planned dining stop${foodStops.length !== 1 ? 's' : ''}`,
    },
    {
      key: 'transport',
      label: 'Local Transport',
      amount: transportCost,
      sharePct: totalCost > 0 ? Math.round((transportCost / totalCost) * 100) : 0,
      color: 'bg-teal-500',
      textColor: 'text-teal-700',
      detail: `${rate?.label || 'Cab'} (${totalRouteKm.toFixed(1)} km route${includeTransfers ? ' + transfers' : ''})`,
    },
    {
      key: 'activities',
      label: 'Tickets & Activities',
      amount: activitiesCost,
      sharePct: totalCost > 0 ? Math.round((activitiesCost / totalCost) * 100) : 0,
      color: 'bg-violet-500',
      textColor: 'text-violet-700',
      detail: `${attractionStops.length} attraction${attractionStops.length !== 1 ? 's' : ''} × ${safeGuests} guest${safeGuests > 1 ? 's' : ''}`,
    },
    {
      key: 'buffer',
      label: '10% Safety Buffer',
      amount: bufferCost,
      sharePct: totalCost > 0 ? Math.round((bufferCost / totalCost) * 100) : 0,
      color: 'bg-slate-400',
      textColor: 'text-slate-600',
      detail: 'Contingency for surge fares, tips & extras',
    },
  ];

  // Actionable smart tips when over budget
  const tips = [];
  if (isOverBudget && hotel && hotelsCatalog.length > 0) {
    const cheaperTop = [...hotelsCatalog]
      .filter((h) => h.pricePerNight < hotel.pricePerNight && h.rating >= 4.4)
      .sort((a, b) => a.pricePerNight - b.pricePerNight)[0];
    if (cheaperTop) {
      const save = (hotel.pricePerNight - cheaperTop.pricePerNight) * roomCount * nights;
      tips.push(
        `Switch to ${cheaperTop.name} (${cheaperTop.rating}★) to save ~₹${save.toLocaleString('en-IN')} on stay.`
      );
    }
  }
  if (isOverBudget && transportMode === 'cab') {
    tips.push('Switching local transport from Cab to Auto-rickshaw or Rental Two-wheeler cuts commute spend significantly.');
  }
  if (isOverBudget && mealTier !== 'budget') {
    tips.push('Lower daily meal tier to "Budget" to keep local tiffins & thalis while trimming food costs.');
  }
  if (isOverBudget && !optimizeRoute) {
    tips.push('Enable Route Optimization (NN + 2-opt) to cut wasted kilometers and cab fares.');
  }

  return {
    dayCount,
    nights,
    roomCount,
    stayCost,
    foodCost,
    transportCost,
    activitiesCost,
    subtotal,
    bufferCost,
    totalCost,
    perPerson: Math.round(totalCost / safeGuests),
    perDay: Math.round(totalCost / dayCount),
    totalRouteKm,
    totalTravelMins,
    totalRouteSavedKm,
    delta,
    isOverBudget,
    overAmount,
    utilizationPct,
    categories,
    tips,
  };
}
