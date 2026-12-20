import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Route,
  Car,
  Bike,
  Footprints,
  Navigation,
  Ship,
  Accessibility,
  Sparkles,
  ArrowRight,
  Clock,
  IndianRupee,
  RotateCcw,
  Loader2,
  RefreshCw,
  Home,
  Droplets,
  Armchair,
  Utensils,
  Eye,
  EyeOff,
  Fuel,
  NotebookPen,
} from 'lucide-react';
import { buildOptimizedRoute } from '../utils/routeOptimizer';
import {
  buildCurvedLegCoords,
  fetchOsrmRoute,
  getPointAndBearingAt,
} from '../utils/roadRouting';
import { insertComfortStopsOnRoute, REST_KIND_META } from '../utils/restPlanner';
import { formatDistance, formatDuration, formatINR, haversineKm, escapeHtml } from '../utils/geo';

const MODE_ICON = {
  cab: Car,
  auto: Navigation,
  scooter: Bike,
  walk: Footprints,
  ferry: Ship,
  lift: Accessibility,
};

const MODE_LINE_THEME = {
  walk: { core: '#059669', casing: '#065f46' },
  ferry: { core: '#0891b2', casing: '#155e75' },
  lift: { core: '#4f46e5', casing: '#3730a3' },
  cab: { core: '#1a73e8', casing: '#174ea6' },
  auto: { core: '#1a73e8', casing: '#174ea6' },
  scooter: { core: '#1a73e8', casing: '#174ea6' },
};

function AmenityChips({ spot }) {
  return (
    <div className="flex flex-wrap gap-1 mt-1.5">
      {spot.hasLiftOrRamp && (
        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded">
          <Accessibility className="w-2.5 h-2.5" /> Lift/Ramp
        </span>
      )}
      {spot.hasSeating && (
        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded">
          <Armchair className="w-2.5 h-2.5" /> Rest Seat
        </span>
      )}
      {spot.hasWater && (
        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold bg-sky-50 text-sky-700 px-1.5 py-0.5 rounded">
          <Droplets className="w-2.5 h-2.5" /> Water
        </span>
      )}
      {spot.hasMeals && (
        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold bg-amber-50 text-amber-800 px-1.5 py-0.5 rounded">
          <Utensils className="w-2.5 h-2.5" /> Prasad/Food
        </span>
      )}
      {spot.hasRestrooms && (
        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
          WC
        </span>
      )}
    </div>
  );
}

