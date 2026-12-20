import { AUTHENTIC_FOOD_BY_CITY } from './indiaLocations';
import { buildDynamicFuelStops } from './fuelStops';

/**
 * Generates a realistic, spatially coherent city dataset (hotels, restaurants,
 * attractions, dharmashalas/rest/ferry/lift hubs, and authentic food guide)
 * around any real Indian city coordinates — powering both our expanded curated
 * India cities AND any town searched via OpenStreetMap Nominatim!
 */
export function buildDynamicCityBundle(meta) {
  const id = meta.id;
  const name = meta.name;
  const state = meta.state || 'India';
  const lat = Number(meta.lat);
  const lng = Number(meta.lng);
  const hasFerry = Boolean(meta.hasFerry);

  const city = {
    id,
    name,
    state,
    tagline:
      meta.tagline ||
      `Explore ${name}'s temples, trails, local markets, stays & authentic ${state} specialties`,
    bestSeason: meta.bestSeason || 'Oct – Mar',
    defaultBudget: meta.defaultBudget || 18000,
    currency: 'INR',
    isDynamic: true,
    theme: {
      gradient: meta.gradient || 'from-indigo-600 via-blue-700 to-teal-700',
      accent: meta.accent || '#0284c7',
      chipBg: 'bg-sky-100 text-sky-800',
    },
    center: { lat, lng },
    hubs: [
      { id: `${id}-hub1`, name: meta.hubLabel || `${name} Central Hub`, lat, lng },
      { id: `${id}-hub2`, name: `${name} Old Town / Heritage Quarter`, lat: lat + 0.011, lng: lng - 0.009 },
      { id: `${id}-hub3`, name: `${name} Transit / Station Gate`, lat: lat - 0.014, lng: lng + 0.012 },
    ],
    transferCostPerTrip: 400,
    dailyFoodBasePerPerson: { budget: 480, standard: 920, premium: 1700 },
    transportRates: {
      cab: { label: 'Cab / Taxi', basePerDay: 200, perKm: 18, speedKmh: 25, roadFactor: 1.26 },
      auto: { label: 'Auto / E-Rickshaw', basePerDay: 85, perKm: 13, speedKmh: 19, roadFactor: 1.22 },
      scooter: { label: 'Two-wheeler', basePerDay: 400, perKm: 3.5, speedKmh: 27, roadFactor: 1.2 },
      walk: { label: 'Walk / Foot', basePerDay: 0, perKm: 0, speedKmh: 4.3, roadFactor: 1.15 },
      ferry: { label: hasFerry ? 'Ferry / Boat' : 'Local Boat', basePerDay: 45, perKm: 6, speedKmh: 13, roadFactor: 1.12 },
      lift: { label: 'Lift & Step-Free', basePerDay: 65, perKm: 6, speedKmh: 6.2, roadFactor: 1.16 },
    },
  };

  // Authentic food guide (uses specific city preset when available, else tasteful state-aware fallback)
  const foodGuide = AUTHENTIC_FOOD_BY_CITY[id] || {
    headline: `Authentic Flavors of ${name} (${state})`,
    takeawaySpecialty: `Local ${state} sweets, hand-ground spices & regional snacks`,
    dishes: [
      {
        name: `${name} Traditional Veg Thali`,
        specialty: `Classic homestyle ${state} platter with seasonal sabzi, dal, breads & sweet`,
        dietary: 'veg',
        bestTime: 'Afternoon',
        priceHint: '₹220 – ₹380',
        whereToTry: `${name} Heritage Bhojanam`,
        tags: ['temple', 'heritage', 'relax', 'food'],
      },
      {
        name: `${name} Morning Street Tiffin`,
        specialty: 'Warm local breakfast staple loved by early pilgrims, trekkers & commuters',
        dietary: 'veg',
        bestTime: 'Morning',
        priceHint: '₹60 – ₹120',
        whereToTry: `Old ${name} Chai & Tiffin`,
        tags: ['temple', 'trekking', 'food', 'relax'],
      },
      {
        name: `${state} Special Evening Chaat`,
        specialty: 'Tangy, crisp evening snacks served fresh near the main bazaar square',
        dietary: 'veg',
        bestTime: 'Evening',
        priceHint: '₹70 – ₹130',
        whereToTry: `${name} Bazaar Corner`,
        tags: ['food', 'heritage', 'beach'],
      },
      {
        name: `${name} Signature Sweet & Tea`,
        specialty: 'Regional milk/jaggery sweet paired with spiced kulhad chai or local filter coffee',
        dietary: 'veg',
        bestTime: 'Sweet / Takeaway',
        priceHint: '₹90 – ₹180',
        whereToTry: `${name} Royal Sweet House`,
        tags: ['temple', 'relax', 'food', 'heritage'],
      },
    ],
  };

  const d = (dLat, dLng) => ({ lat: +(lat + dLat).toFixed(5), lng: +(lng + dLng).toFixed(5) });

  const hotels = [
    {
      id: `${id}-h1`,
      name: `${name} Courtyard Boutique`,
      neighborhood: 'Central Quarter',
      ...d(0.004, -0.005),
      pricePerNight: 3200,
      rating: 4.7,
      reviewCount: 1640,
      starCategory: 4,
      roomType: 'Deluxe Heritage Room',
      breakfastIncluded: true,
      freeCancellation: true,
      amenities: ['Free Wi-Fi', 'Breakfast', 'Lift / Elevator', 'Parking'],
      positiveHighlights: [`Steps from ${name}'s main landmarks`, 'Warm local hosts', 'Clean quiet rooms'],
      gradient: 'from-sky-500 to-indigo-600',
    },
    {
      id: `${id}-h2`,
      name: `Grand ${name} Retreat`,
      neighborhood: 'Scenic Promenade',
      ...d(0.012, 0.011),
      pricePerNight: 5400,
      rating: 4.8,
      reviewCount: 2180,
      starCategory: 5,
      roomType: 'Premium View Suite',
      breakfastIncluded: true,
      freeCancellation: true,
      amenities: ['Pool', 'Spa', 'Breakfast', 'Gym', 'Elevator'],
      positiveHighlights: ['Outstanding breakfast spread', 'Calm scenic views', 'Wheelchair friendly'],
      gradient: 'from-emerald-500 to-teal-700',
    },
    {
      id: `${id}-h3`,
      name: `${name} Pilgrim & Family Inn`,
      neighborhood: 'Temple / Old Quarter',
      ...d(-0.006, 0.004),
      pricePerNight: 1950,
      rating: 4.5,
      reviewCount: 1320,
      starCategory: 3,
      roomType: 'Superior Queen Room',
      breakfastIncluded: true,
      freeCancellation: true,
      amenities: ['Free Wi-Fi', 'Pure Veg Dining', 'Lift', '24h Desk'],
      positiveHighlights: ['Easy early-morning darshan access', 'Great value for families', 'Helpful desk'],
      gradient: 'from-amber-500 to-orange-600',
    },
    {
      id: `${id}-h4`,
      name: `${name} Backpackers Nest`,
      neighborhood: 'Trail / Market Lane',
      ...d(0.009, -0.012),
      pricePerNight: 1100,
      rating: 4.5,
      reviewCount: 890,
      starCategory: 2,
      roomType: 'Private Compact Room',
      breakfastIncluded: false,
      freeCancellation: true,
      amenities: ['Free Wi-Fi', 'Cafe', 'Lockers', 'Tour Desk'],
      positiveHighlights: ['Best budget pick for trekkers', 'Friendly traveler lounge', 'Spotless linen'],
      gradient: 'from-violet-500 to-purple-700',
    },
    {
      id: `${id}-h5`,
      name: `${name} Veranda Residency`,
      neighborhood: 'Station / Transit Road',
      ...d(-0.013, -0.006),
      pricePerNight: 2850,
      rating: 4.4,
      reviewCount: 1180,
      starCategory: 3,
      roomType: 'Classic Double',
      breakfastIncluded: true,
      freeCancellation: true,
      amenities: ['Free Wi-Fi', 'Breakfast', 'AC', 'Lift'],
      positiveHighlights: ['Fast access to arrivals', 'Reliable clean comfort', 'Calm courtyard'],
      gradient: 'from-cyan-600 to-blue-700',
    },
    {
      id: `${id}-h6`,
      name: `Royal ${name} Haveli / Villa`,
      neighborhood: 'Heritage Hills',
      ...d(0.018, -0.004),
      pricePerNight: 6800,
      rating: 4.9,
      reviewCount: 1940,
      starCategory: 5,
      roomType: 'Signature Terrace Suite',
      breakfastIncluded: true,
      freeCancellation: true,
      amenities: ['Infinity Pool', 'Fine Dining', 'Spa', 'Valet'],
      positiveHighlights: ['Memorable rooftop panoramas', 'Exceptional regional meals', 'Serene ambiance'],
      gradient: 'from-rose-500 to-indigo-700',
    },
  ];

  const dishes = foodGuide.dishes;
  const restaurants = [
    {
      id: `${id}-r1`,
      name: dishes[0]?.whereToTry || `${name} Heritage Bhojanam`,
      neighborhood: 'Old Quarter',
      ...d(0.003, 0.004),
      rating: 4.7,
      reviewCount: 8420,
      cuisine: `${state} Authentic`,
      dietary: dishes[0]?.dietary === 'non-veg' ? 'non-veg' : 'veg',
      avgCostForTwo: 650,
      bestFor: 'lunch',
      openHours: '8:00 AM – 10:30 PM',
      mustTry: dishes[0]?.name || 'Traditional Thali',
      gradient: 'from-amber-500 to-orange-600',
    },
    {
      id: `${id}-r2`,
      name: dishes[1]?.whereToTry || `Old ${name} Chai & Tiffin`,
      neighborhood: 'Central Market',
      ...d(-0.005, -0.003),
      rating: 4.6,
      reviewCount: 11200,
      cuisine: 'Morning Tiffin',
      dietary: dishes[1]?.dietary === 'non-veg' ? 'non-veg' : 'veg',
      avgCostForTwo: 300,
      bestFor: 'breakfast',
      openHours: '6:30 AM – 9:30 PM',
      mustTry: dishes[1]?.name || 'Morning Local Special',
      gradient: 'from-emerald-500 to-green-700',
    },
    {
      id: `${id}-r3`,
      name: dishes[2]?.whereToTry || `${name} Bazaar Corner`,
      neighborhood: 'Main Bazaar',
      ...d(0.007, 0.009),
      rating: 4.6,
      reviewCount: 6850,
      cuisine: 'Street Food',
      dietary: dishes[2]?.dietary === 'non-veg' ? 'non-veg' : 'both',
      avgCostForTwo: 380,
      bestFor: 'snacks',
      openHours: '11:00 AM – 10:30 PM',
      mustTry: dishes[2]?.name || 'Evening Street Platter',
      gradient: 'from-rose-500 to-orange-600',
    },
    {
      id: `${id}-r4`,
      name: dishes[3]?.whereToTry || `${name} Royal Sweet House`,
      neighborhood: 'Heritage Square',
      ...d(-0.008, 0.008),
      rating: 4.8,
      reviewCount: 9120,
      cuisine: 'Sweets & Bakery',
      dietary: 'veg',
      avgCostForTwo: 320,
      bestFor: 'snacks',
      openHours: '8:00 AM – 9:30 PM',
      mustTry: dishes[3]?.name || 'Local Sweet Specialty',
      gradient: 'from-yellow-500 to-amber-600',
    },
    {
      id: `${id}-r5`,
      name: `${name} Sattvik Rasoi`,
      neighborhood: 'Temple Lane',
      ...d(0.002, -0.008),
      rating: 4.6,
      reviewCount: 4320,
      cuisine: 'Pure Veg & Sattvik',
      dietary: 'veg',
      avgCostForTwo: 480,
      bestFor: 'dinner',
      openHours: '12:00 PM – 10:00 PM',
      mustTry: 'No-onion-garlic thali, Dal, Warm Kheer',
      gradient: 'from-teal-500 to-emerald-700',
    },
    {
      id: `${id}-r6`,
      name: `${name} Terrace Bistro & Grill`,
      neighborhood: 'Scenic Promenade',
      ...d(0.015, 0.006),
      rating: 4.5,
      reviewCount: 3890,
      cuisine: 'Multi-Cuisine & Cafe',
      dietary: 'both',
      avgCostForTwo: 1450,
      bestFor: 'nightlife',
      openHours: '12:00 PM – 11:30 PM',
      mustTry: 'Regional tasting plate, fresh lime & desserts',
      gradient: 'from-indigo-500 to-blue-700',
    },
  ];

  const isBeach = (meta.tripTypes || []).includes('beach');
  const attractions = [
    {
      id: `${id}-a1`,
      name: `${name} Principal Sacred Temple`,
      neighborhood: 'Temple Quarter',
      ...d(0.004, 0.002),
      entryFee: 0,
      durationMins: 75,
      bestTime: 'morning',
      rating: 4.8,
      reviewCount: 28400,
      interests: ['heritage', 'budget'],
      description: `Revered historic shrine in ${name} renowned for morning aarti, calm courtyards & spiritual energy.`,
      tip: 'Arrive early morning for peaceful darshan and easy seating.',
    },
    {
      id: `${id}-a2`,
      name: `${name} Heritage Fort / Old Palace`,
      neighborhood: 'Old Town',
      ...d(0.014, -0.009),
      entryFee: 50,
      durationMins: 120,
      bestTime: 'morning',
      rating: 4.6,
      reviewCount: 19200,
      interests: ['heritage', 'nature', 'budget'],
      description: `Iconic historic landmark capturing ${name}'s architecture, courtyards, and sweeping views.`,
      tip: 'Bring comfortable walking shoes and drinking water.',
    },
    {
      id: `${id}-a3`,
      name: isBeach ? `${name} Golden Beach & Promenade` : `${name} Sunrise Ridge Trek Trail`,
      neighborhood: isBeach ? 'Coastal Belt' : 'Hill Ridge',
      ...d(0.022, 0.016),
      entryFee: 0,
      durationMins: 130,
      bestTime: 'morning',
      rating: 4.7,
      reviewCount: 24100,
      interests: ['nature', 'budget'],
      description: isBeach
        ? `Wide breezy coastal stretch ideal for morning walks, sea views & sunset relaxation in ${name}.`
        : `Popular scenic hiking route near ${name} offering cool breeze, valley vistas & photo stops.`,
      tip: 'Best experienced just after sunrise or before sunset.',
    },
    {
      id: `${id}-a4`,
      name: `${name} Old Bazaar & Craft Walk`,
      neighborhood: 'Market Square',
      ...d(-0.004, 0.007),
      entryFee: 0,
      durationMins: 90,
      bestTime: 'evening',
      rating: 4.5,
      reviewCount: 14600,
      interests: ['food', 'heritage', 'budget', 'nightlife'],
      description: `Lively lanes packed with ${state} handlooms, sweets, local snacks & evening lights.`,
      tip: `Look for ${foodGuide.takeawaySpecialty}.`,
    },
    {
      id: `${id}-a5`,
      name: `${name} Cultural Museum & Gallery`,
      neighborhood: 'Civil Quarter',
      ...d(-0.011, -0.008),
      entryFee: 40,
      durationMins: 75,
      bestTime: 'afternoon',
      rating: 4.5,
      reviewCount: 8900,
      interests: ['heritage', 'budget'],
      description: `Indoor air-cooled showcase of ${state}'s regional history, crafts & art.`,
      tip: 'Ideal shaded afternoon stop between outdoor visits.',
    },
    {
      id: `${id}-a6`,
      name: isBeach ? `${name} Harbor Sunset Pier` : `${name} Botanical / Peace Garden`,
      neighborhood: 'South Promenade',
      ...d(-0.017, 0.012),
      entryFee: 20,
      durationMins: 60,
      bestTime: 'evening',
      rating: 4.6,
      reviewCount: 12300,
      interests: ['nature', 'budget', 'nightlife'],
      description: `Flat scenic promenade with benches, shade trees & glowing evening ambiance.`,
      tip: 'Very accessible for seniors and relaxed walks.',
    },
    {
      id: `${id}-a7`,
      name: `${name} Evening Viewpoint & Cafe Strip`,
      neighborhood: 'West Terrace',
      ...d(0.011, -0.019),
      entryFee: 0,
      durationMins: 90,
      bestTime: 'night',
      rating: 4.6,
      reviewCount: 10200,
      interests: ['nightlife', 'food', 'nature'],
      description: `Relaxed evening hangout with regional desserts, rooftop views & local dining.`,
      tip: 'Reach around golden hour for the best skyline colors.',
    },
  ];

  const restSpots = [
    {
      id: `${id}-rs1`,
      name: `Shree ${name} Pilgrim Dharmashala`,
      kind: 'dharmashala',
      neighborhood: 'Temple Quarter',
      ...d(0.005, 0.001),
      costLabel: 'Free day rest · ₹200–₹350 donation stay',
      hours: '6:00 AM – 10:00 PM',
      hasLiftOrRamp: true,
      hasSeating: true,
      hasWater: true,
      hasRestrooms: true,
      hasMeals: true,
      note: `Quiet pilgrim rest hall close to ${name}'s main shrine with drinking water, seating & prasad.`,
    },
    {
      id: `${id}-rs2`,
      name: `${name} Yatri Vishram Griha (Dharmashala)`,
      kind: 'dharmashala',
      neighborhood: 'Station / Old Town',
      ...d(-0.009, 0.002),
      costLabel: '₹250–₹400 / night · Free waiting hall',
      hours: 'Open 24 hrs',
      hasLiftOrRamp: true,
      hasSeating: true,
      hasWater: true,
      hasRestrooms: true,
      hasMeals: false,
      note: 'Budget-friendly community guest house offering cool lobby benches & clean washrooms.',
    },
    {
      id: `${id}-rs3`,
      name: `${name} Shaded Garden Rest Pavilion`,
      kind: 'rest_shelter',
      neighborhood: 'Central Walk',
      ...d(0.009, 0.004),
      costLabel: 'Free public rest spot',
      hours: '6:00 AM – 9:00 PM',
      hasLiftOrRamp: true,
      hasSeating: true,
      hasWater: true,
      hasRestrooms: true,
      hasMeals: false,
      note: 'Covered benches and shade trees ideal for resting during walking or trekking breaks.',
    },
    {
      id: `${id}-f1`,
      name: hasFerry ? `${name} Main Ferry / Boat Jetty` : `${name} Lake / River Boat Ghat`,
      kind: 'ferry_jetty',
      neighborhood: 'Waterfront',
      ...d(0.002, 0.014),
      costLabel: hasFerry ? '₹20–₹100 regular boat ferry' : '₹50–₹150 seasonal boat',
      hours: '7:00 AM – 6:30 PM',
      hasLiftOrRamp: true,
      hasSeating: true,
      hasWater: true,
      hasRestrooms: false,
      hasMeals: false,
      note: 'Covered waiting deck by the water for scenic crossings (confirm local timings).',
    },
    {
      id: `${id}-l1`,
      name: `${name} Accessible Lift & Ramp Hub`,
      kind: 'lift_access',
      neighborhood: 'Heritage / Transit Hub',
      ...d(-0.003, -0.006),
      costLabel: 'Free public lift / ramp',
      hours: '6:00 AM – 10:00 PM',
      hasLiftOrRamp: true,
      hasSeating: true,
      hasWater: true,
      hasRestrooms: true,
      hasMeals: false,
      note: 'Step-free ramp, elevator access & shaded concourse seating connecting major lanes.',
    },
    {
      id: `${id}-l2`,
      name: `${name} Senior-Friendly Footbridge Lift`,
      kind: 'lift_access',
      neighborhood: 'Bazaar Crossing',
      ...d(0.012, -0.002),
      costLabel: 'Free step-free crossing',
      hours: '6:30 AM – 10:00 PM',
      hasLiftOrRamp: true,
      hasSeating: true,
      hasWater: false,
      hasRestrooms: false,
      hasMeals: false,
      note: 'Elevator-assisted pedestrian crossing avoiding busy traffic and steep stairs.',
    },
  ];

  const fuelStops = buildDynamicFuelStops(id, name, lat, lng);

  return {
    city,
    hotels,
    restaurants,
    attractions,
    restSpots,
    fuelStops,
    foodGuide,
  };
}

/**
 * Queries OpenStreetMap Nominatim strictly within India (`countrycodes=in`)
 * so users can search literally any town, temple hub, beach, or hill station in India.
 */
export async function searchIndiaViaNominatim(query, signal) {
  const clean = (query || '').trim();
  if (clean.length < 3) return [];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  const onAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeout);
      throw new DOMException('Aborted', 'AbortError');
    }
    signal.addEventListener('abort', onAbort, { once: true });
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&addressdetails=1&limit=5&q=${encodeURIComponent(
      clean
    )}`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];

    return data.map((row) => {
      const addr = row.address || {};
      const cityName =
        addr.city || addr.town || addr.village || addr.county || row.name || clean;
      const stateName = addr.state || 'India';
      const slug = cityName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      return {
        id: slug || `in-${row.place_id}`,
        name: cityName,
        state: stateName,
        displayName: row.display_name,
        lat: parseFloat(row.lat),
        lng: parseFloat(row.lon),
        fromNominatim: true,
        tripTypes: ['heritage', 'temple', 'trekking', 'food'],
      };
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    return [];
  } finally {
    clearTimeout(timeout);
    if (signal) signal.removeEventListener('abort', onAbort);
  }
}
