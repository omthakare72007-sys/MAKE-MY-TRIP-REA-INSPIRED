export const CITIES = {
  pune: {
    id: 'pune',
    name: 'Pune',
    state: 'Maharashtra',
    tagline: 'Cultural capital of Maharashtra — wadas, cafes, hills & craft breweries',
    bestSeason: 'Oct – Mar',
    defaultBudget: 18000,
    currency: 'INR',
    theme: {
      gradient: 'from-[#1B2A4A] via-[#2A3F5F] to-[#7A3524]',
      accent: '#B44C2B',
      chipBg: 'bg-amber-100 text-amber-900',
    },
    center: { lat: 18.5204, lng: 73.8567 },
    hubs: [
      { id: 'deccan', name: 'Shivajinagar / Deccan (City Hub)', lat: 18.5204, lng: 73.8567 },
      { id: 'kp', name: 'Koregaon Park & Kalyani Nagar', lat: 18.5362, lng: 73.8939 },
      { id: 'airport', name: 'Pune International Airport (PNQ)', lat: 18.5793, lng: 73.9089 },
    ],
    transferCostPerTrip: 380,
    dailyFoodBasePerPerson: {
      budget: 500,
      standard: 950,
      premium: 1750,
    },
    transportRates: {
      cab: { label: 'Cab / Taxi', basePerDay: 180, perKm: 18, speedKmh: 24, roadFactor: 1.28 },
      auto: { label: 'Auto-rickshaw', basePerDay: 90, perKm: 14, speedKmh: 20, roadFactor: 1.24 },
      scooter: { label: 'Two-wheeler', basePerDay: 420, perKm: 3.5, speedKmh: 26, roadFactor: 1.22 },
      walk: { label: 'Walk / Foot', basePerDay: 0, perKm: 0, speedKmh: 4.3, roadFactor: 1.16 },
      ferry: { label: 'Ferry / Boat', basePerDay: 45, perKm: 6, speedKmh: 13, roadFactor: 1.12 },
      lift: { label: 'Lift & Step-Free', basePerDay: 60, perKm: 6, speedKmh: 6.2, roadFactor: 1.18 },
    },
  },
  goa: {
    id: 'goa',
    name: 'Goa',
    state: 'Goa',
    tagline: 'Sun-kissed beaches, Portuguese lanes, spice kitchens & coastal forts',
    bestSeason: 'Nov – Feb',
    defaultBudget: 26000,
    currency: 'INR',
    theme: {
      gradient: 'from-[#134E4A] via-[#1B6B5A] to-[#23395B]',
      accent: '#1B6B5A',
      chipBg: 'bg-emerald-100 text-emerald-900',
    },
    center: { lat: 15.4909, lng: 73.8278 },
    hubs: [
      { id: 'panaji', name: 'Panaji & Fontainhas (Central)', lat: 15.4909, lng: 73.8278 },
      { id: 'calangute', name: 'Calangute / Baga Beach Belt', lat: 15.544, lng: 73.7554 },
      { id: 'anjuna', name: 'Anjuna / Vagator Coast', lat: 15.5818, lng: 73.7443 },
    ],
    transferCostPerTrip: 850,
    dailyFoodBasePerPerson: {
      budget: 650,
      standard: 1200,
      premium: 2200,
    },
    transportRates: {
      cab: { label: 'Cab / Taxi', basePerDay: 350, perKm: 24, speedKmh: 30, roadFactor: 1.26 },
      auto: { label: 'Pilot / Auto', basePerDay: 140, perKm: 17, speedKmh: 24, roadFactor: 1.24 },
      scooter: { label: 'Rental Scooter', basePerDay: 450, perKm: 3.5, speedKmh: 32, roadFactor: 1.2 },
      walk: { label: 'Walk / Foot', basePerDay: 0, perKm: 0, speedKmh: 4.3, roadFactor: 1.15 },
      ferry: { label: 'Ferry / Boat', basePerDay: 35, perKm: 4, speedKmh: 15, roadFactor: 1.1 },
      lift: { label: 'Lift & Step-Free', basePerDay: 70, perKm: 7, speedKmh: 6.5, roadFactor: 1.16 },
    },
  },
  jaipur: {
    id: 'jaipur',
    name: 'Jaipur',
    state: 'Rajasthan',
    tagline: 'Royal pink-city forts, vibrant bazaars, rooftop views & Rajasthani thalis',
    bestSeason: 'Oct – Mar',
    defaultBudget: 20000,
    currency: 'INR',
    theme: {
      gradient: 'from-[#7C2D12] via-[#9E3D22] to-[#3B1E2E]',
      accent: '#B44C2B',
      chipBg: 'bg-rose-100 text-rose-900',
    },
    center: { lat: 26.9124, lng: 75.7873 },
    hubs: [
      { id: 'pinkcity', name: 'Pink City / Bapu Bazaar Hub', lat: 26.9196, lng: 75.8235 },
      { id: 'cscheme', name: 'C-Scheme & MI Road', lat: 26.9124, lng: 75.7873 },
      { id: 'station', name: 'Jaipur Junction Railway Hub', lat: 26.9199, lng: 75.7878 },
    ],
    transferCostPerTrip: 420,
    dailyFoodBasePerPerson: {
      budget: 450,
      standard: 900,
      premium: 1700,
    },
    transportRates: {
      cab: { label: 'Cab / Taxi', basePerDay: 220, perKm: 17, speedKmh: 26, roadFactor: 1.25 },
      auto: { label: 'E-Rickshaw / Auto', basePerDay: 85, perKm: 12, speedKmh: 19, roadFactor: 1.22 },
      scooter: { label: 'Two-wheeler', basePerDay: 400, perKm: 3.5, speedKmh: 27, roadFactor: 1.2 },
      walk: { label: 'Walk / Foot', basePerDay: 0, perKm: 0, speedKmh: 4.3, roadFactor: 1.16 },
      ferry: { label: 'Lake Boat / Ferry', basePerDay: 60, perKm: 8, speedKmh: 11, roadFactor: 1.12 },
      lift: { label: 'Lift & Step-Free', basePerDay: 80, perKm: 7, speedKmh: 6.4, roadFactor: 1.18 },
    },
  },
};

export const CITY_LIST = Object.values(CITIES);

export const INTEREST_OPTIONS = [
  { id: 'heritage', label: 'Heritage', emoji: '🏛️' },
  { id: 'food', label: 'Food', emoji: '🍛' },
  { id: 'nightlife', label: 'Nightlife', emoji: '🌃' },
  { id: 'nature', label: 'Nature', emoji: '🌿' },
  { id: 'budget', label: 'Budget', emoji: '💸' },
];
