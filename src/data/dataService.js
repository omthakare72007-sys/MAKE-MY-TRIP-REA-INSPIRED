import { CITIES, CITY_LIST } from './cities';
import { HOTELS_BY_CITY } from './hotels';
import { RESTAURANTS_BY_CITY } from './restaurants';
import { ATTRACTIONS_BY_CITY } from './attractions';
import { REST_SPOTS_BY_CITY } from './restSpots';
import { FUEL_STOPS_BY_CITY } from './fuelStops';
import {
  AUTHENTIC_FOOD_BY_CITY,
  EXTRA_INDIA_CITIES,
  REGIONAL_QUICK_PICKS,
} from './indiaLocations';
import { buildDynamicCityBundle } from './dynamicCityBuilder';

const bundleCache = new Map();

/**
 * Clean pluggable data-access layer.
 * - Pune, Goa & Jaipur use handcrafted local mock catalogs.
 * - 9 additional major Indian cities + 9 regional quick picks + any town resolved
 *   via OpenStreetMap Nominatim build complete starter bundles instantaneously.
 *
 * Swap in live Google Places / Foursquare adapters anytime without changing UI code.
 */
const mockProvider = {
  id: 'local-india-mock',
  label: 'Local India Dataset + OpenStreetMap Geocoding',
  listCities: () => CITY_LIST,
  listAllSearchableDestinations: () => {
    const flagship = CITY_LIST.map((c) => ({
      id: c.id,
      name: c.name,
      state: c.state,
      lat: c.center.lat,
      lng: c.center.lng,
      tripTypes:
        c.id === 'goa'
          ? ['beach', 'heritage', 'food', 'relax']
          : c.id === 'jaipur'
          ? ['heritage', 'temple', 'food', 'relax']
          : ['heritage', 'temple', 'trekking', 'food'],
      featured: true,
    }));
    const curated = EXTRA_INDIA_CITIES.map((c) => ({
      ...c,
      featured: true,
    }));
    const quick = REGIONAL_QUICK_PICKS.map((c) => ({
      ...c,
      featured: false,
    }));
    return [...flagship, ...curated, ...quick];
  },
  getCityBundle: (cityMetaOrId) => {
    const id = typeof cityMetaOrId === 'string' ? cityMetaOrId : cityMetaOrId?.id;
    if (CITIES[id]) {
      return {
        city: CITIES[id],
        hotels: HOTELS_BY_CITY[id] || [],
        restaurants: RESTAURANTS_BY_CITY[id] || [],
        attractions: ATTRACTIONS_BY_CITY[id] || [],
        restSpots: REST_SPOTS_BY_CITY[id] || [],
        fuelStops: FUEL_STOPS_BY_CITY[id] || [],
        foodGuide: AUTHENTIC_FOOD_BY_CITY[id],
      };
    }

    const cacheKey =
      typeof cityMetaOrId === 'object'
        ? `${id}|${Number(cityMetaOrId.lat).toFixed(3)}|${Number(cityMetaOrId.lng).toFixed(3)}`
        : id;
    if (bundleCache.has(cacheKey)) {
      return bundleCache.get(cacheKey);
    }

    const foundMeta =
      (typeof cityMetaOrId === 'object' && cityMetaOrId?.lat ? cityMetaOrId : null) ||
      EXTRA_INDIA_CITIES.find((c) => c.id === id) ||
      REGIONAL_QUICK_PICKS.find((c) => c.id === id);

    if (!foundMeta) {
      return {
        city: CITIES.pune,
        hotels: HOTELS_BY_CITY.pune,
        restaurants: RESTAURANTS_BY_CITY.pune,
        attractions: ATTRACTIONS_BY_CITY.pune,
        restSpots: REST_SPOTS_BY_CITY.pune,
        fuelStops: FUEL_STOPS_BY_CITY.pune,
        foodGuide: AUTHENTIC_FOOD_BY_CITY.pune,
      };
    }

    const built = buildDynamicCityBundle(foundMeta);
    bundleCache.set(cacheKey, built);
    return built;
  },
  getCity: (cityId) => CITIES[cityId] || CITIES.pune,
  getHotels: (cityId) => HOTELS_BY_CITY[cityId] || HOTELS_BY_CITY.pune,
  getRestaurants: (cityId) => RESTAURANTS_BY_CITY[cityId] || RESTAURANTS_BY_CITY.pune,
  getAttractions: (cityId) => ATTRACTIONS_BY_CITY[cityId] || ATTRACTIONS_BY_CITY.pune,
  getRestSpots: (cityId) => REST_SPOTS_BY_CITY[cityId] || REST_SPOTS_BY_CITY.pune,
  getFuelStops: (cityId) => FUEL_STOPS_BY_CITY[cityId] || FUEL_STOPS_BY_CITY.pune,
  getFoodGuide: (cityId) => AUTHENTIC_FOOD_BY_CITY[cityId] || AUTHENTIC_FOOD_BY_CITY.pune,
};

export const dataService = mockProvider;