export default function RouteMapPanel({
  city,
  days,
  selectedHotel,
  restSpots = [],
  fuelStops = [],
  transportMode,
  onTransportModeChange,
  preferRestStops = false,
  onPreferRestStopsChange,
  optimizeRoute,
  onOptimizeToggle,
  onQuickLogExpense,
  initialScope = 1,
}) {
  const [scope, setScope] = useState(initialScope); // 'all' or dayNumber (1..5)
  const [showOverlayPins, setShowOverlayPins] = useState(true);
  const [showFuelStops, setShowFuelStops] = useState(true);
  const [fuelFilter, setFuelFilter] = useState('All'); // 'All' | 'Petrol' | 'Diesel' | 'CNG' | 'EV'
  const [sidebarTab, setSidebarTab] = useState('legs'); // 'legs' | 'rest' | 'fuel'
  const [restFilter, setRestFilter] = useState('all'); // 'all' | 'dharmashala' | 'rest_shelter' | 'ferry_jetty' | 'lift_access'
  const [roadData, setRoadData] = useState({ status: 'idle', key: '', legs: [] });
  const [retryToken, setRetryToken] = useState(0);

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);
  const lastBoundsRef = useRef(null);
  const lastFitKeyRef = useRef('');

  useEffect(() => {
    setScope(initialScope);
  }, [initialScope]);

  const effectiveScope =
    scope === 'all' ? 'all' : Math.min(Number(scope) || 1, Math.max(1, days.length));

  const activeStops = useMemo(() => {
    if (effectiveScope === 'all') {
      return days.flatMap((d) =>
        d.stops.map((s) => ({ ...s, dayNumber: d.dayNumber }))
      );
    }
    const day = days.find((d) => d.dayNumber === effectiveScope) || days[0];
    return day ? day.stops.map((s) => ({ ...s, dayNumber: day.dayNumber })) : [];
  }, [days, effectiveScope]);

  const rate = city.transportRates[transportMode] || city.transportRates.cab;

  // Step 1: Optimize primary attraction/food order first
  const baseRoute = useMemo(() => {
    if (!selectedHotel) return null;
    return buildOptimizedRoute(selectedHotel, activeStops, rate, {
      optimize: optimizeRoute,
      returnToStart: true,
    });
  }, [selectedHotel, activeStops, rate, optimizeRoute]);

  // Step 2: Optionally detour smoothly through nearby Dharmashalas, rest halls, ferries & lifts
  const route = useMemo(() => {
    if (!selectedHotel || !baseRoute) return null;
    if (!preferRestStops || restSpots.length === 0 || baseRoute.orderedStops.length === 0) {
      return { ...baseRoute, comfortCount: 0 };
    }

    const augmentedStops = insertComfortStopsOnRoute(
      selectedHotel,
      baseRoute.orderedStops,
      restSpots,
      {
        transportMode,
        preferDharmashala: preferRestStops,
        returnToStart: true,
      }
    );

    const comfortCount = augmentedStops.filter((s) => s.isComfortStop).length;
    const rebuilt = buildOptimizedRoute(selectedHotel, augmentedStops, rate, {
      optimize: false, // preserve exact corridor insertion order!
      returnToStart: true,
    });

    return {
      ...rebuilt,
      originalRoadKm: baseRoute.originalRoadKm,
      savedKm: baseRoute.savedKm,
      savedPct: baseRoute.savedPct,
      comfortCount,
    };
  }, [selectedHotel, baseRoute, restSpots, preferRestStops, transportMode, rate]);

  const waypoints = useMemo(() => {
    if (!selectedHotel || !route || route.orderedStops.length === 0) return [];
    return [selectedHotel, ...route.orderedStops, selectedHotel];
  }, [selectedHotel, route]);

  const routeRequestKey = useMemo(() => {
    if (waypoints.length < 2) return '';
    const profile =
      transportMode === 'walk' || transportMode === 'lift' || transportMode === 'ferry'
        ? 'foot'
        : 'driving';
    const coords = waypoints.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join('|');
    return `${profile}|${coords}`;
  }, [waypoints, transportMode]);

  // Fetch actual street-following geometry from free public OSRM API
  useEffect(() => {
    if (!routeRequestKey || waypoints.length < 2) {
      setRoadData({ status: 'idle', key: '', legs: [] });
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    setRoadData((prev) =>
      prev.key === routeRequestKey && prev.status === 'osrm'
        ? prev
        : { status: 'loading', key: routeRequestKey, legs: [] }
    );

    fetchOsrmRoute(waypoints, transportMode, controller.signal)
      .then((res) => {
        if (cancelled) return;
        setRoadData({ status: 'osrm', key: routeRequestKey, legs: res.legs || [] });
      })
      .catch((err) => {
        if (cancelled || err?.name === 'AbortError') return;
        setRoadData({ status: 'curved', key: routeRequestKey, legs: [] });
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [routeRequestKey, transportMode, retryToken]);

  // Merge exact OSRM road geometry/distance (or curved Bezier water arc for ferry crossings)
  const enrichedRoute = useMemo(() => {
    if (!route) return null;
    const hasOsrm =
      roadData.status === 'osrm' &&
      roadData.key === routeRequestKey &&
      roadData.legs.length === route.legs.length;

    let totalRoadKm = 0;
    let totalTravelMins = 0;
    let estimatedFare = 0;

    const legs = route.legs.map((leg, i) => {
      const osrmLeg = hasOsrm ? roadData.legs[i] : null;
      const isFerryLeg =
        transportMode === 'ferry' &&
        (leg.from?.kind === 'ferry_jetty' || leg.to?.kind === 'ferry_jetty');

      // Ferry water segments render as sleek curved cyan water arcs rather than driving bridge detours
      const coords = isFerryLeg
        ? buildCurvedLegCoords(leg.from, leg.to, i, 28)
        : osrmLeg?.coords?.length >= 2
        ? osrmLeg.coords
        : buildCurvedLegCoords(leg.from, leg.to, i);

      const roadKm = isFerryLeg
        ? haversineKm(leg.from, leg.to) * 1.12
        : osrmLeg
        ? osrmLeg.roadKm
        : leg.roadKm;

      const travelMins =
        !isFerryLeg && osrmLeg && transportMode === 'walk' && osrmLeg.durationMins
          ? osrmLeg.durationMins
          : Math.max(2, (roadKm / (rate.speedKmh || 24)) * 60 + (isFerryLeg ? 6 : 2.5));

      const legFare = Math.round(roadKm * (rate.perKm || 0)) + (isFerryLeg ? 30 : 0);

      totalRoadKm += roadKm;
      totalTravelMins += travelMins;
      estimatedFare += legFare;

      return {
        ...leg,
        coords,
        roadKm,
        travelMins,
        legFare,
        isReturnLeg: Boolean(leg.to?.isReturn),
        isFerryLeg,
        isRoadSnapped: Boolean(osrmLeg) && !isFerryLeg,
      };
    });

    return {
      ...route,
      legs,
      totalRoadKm,
      totalTravelMins,
      estimatedFare,
      usingOsrm: hasOsrm,
    };
  }, [route, roadData, routeRequestKey, transportMode, rate]);

  // Sorted rest/access directory for sidebar tab
  const filteredRestSpots = useMemo(() => {
    const anchor = selectedHotel || city.center;
    return restSpots
      .filter((s) => restFilter === 'all' || s.kind === restFilter)
      .map((s) => ({ ...s, distFromHotel: haversineKm(anchor, s) }))
      .sort((a, b) => a.distFromHotel - b.distFromHotel);
  }, [restSpots, restFilter, selectedHotel, city.center]);

  // Filtered fuel stops sorted by distance from selected stay
  const filteredFuelStops = useMemo(() => {
    const anchor = selectedHotel || city.center;
    return fuelStops
      .filter((f) => fuelFilter === 'All' || (f.fuelTypes || []).includes(fuelFilter))
      .map((f) => ({ ...f, distFromHotel: haversineKm(anchor, f) }))
      .sort((a, b) => a.distFromHotel - b.distFromHotel);
  }, [fuelStops, fuelFilter, selectedHotel, city.center]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [city.center.lat, city.center.lng],
      zoom: 12,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    const t = setTimeout(() => map.invalidateSize(), 120);

    return () => {
      clearTimeout(t);
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Re-draw Google-Maps-style curved/road-snapped polylines, arrows, comfort stops & pins
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!map || !group || !selectedHotel || !enrichedRoute) return;

    group.clearLayers();
    const boundsPoints = [[selectedHotel.lat, selectedHotel.lng]];
    const modeTheme = MODE_LINE_THEME[transportMode] || MODE_LINE_THEME.cab;
    const insertedComfortIds = new Set(
      enrichedRoute.orderedStops.filter((s) => s.isComfortStop).map((s) => s.refId)
    );

    enrichedRoute.legs.forEach((leg) => {
      const coords = leg.coords;
      if (!coords || coords.length < 2) return;

      const stride = Math.max(1, Math.floor(coords.length / 18));
      for (let i = 0; i < coords.length; i += stride) {
        boundsPoints.push(coords[i]);
      }

      const isReturn = leg.isReturnLeg;
      const isFerry = leg.isFerryLeg;
      const casingColor = isReturn
        ? '#475569'
        : isFerry
        ? '#155e75'
        : optimizeRoute
        ? modeTheme.casing
        : '#9a3412';
      const coreColor = isReturn
        ? '#64748b'
        : isFerry
        ? '#06b6d4'
        : optimizeRoute
        ? modeTheme.core
        : '#f97316';
      const dash = isReturn
        ? '6, 8'
        : isFerry
        ? '4, 8'
        : !optimizeRoute
        ? '9, 7'
        : transportMode === 'walk'
        ? '2, 7'
        : undefined;

      // 1. Soft drop halo
      L.polyline(coords, {
        color: '#0f172a',
        weight: isReturn ? 7 : 10,
        opacity: isReturn ? 0.08 : 0.14,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
      }).addTo(group);

      // 2. Crisp dark border casing
      L.polyline(coords, {
        color: casingColor,
        weight: isReturn ? 5.5 : 7.5,
        opacity: isReturn ? 0.55 : isFerry ? 0.72 : 0.88,
        lineCap: 'round',
        lineJoin: 'round',
        dashArray: isReturn || isFerry ? dash : undefined,
        interactive: false,
      }).addTo(group);

      // 3. Bright inner path line
      L.polyline(coords, {
        color: coreColor,
        weight: isReturn ? 3.2 : 4.5,
        opacity: 0.98,
        lineCap: 'round',
        lineJoin: 'round',
        dashArray: dash,
      })
        .bindPopup(
          `<div style="min-width:175px;">
            <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:${coreColor};">
              Leg ${leg.index}${isFerry ? ' · Ferry / Boat Crossing' : isReturn ? ' · Return to Hotel' : ''}
            </div>
            <div style="font-size:12px;font-weight:700;color:#1F1812;margin-top:2px;">
              ${escapeHtml(leg.from.name)} → ${escapeHtml(leg.to.name)}
            </div>
            <div style="font-size:11px;color:#334155;margin-top:4px;font-weight:700;">
              ${formatDistance(leg.roadKm)} · ${formatDuration(leg.travelMins)} · ${formatINR(leg.legFare)}
            </div>
            <div style="font-size:10px;color:#64748b;margin-top:2px;">
              ${isFerry ? 'Water crossing arc' : leg.isRoadSnapped ? 'Actual path (OSRM)' : 'Smooth curved path estimate'}
            </div>
          </div>`
        )
        .addTo(group);

      // 4. Directional chevrons
      const arrowPositions =
        leg.roadKm >= 2.2 ? [0.28, 0.72] : leg.roadKm >= 0.65 ? [0.32] : [];
      arrowPositions.forEach((ratio) => {
        const res = getPointAndBearingAt(coords, ratio);
        if (!res) return;
        const arrowIcon = L.divIcon({
          className: '',
          html: `<div style="width:16px;height:16px;display:flex;align-items:center;justify-content:center;transform:rotate(${res.angleDeg.toFixed(1)}deg);filter:drop-shadow(0 1px 2px rgba(15,23,42,0.45));">
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M6 1L10.5 9.5L6 7.2L1.5 9.5L6 1Z" fill="#ffffff" stroke="${casingColor}" stroke-width="0.9" stroke-linejoin="round"/>
            </svg>
          </div>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });
        L.marker(res.point, { icon: arrowIcon, interactive: false }).addTo(group);
      });

      // 5. Distance chip on road midpoint
      if (leg.roadKm >= 0.9) {
        const mid = getPointAndBearingAt(coords, 0.5);
        if (mid) {
          const chipBg = isFerry
            ? 'rgba(8,145,178,0.95)'
            : isReturn
            ? 'rgba(71,85,105,0.92)'
            : 'rgba(15,23,42,0.88)';
          const chipLabel = isFerry ? `⛴ ${leg.roadKm.toFixed(1)} km` : `${leg.roadKm.toFixed(1)} km`;
          const chip = L.divIcon({
            className: '',
            html: `<div style="background:${chipBg};color:#fff;font-size:10px;font-weight:700;padding:2px 6px;border-radius:999px;white-space:nowrap;border:1px solid rgba(255,255,255,0.9);box-shadow:0 2px 6px rgba(0,0,0,0.22);">${chipLabel}</div>`,
            iconSize: [56, 18],
            iconAnchor: [28, 9],
          });
          L.marker(mid.point, { icon: chip, interactive: false }).addTo(group);
        }
      }
    });

    // Optional background overlay pins for all unvisited Dharmashalas, Ferries & Lifts
    if (showOverlayPins) {
      restSpots.forEach((spot) => {
        if (insertedComfortIds.has(spot.id)) return;
        const meta = REST_KIND_META[spot.kind] || REST_KIND_META.rest_shelter;
        const pin = L.divIcon({
          className: '',
          html: `<div class="safar-marker" style="width:22px;height:22px;background:${meta.color};font-size:10px;opacity:0.86;border-width:2px;">${meta.shortLabel}</div>`,
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        });
        L.marker([spot.lat, spot.lng], { icon: pin, zIndexOffset: 200 })
          .bindPopup(
            `<div style="min-width:190px;">
              <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:${meta.color};">${escapeHtml(meta.label)}</div>
              <div style="font-size:12px;font-weight:800;color:#1F1812;margin-top:2px;">${escapeHtml(spot.name)}</div>
              <div style="font-size:11px;color:#5A4B3E;margin-top:2px;">${escapeHtml(spot.neighborhood)} · ${escapeHtml(spot.hours)}</div>
              <div style="font-size:11px;font-weight:700;color:#1B6B5A;margin-top:3px;">${escapeHtml(spot.costLabel)}</div>
              <div style="font-size:10px;color:#46392E;margin-top:4px;">${escapeHtml(spot.note)}</div>
            </div>`
          )
          .addTo(group);
      });
    }

    // Optional Fuel Station pins (respecting showFuelStops + fuelFilter!)
    if (showFuelStops) {
      filteredFuelStops.forEach((fs) => {
        const fuelPin = L.divIcon({
          className: '',
          html: `<div class="safar-marker" style="width:24px;height:24px;background:#B43C24;font-size:11px;border:2px solid #F3D99B;" title="${escapeHtml(fs.name)}">⛽</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });
        const priceLine = [
          fs.petrolPrice ? `Petrol ₹${fs.petrolPrice}/L` : null,
          fs.dieselPrice ? `Diesel ₹${fs.dieselPrice}/L` : null,
          fs.cngPrice ? `CNG ₹${fs.cngPrice}/kg` : null,
          fs.evPrice ? `EV ₹${fs.evPrice}/kWh` : null,
        ]
          .filter(Boolean)
          .join(' · ');

        L.marker([fs.lat, fs.lng], { icon: fuelPin, zIndexOffset: 340 })
          .bindPopup(
            `<div style="min-width:195px;">
              <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:#B43C24;">Fuel Stop · ${escapeHtml(fs.brand)}</div>
              <div style="font-size:12px;font-weight:800;color:#1F1812;margin-top:2px;">${escapeHtml(fs.name)}</div>
              <div style="font-size:11px;color:#5A4B3E;margin-top:2px;">${escapeHtml(fs.neighborhood)} · ${fs.open24x7 ? 'Open 24×7' : escapeHtml(fs.hours || 'Daytime')}</div>
              <div style="font-size:11px;font-weight:700;color:#991B1B;margin-top:4px;">${escapeHtml(priceLine)}</div>
              <div style="font-size:10px;color:#46392E;margin-top:3px;">${escapeHtml(fs.queueStatus)}${fs.hasAirCheck ? ' · Air' : ''}${fs.hasRestroom ? ' · WC' : ''}</div>
            </div>`
          )
          .addTo(group);
      });
    }

    // Hotel anchor pin
    const hotelIcon = L.divIcon({
      className: '',
      html: `<div class="safar-marker" style="width:36px;height:36px;background:linear-gradient(135deg,#0f172a,#1a73e8);font-size:14px;">H</div>`,
      iconSize: [36, 36],
      iconAnchor: [18, 18],
    });
    L.marker([selectedHotel.lat, selectedHotel.lng], { icon: hotelIcon, zIndexOffset: 700 })
      .bindPopup(
        `<div style="min-width:170px;">
          <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:#1a73e8;">Hotel Start / End</div>
          <div style="font-size:13px;font-weight:800;color:#1F1812;margin-top:2px;">${escapeHtml(selectedHotel.name)}</div>
          <div style="font-size:11px;color:#5A4B3E;margin-top:2px;">${escapeHtml(selectedHotel.neighborhood)} · ${selectedHotel.rating}★</div>
          <div style="font-size:11px;font-weight:700;color:#059669;margin-top:4px;">${formatINR(selectedHotel.pricePerNight)} / night</div>
        </div>`
      )
      .addTo(group);

    // Ordered stops (primary numbered + routed Dharmashala / Ferry / Lift comfort stops)
    let visitNum = 0;
    enrichedRoute.orderedStops.forEach((stop) => {
      boundsPoints.push([stop.lat, stop.lng]);

      if (stop.isComfortStop) {
        const meta = REST_KIND_META[stop.kind] || REST_KIND_META.dharmashala;
        const cIcon = L.divIcon({
          className: '',
          html: `<div class="safar-marker" style="width:28px;height:28px;background:${meta.color};font-size:12px;border:2.5px solid #fef3c7;">${meta.shortLabel}</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });
        L.marker([stop.lat, stop.lng], { icon: cIcon, zIndexOffset: 560 })
          .bindPopup(
            `<div style="min-width:195px;">
              <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:${meta.color};">
                Route Stop · ${escapeHtml(meta.label)}
              </div>
              <div style="font-size:13px;font-weight:800;color:#1F1812;margin-top:2px;">${escapeHtml(stop.name)}</div>
              <div style="font-size:11px;color:#5A4B3E;margin-top:2px;">${escapeHtml(stop.neighborhood)} · ${escapeHtml(stop.hours)}</div>
              <div style="font-size:11px;font-weight:700;color:#1B6B5A;margin-top:3px;">${escapeHtml(stop.costLabel)}</div>
              <div style="font-size:10px;color:#46392E;margin-top:4px;">${escapeHtml(stop.note)}</div>
            </div>`
          )
          .addTo(group);
        return;
      }

      visitNum += 1;
      const isFood = stop.type === 'food';
      const bg = isFood ? '#f97316' : '#1a73e8';
      const stopIcon = L.divIcon({
        className: '',
        html: `<div class="safar-marker" style="width:30px;height:30px;background:${bg};font-size:12px;">${visitNum}</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });

      L.marker([stop.lat, stop.lng], { icon: stopIcon, zIndexOffset: 500 })
        .bindPopup(
          `<div style="min-width:175px;">
            <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:${bg};">
              Stop ${visitNum} · Day ${stop.dayNumber} · ${isFood ? 'Dining' : 'Attraction'}
            </div>
            <div style="font-size:13px;font-weight:800;color:#1F1812;margin-top:2px;">${escapeHtml(stop.name)}</div>
            <div style="font-size:11px;color:#5A4B3E;margin-top:2px;">${escapeHtml(stop.neighborhood)} · ${stop.rating?.toFixed?.(1) || '4.5'}★</div>
            <div style="font-size:11px;font-weight:700;color:#334155;margin-top:4px;">
              ${isFood ? `${formatINR(stop.avgCostForTwo)} for two` : stop.entryFee > 0 ? `Entry: ${formatINR(stop.entryFee)}/person` : 'Free Entry'}
            </div>
          </div>`
        )
        .addTo(group);
    });

    const fitKey = `${city.id}|${effectiveScope}|${routeRequestKey}|${selectedHotel.id}`;
    if (boundsPoints.length > 1) {
      const bounds = L.latLngBounds(boundsPoints);
      lastBoundsRef.current = bounds;
      // Only re-fit viewport when city, day scope, hotel, or route stops actually change
      if (lastFitKeyRef.current !== fitKey) {
        map.fitBounds(bounds, { padding: [46, 46], maxZoom: 15 });
        lastFitKeyRef.current = fitKey;
      }
    } else {
      lastBoundsRef.current = null;
      if (lastFitKeyRef.current !== fitKey) {
        map.setView([selectedHotel.lat, selectedHotel.lng], 13);
        lastFitKeyRef.current = fitKey;
      }
    }
    setTimeout(() => map.invalidateSize(), 60);
  }, [city, selectedHotel, enrichedRoute, optimizeRoute, transportMode, restSpots, showOverlayPins, showFuelStops, filteredFuelStops, effectiveScope, routeRequestKey]);

  const handleRecenter = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (lastBoundsRef.current) {
      map.fitBounds(lastBoundsRef.current, { padding: [46, 46], maxZoom: 15 });
    } else if (selectedHotel) {
      map.setView([selectedHotel.lat, selectedHotel.lng], 13);
    }
  };

  const comfortCount = enrichedRoute?.comfortCount || 0;

  return (
    <div className="space-y-4">
      {/* Controls bar */}
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E5DAC7] shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Route className="w-5 h-5 text-blue-600" />
              Best Route, Ferry, Lift & Rest Planner
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Curvy road paths via <span className="font-semibold text-slate-700">OSRM</span> + automatic{' '}
              <span className="font-semibold text-emerald-700">Dharmashalas, rest halls, ferry jetties & lift hubs</span>
            </p>
          </div>

          {/* 6 Transport mode buttons */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {Object.entries(city.transportRates).map(([modeKey, cfg]) => {
              const Icon = MODE_ICON[modeKey] || Car;
              const active = transportMode === modeKey;
              const activeBg =
                modeKey === 'walk'
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : modeKey === 'ferry'
                  ? 'bg-cyan-600 border-cyan-600 text-white'
                  : modeKey === 'lift'
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-slate-900 border-slate-900 text-white';
              return (
                <button
                  key={modeKey}
                  type="button"
                  onClick={() => onTransportModeChange(modeKey)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all ${
                    active
                      ? activeBg
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {cfg.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Comfort / Dharmashala Preference Strip */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 bg-emerald-50/70 border border-emerald-200/80 rounded-xl px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-emerald-950">
              <input
                type="checkbox"
                checked={preferRestStops}
                onChange={(e) => onPreferRestStopsChange?.(e.target.checked)}
                className="w-4 h-4 accent-emerald-600 rounded"
              />
              <Home className="w-3.5 h-3.5 text-emerald-700" />
              Prefer Dharmashalas & Rest Stops Along Route
            </label>
            {preferRestStops && comfortCount > 0 && (
              <span className="text-[11px] font-bold bg-emerald-600 text-white px-2.5 py-0.5 rounded-full">
                +{comfortCount} rest / access stop{comfortCount > 1 ? 's' : ''} routed
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowOverlayPins((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:text-emerald-950 self-start md:self-auto"
          >
            {showOverlayPins ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            {showOverlayPins ? 'Hide Extra Rest/Ferry/Lift Pins' : 'Show All Rest/Ferry/Lift Pins'}
          </button>
        </div>

        {/* Fuel Stops Filter Strip */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 bg-red-50/70 border border-red-200/80 rounded-xl px-3.5 py-2.5">
          <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-red-950">
            <input
              type="checkbox"
              checked={showFuelStops}
              onChange={(e) => setShowFuelStops(e.target.checked)}
              className="w-4 h-4 accent-red-600 rounded"
            />
            <Fuel className="w-3.5 h-3.5 text-red-600" />
            Show Fuel Stops on Map ({filteredFuelStops.length})
          </label>

          <div className="flex items-center gap-1.5 flex-wrap">
            {['All', 'Petrol', 'Diesel', 'CNG', 'EV'].map((ft) => (
              <button
                key={ft}
                type="button"
                onClick={() => {
                  setFuelFilter(ft);
                  if (!showFuelStops) setShowFuelStops(true);
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all ${
                  fuelFilter === ft && showFuelStops
                    ? 'bg-red-600 text-white border-red-600'
                    : 'bg-white text-slate-700 border-red-200 hover:border-red-400'
                }`}
              >
                {ft}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          {/* Scope pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {days.map((d) => {
              const active = effectiveScope === d.dayNumber;
              return (
                <button
                  key={d.dayNumber}
                  type="button"
                  onClick={() => setScope(d.dayNumber)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border whitespace-nowrap transition-all ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                  }`}
                >
                  Day {d.dayNumber} ({d.stops.length})
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border whitespace-nowrap transition-all ${
                effectiveScope === 'all'
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
              }`}
            >
              All Days ({days.reduce((s, d) => s + d.stops.length, 0)})
            </button>
          </div>

          {/* Optimizer toggle */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOptimizeToggle(!optimizeRoute)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all ${
                optimizeRoute
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-orange-50 text-orange-700 border-orange-300'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {optimizeRoute ? 'TSP Optimized: ON' : 'Original Order (Unoptimized)'}
            </button>
            <button
              type="button"
              onClick={handleRecenter}
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
              title="Fit route to view"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Map + Leg / Rest Directory Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
          {/* Legend & Live Road Geometry status bar */}
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-600">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1">
                <span className="w-4 h-4 rounded-full bg-slate-900 text-white text-[9px] font-extrabold inline-flex items-center justify-center">
                  H
                </span>
                Hotel
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-[#1a73e8] inline-block" />
                Stop
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-orange-500 inline-block" />
                Food
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-4 h-4 rounded-full bg-emerald-600 text-white text-[9px] font-extrabold inline-flex items-center justify-center">
                  D
                </span>
                Dharmashala
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-4 h-4 rounded-full bg-cyan-600 text-white text-[9px] font-extrabold inline-flex items-center justify-center">
                  F
                </span>
                Ferry
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-4 h-4 rounded-full bg-indigo-600 text-white text-[9px] font-extrabold inline-flex items-center justify-center">
                  L
                </span>
                Lift/Ramp
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-4 h-4 rounded-full bg-red-600 text-white text-[9px] inline-flex items-center justify-center">
                  ⛽
                </span>
                Fuel
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {roadData.status === 'loading' && (
                <span className="inline-flex items-center gap-1 bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-full font-bold">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Snapping paths...
                </span>
              )}
              {roadData.status === 'osrm' && (
                <span className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-600" />
                  Live Path (OSRM)
                </span>
              )}
              {roadData.status === 'curved' && (
                <button
                  type="button"
                  onClick={() => setRetryToken((n) => n + 1)}
                  className="inline-flex items-center gap-1 bg-amber-100 hover:bg-amber-200 text-amber-900 px-2.5 py-0.5 rounded-full font-bold transition-colors"
                >
                  <RefreshCw className="w-3 h-3" />
                  Curved Fallback · Retry
                </button>
              )}
            </div>
          </div>

          <div ref={mapContainerRef} className="w-full h-[450px] lg:h-[540px]" />
        </div>

        {/* Right Sidebar: Route Legs vs Dharmashalas/Ferry/Lift Directory */}
        <aside className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 flex flex-col max-h-[585px]">
          <div className="grid grid-cols-3 gap-2 pb-3 border-b border-slate-100">
            <div className="bg-slate-50 rounded-xl p-2 text-center border border-slate-100">
              <div className="text-[10px] font-bold uppercase text-slate-400">
                {enrichedRoute?.usingOsrm ? 'Path Dist' : 'Distance'}
              </div>
              <div className="text-sm font-extrabold text-slate-900 tabular-nums mt-0.5">
                {enrichedRoute ? formatDistance(enrichedRoute.totalRoadKm) : '0 km'}
              </div>
            </div>
            <div className="bg-slate-50 rounded-xl p-2 text-center border border-slate-100">
              <div className="text-[10px] font-bold uppercase text-slate-400">Est. ETA</div>
              <div className="text-sm font-extrabold text-blue-700 tabular-nums mt-0.5">
                {enrichedRoute ? formatDuration(enrichedRoute.totalTravelMins) : '0 min'}
              </div>
            </div>
            <div className="bg-slate-50 rounded-xl p-2 text-center border border-slate-100">
              <div className="text-[10px] font-bold uppercase text-slate-400">Est. Fare</div>
              <div className="text-sm font-extrabold text-sky-700 tabular-nums mt-0.5">
                {enrichedRoute ? formatINR(enrichedRoute.estimatedFare) : '₹0'}
              </div>
            </div>
          </div>

          {/* Sidebar mini tabs */}
          <div className="grid grid-cols-3 gap-1 mt-3 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setSidebarTab('legs')}
              className={`py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                sidebarTab === 'legs'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Legs ({enrichedRoute?.legs.length || 0})
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab('rest')}
              className={`py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                sidebarTab === 'rest'
                  ? 'bg-white text-emerald-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Rest ({restSpots.length})
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab('fuel')}
              className={`py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                sidebarTab === 'fuel'
                  ? 'bg-white text-red-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Fuel ({filteredFuelStops.length})
            </button>
          </div>

          {sidebarTab === 'legs' ? (
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 mt-3">
              {enrichedRoute && enrichedRoute.legs.length > 0 ? (
                enrichedRoute.legs.map((leg) => {
                  const toComfort = leg.to?.isComfortStop;
                  const comfortMeta = toComfort ? REST_KIND_META[leg.to.kind] : null;
                  return (
                    <div
                      key={leg.index}
                      className={`rounded-xl border p-2.5 text-xs space-y-1.5 ${
                        leg.isFerryLeg
                          ? 'border-cyan-200 bg-cyan-50/70'
                          : toComfort
                          ? 'border-emerald-200 bg-emerald-50/70'
                          : leg.isReturnLeg
                          ? 'border-slate-200/70 bg-slate-100/70'
                          : 'border-slate-200/80 bg-slate-50/70'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold text-slate-800">
                        <span
                          className={`text-[10px] font-extrabold text-white px-1.5 py-0.5 rounded shrink-0 ${
                            leg.isFerryLeg
                              ? 'bg-cyan-600'
                              : toComfort
                              ? 'bg-emerald-600'
                              : leg.isReturnLeg
                              ? 'bg-slate-600'
                              : 'bg-[#1a73e8]'
                          }`}
                        >
                          L{leg.index}
                        </span>
                        <span className="truncate">{leg.from.name}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{leg.to.name}</span>
                      </div>

                      {toComfort && comfortMeta && (
                        <div className="flex items-center justify-between gap-2 text-[10px]">
                          <span className={`font-bold border px-1.5 py-0.5 rounded-full ${comfortMeta.badgeClass}`}>
                            {comfortMeta.label} break
                          </span>
                          <span className="font-semibold text-emerald-700 truncate">{leg.to.costLabel}</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[11px] text-slate-600 pl-0.5">
                        <span className="font-bold text-blue-700 tabular-nums">
                          {leg.isFerryLeg ? '⛴ ' : ''}
                          {formatDistance(leg.roadKm)}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {formatDuration(leg.travelMins)}
                        </span>
                        <span className="inline-flex items-center gap-0.5 font-semibold text-slate-700 tabular-nums">
                          <IndianRupee className="w-3 h-3 text-slate-400" />
                          {leg.legFare.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-xs text-slate-500 text-center py-8">
                  Add stops to your itinerary to calculate an optimized route loop.
                </div>
              )}
            </div>
          ) : sidebarTab === 'rest' ? (
            <div className="flex-1 flex flex-col min-h-0 mt-3">
              {/* Filter chips */}
              <div className="flex gap-1 overflow-x-auto no-scrollbar pb-2">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'dharmashala', label: 'Dharmashalas' },
                  { id: 'rest_shelter', label: 'Shelters' },
                  { id: 'ferry_jetty', label: 'Ferries' },
                  { id: 'lift_access', label: 'Lifts' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setRestFilter(f.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap ${
                      restFilter === f.id
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {filteredRestSpots.map((spot) => {
                  const meta = REST_KIND_META[spot.kind] || REST_KIND_META.rest_shelter;
                  return (
                    <div
                      key={spot.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className={`inline-block text-[10px] font-bold border px-1.5 py-0.5 rounded-full ${meta.badgeClass}`}>
                            {meta.label}
                          </span>
                          <div className="font-extrabold text-slate-900 mt-1">{spot.name}</div>
                          <div className="text-[11px] text-slate-500">
                            {spot.neighborhood} · {formatDistance(spot.distFromHotel)} from stay
                          </div>
                        </div>
                      </div>
                      <div className="text-[11px] font-bold text-emerald-700 mt-1">
                        {spot.costLabel}
                      </div>
                      <div className="text-[11px] text-slate-600 mt-1">{spot.note}</div>
                      <AmenityChips spot={spot} />
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 mt-3">
              {filteredFuelStops.length === 0 ? (
                <div className="text-xs text-slate-500 text-center py-8">
                  No fuel stations offer <strong>{fuelFilter}</strong> here. Try selecting <strong>All</strong>.
                </div>
              ) : (
                filteredFuelStops.map((fs) => (
                  <div
                    key={fs.id}
                    className="rounded-xl border border-red-200/80 bg-red-50/40 p-2.5 text-xs space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-red-700 bg-red-100 px-1.5 py-0.5 rounded">
                          {fs.brand} · {fs.open24x7 ? '24×7' : fs.hours || 'Open'}
                        </span>
                        <div className="font-extrabold text-slate-900 mt-1">{fs.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {fs.neighborhood} · {formatDistance(fs.distFromHotel)} from stay
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                      {fs.petrolPrice && (
                        <span className="bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-800 tabular-nums">
                          Petrol ₹{fs.petrolPrice}
                        </span>
                      )}
                      {fs.dieselPrice && (
                        <span className="bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-800 tabular-nums">
                          Diesel ₹{fs.dieselPrice}
                        </span>
                      )}
                      {fs.cngPrice && (
                        <span className="bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded text-emerald-800 tabular-nums">
                          CNG ₹{fs.cngPrice}
                        </span>
                      )}
                      {fs.evPrice && (
                        <span className="bg-sky-50 border border-sky-200 px-1.5 py-0.5 rounded text-sky-800 tabular-nums">
                          EV ₹{fs.evPrice}/kWh
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[10px] text-slate-600 truncate">
                        {fs.queueStatus}{fs.hasAirCheck ? ' · Air' : ''}{fs.hasRestroom ? ' · WC' : ''}
                      </span>
                      {onQuickLogExpense && (
                        <button
                          type="button"
                          onClick={() =>
                            onQuickLogExpense({
                              category: 'fuel',
                              title: fs.name,
                              fuelType:
                                fuelFilter !== 'All' && (fs.fuelTypes || []).includes(fuelFilter)
                                  ? fuelFilter
                                  : 'Petrol',
                              pricePerUnit:
                                fuelFilter === 'Diesel'
                                  ? fs.dieselPrice
                                  : fuelFilter === 'CNG'
                                  ? fs.cngPrice
                                  : fuelFilter === 'EV'
                                  ? fs.evPrice
                                  : fs.petrolPrice,
                              notes: `${fs.brand} · ${fs.neighborhood}`,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold shrink-0"
                        >
                          <NotebookPen className="w-3 h-3" /> Log Refill
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
