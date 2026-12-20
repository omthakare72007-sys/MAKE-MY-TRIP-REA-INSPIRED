import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import { dataService } from './data/dataService';
import { TRIP_TYPES } from './data/indiaLocations';
import { rankHotels, rankRestaurants } from './utils/geo';
import { generateItinerary, toItineraryStop } from './utils/itineraryGenerator';
import { calculateBudget } from './utils/budgetCalculator';
import Header from './components/Header';
import CultureFrame from './components/CultureFrame';
import CulturalShowcase from './components/CulturalShowcase';
import TripHeroControls from './components/TripHeroControls';
import OverviewStrip from './components/OverviewStrip';
import TabNav from './components/TabNav';
import ItineraryPanel from './components/ItineraryPanel';
import TrendingPanel from './components/TrendingPanel';
import HotelsPanel from './components/HotelsPanel';
import FoodPanel from './components/FoodPanel';
import RouteMapPanel from './components/RouteMapPanel';
import BudgetPanel from './components/BudgetPanel';
import TripNotepadPanel from './components/TripNotepadPanel';

const NOTEPAD_STORAGE_KEY = 'safarplan_notepad_v1';

function loadNotepadStore() {
  try {
    const raw = window.localStorage.getItem(NOTEPAD_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function buildCityPlan(destMetaOrId, durationDays, interests) {
  const bundle = dataService.getCityBundle(destMetaOrId);
  const { city, hotels, restaurants, attractions } = bundle;
  const defaultHub = city.hubs[0];
  const ranked = rankHotels(hotels, defaultHub);
  const topHotel = ranked[0] || null;
  const days = generateItinerary({
    attractions,
    restaurants,
    durationDays,
    interests,
    hotel: topHotel,
  });
  return {
    bundle,
    hubId: defaultHub.id,
    selectedHotelId: topHotel?.id || null,
    targetBudget: city.defaultBudget,
    days,
  };
}

export default function App() {
  const featuredCities = dataService.listCities();
  const [destRef, setDestRef] = useState('pune');
  const [tripType, setTripType] = useState('heritage');
  const [durationDays, setDurationDays] = useState(3);
  const [nights, setNights] = useState(2);
  const [guests, setGuests] = useState(2);
  const [rooms, setRooms] = useState(1);
  const [interests, setInterests] = useState(['heritage', 'food']);
  const [mealTier, setMealTier] = useState('standard');
  const [transportMode, setTransportMode] = useState('cab');
  const [preferRestStops, setPreferRestStops] = useState(false);
  const [optimizeRoute, setOptimizeRoute] = useState(true);
  const [includeTransfers, setIncludeTransfers] = useState(true);
  const [activeTab, setActiveTab] = useState('plan');
  const [mapScope, setMapScope] = useState(1);
  const [toast, setToast] = useState(null);
  const [notepadStore, setNotepadStore] = useState(() => loadNotepadStore());
  const [notepadPrefill, setNotepadPrefill] = useState(null);

  const initial = useMemo(() => buildCityPlan('pune', 3, ['heritage', 'food']), []);
  const [hubId, setHubId] = useState(initial.hubId);
  const [selectedHotelId, setSelectedHotelId] = useState(initial.selectedHotelId);
  const [targetBudget, setTargetBudget] = useState(initial.targetBudget);
  const [days, setDays] = useState(initial.days);

  const toastTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (message) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  };

  const bundle = useMemo(() => dataService.getCityBundle(destRef), [destRef]);
  const {
    city,
    hotels: rawHotels,
    restaurants: rawRestaurants,
    attractions: rawAttractions,
    restSpots: rawRestSpots,
    fuelStops: rawFuelStops = [],
    foodGuide,
  } = bundle;

  const currentNotepad = notepadStore[city.id] || { entries: [], scratchpad: '' };
  const scheduledRefIds = useMemo(
    () => new Set(days.flatMap((d) => d.stops.map((s) => s.refId))),
    [days]
  );

  const persistNotepad = (updater) => {
    setNotepadStore((prev) => {
      const prevCity = prev[city.id] || { entries: [], scratchpad: '' };
      const next = { ...prev, [city.id]: updater(prevCity) };
      try {
        window.localStorage.setItem(NOTEPAD_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors cleanly
      }
      return next;
    });
  };

  const handleAddNotepadEntry = (entry) => {
    persistNotepad((c) => ({ ...c, entries: [entry, ...c.entries] }));
    showToast(`Logged "${entry.title}" in Trip Notepad`);
  };

  const handleDeleteNotepadEntry = (entryId) => {
    persistNotepad((c) => ({ ...c, entries: c.entries.filter((e) => e.id !== entryId) }));
    showToast('Removed notepad entry');
  };

  const handleClearNotepadEntries = () => {
    persistNotepad((c) => ({ ...c, entries: [] }));
    showToast(`Cleared ${city.name} expense log`);
  };

  const handleScratchpadChange = (text) => {
    persistNotepad((c) => ({ ...c, scratchpad: text }));
  };

  const handleQuickLogExpense = (prefillObj) => {
    setNotepadPrefill(prefillObj);
    setActiveTab('notepad');
    showToast(`Opened Trip Notepad for "${prefillObj.title || prefillObj.category}"`);
  };

  const activeHub = city.hubs.find((h) => h.id === hubId) || city.hubs[0];

  const rankedHotels = useMemo(() => rankHotels(rawHotels, activeHub), [rawHotels, activeHub]);
  const selectedHotel = useMemo(
    () => rankedHotels.find((h) => h.id === selectedHotelId) || rankedHotels[0] || null,
    [rankedHotels, selectedHotelId]
  );

  const rankedRestaurants = useMemo(
    () => rankRestaurants(rawRestaurants, selectedHotel || activeHub),
    [rawRestaurants, selectedHotel, activeHub]
  );

  const budgetSummary = useMemo(
    () =>
      calculateBudget({
        city,
        hotel: selectedHotel,
        days,
        nights,
        guests,
        rooms,
        mealTier,
        transportMode,
        optimizeRoute,
        targetBudget,
        includeTransfers,
        hotelsCatalog: rawHotels,
      }),
    [
      city,
      selectedHotel,
      days,
      nights,
      guests,
      rooms,
      mealTier,
      transportMode,
      optimizeRoute,
      targetBudget,
      includeTransfers,
      rawHotels,
    ]
  );

  const totalStops = days.reduce((sum, d) => sum + d.stops.length, 0);
  const totalFoodStops = days.reduce(
    (sum, d) => sum + d.stops.filter((s) => s.type === 'food').length,
    0
  );
  const addedFoodIds = useMemo(
    () => new Set(days.flatMap((d) => d.stops.filter((s) => s.type === 'food').map((s) => s.refId))),
    [days]
  );

  const handleSelectDestination = (destMetaOrId) => {
    const nextId = typeof destMetaOrId === 'string' ? destMetaOrId : destMetaOrId?.id;
    const isSameCoords =
      typeof destMetaOrId === 'object' &&
      Number.isFinite(destMetaOrId?.lat) &&
      Number.isFinite(destMetaOrId?.lng) &&
      Math.abs(destMetaOrId.lat - city.center.lat) < 0.01 &&
      Math.abs(destMetaOrId.lng - city.center.lng) < 0.01;
    if (nextId === city.id && (typeof destMetaOrId === 'string' || isSameCoords)) {
      return;
    }
    const next = buildCityPlan(destMetaOrId, durationDays, interests);
    setDestRef(destMetaOrId);
    setHubId(next.hubId);
    setSelectedHotelId(next.selectedHotelId);
    setTargetBudget(next.targetBudget);
    setDays(next.days);
    setNights(Math.max(0, durationDays - 1));
    setNotepadPrefill(null);
    setMapScope(1);
    const dishHint = next.bundle.foodGuide?.dishes?.[0]?.name;
    showToast(
      dishHint
        ? `${next.bundle.city.name} loaded · Try ${dishHint}`
        : `Switched destination to ${next.bundle.city.name}`
    );
  };

  const handleTripTypeChange = (nextTypeId) => {
    const meta = TRIP_TYPES.find((t) => t.id === nextTypeId);
    if (!meta) return;
    setTripType(nextTypeId);
    setInterests(meta.defaultInterests);

    if (meta.preferRest) {
      setPreferRestStops(true);
    }
    if (meta.suggestedMode) {
      setTransportMode(meta.suggestedMode);
    }

    const regenerated = generateItinerary({
      attractions: rawAttractions,
      restaurants: rawRestaurants,
      durationDays,
      interests: meta.defaultInterests,
      hotel: selectedHotel,
    });
    setDays(regenerated);

    const bestDish = foodGuide?.dishes?.find((d) => (d.tags || []).includes(nextTypeId));
    showToast(
      bestDish
        ? `${meta.emoji} ${meta.label} plan ready · Must try: ${bestDish.name}`
        : `${meta.emoji} Switched to ${meta.label} trip`
    );
  };

  const handleGuestsChange = (nextGuests) => {
    setGuests(nextGuests);
    setRooms(Math.max(1, Math.ceil(nextGuests / 2)));
  };

  const handleDurationChange = (nextDuration, explicitNights) => {
    const nextNights =
      Number.isFinite(explicitNights) && explicitNights >= 0
        ? explicitNights
        : Math.max(0, nextDuration - 1);
    setDurationDays(nextDuration);
    setNights(nextNights);
    const regenerated = generateItinerary({
      attractions: rawAttractions,
      restaurants: rawRestaurants,
      durationDays: nextDuration,
      interests,
      hotel: selectedHotel,
    });
    setDays(regenerated);
    setMapScope(1);
    showToast(
      `Fixed plan: ${nextDuration} day${nextDuration > 1 ? 's' : ''} / ${nextNights} night${nextNights === 1 ? '' : 's'}`
    );
  };

  const handleNightsChange = (nextNights) => {
    setNights(nextNights);
    showToast(`Stay updated to ${nextNights} night${nextNights === 1 ? '' : 's'}`);
  };

  const handleToggleInterest = (interestId) => {
    setInterests((prev) => {
      if (prev.includes(interestId)) {
        return prev.length === 1 ? prev : prev.filter((id) => id !== interestId);
      }
      return [...prev, interestId];
    });
  };

  const handleRegenerate = () => {
    const regenerated = generateItinerary({
      attractions: rawAttractions,
      restaurants: rawRestaurants,
      durationDays,
      interests,
      hotel: selectedHotel,
    });
    setDays(regenerated);
    setActiveTab('plan');
    showToast(`Generated fresh ${durationDays}-day ${city.name} plan`);
  };

  const handleSelectHotel = (hotelId) => {
    const hotel = rankedHotels.find((h) => h.id === hotelId);
    setSelectedHotelId(hotelId);
    if (hotel) {
      showToast(`Selected ${hotel.name} — routes & budget updated`);
    }
  };

  const handleAddStop = (dayNumber, item, type) => {
    const stop = toItineraryStop(item, type);
    setDays((prev) =>
      prev.map((d) =>
        d.dayNumber === dayNumber ? { ...d, stops: [...d.stops, stop] } : d
      )
    );
    showToast(`Added ${item.name} to Day ${dayNumber}`);
  };

  const handleRemoveStop = (dayNumber, uid) => {
    setDays((prev) =>
      prev.map((d) =>
        d.dayNumber === dayNumber
          ? { ...d, stops: d.stops.filter((s) => s.uid !== uid) }
          : d
      )
    );
    showToast(`Removed stop from Day ${dayNumber}`);
  };

  const handleMoveStop = (dayNumber, index, delta) => {
    setDays((prev) =>
      prev.map((d) => {
        if (d.dayNumber !== dayNumber) return d;
        const target = index + delta;
        if (target < 0 || target >= d.stops.length) return d;
        const copy = [...d.stops];
        const [moved] = copy.splice(index, 1);
        copy.splice(target, 0, moved);
        return { ...d, stops: copy };
      })
    );
  };

  const handleTransportModeChange = (nextMode) => {
    setTransportMode(nextMode);
    if (nextMode === 'walk' || nextMode === 'ferry' || nextMode === 'lift') {
      setPreferRestStops(true);
      const label =
        nextMode === 'walk'
          ? 'Walking mode: preferring Dharmashalas & rest shelters'
          : nextMode === 'ferry'
          ? 'Ferry mode: highlighting river/boat jetties & rest spots'
          : 'Lift & Step-Free mode: preferring lifts, ramps & rest halls';
      showToast(label);
    }
  };

  const handleViewDayOnMap = (dayNumber) => {
    setMapScope(dayNumber);
    setActiveTab('route');
  };

  return (
    <CultureFrame>
      <Header
        cities={featuredCities}
        selectedCityId={city.id}
        currentCityName={city.name}
        onSelectCity={handleSelectDestination}
        budgetSummary={budgetSummary}
        onOpenBudget={() => setActiveTab('budget')}
      />

      <TripHeroControls
        city={city}
        onSelectDestination={handleSelectDestination}
        tripType={tripType}
        onTripTypeChange={handleTripTypeChange}
        hubId={activeHub.id}
        onHubChange={setHubId}
        durationDays={durationDays}
        nights={nights}
        onDurationChange={handleDurationChange}
        guests={guests}
        onGuestsChange={handleGuestsChange}
        targetBudget={targetBudget}
        onTargetBudgetChange={setTargetBudget}
        interests={interests}
        onToggleInterest={handleToggleInterest}
        onRegenerate={handleRegenerate}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pb-14">
        <OverviewStrip
          selectedHotel={selectedHotel}
          totalStops={totalStops}
          totalFoodStops={totalFoodStops}
          budgetSummary={budgetSummary}
          targetBudget={targetBudget}
          onSelectTab={setActiveTab}
        />

        <TabNav
          activeTab={activeTab}
          onChange={setActiveTab}
          overBudget={budgetSummary.isOverBudget}
          hotelCount={rankedHotels.length}
          foodCount={rankedRestaurants.length}
          notepadCount={currentNotepad.entries.length}
        />

        <div key={activeTab} className="mt-5 safar-panel-enter">
          {activeTab === 'plan' && (
            <ItineraryPanel
              city={city}
              foodGuide={foodGuide}
              days={days}
              selectedHotel={selectedHotel}
              attractions={rawAttractions}
              restaurants={rawRestaurants}
              transportMode={transportMode}
              optimizeRoute={optimizeRoute}
              onRemoveStop={handleRemoveStop}
              onMoveStop={handleMoveStop}
              onAddStop={handleAddStop}
              onRegenerate={handleRegenerate}
              onViewDayOnMap={handleViewDayOnMap}
              onOpenFoodTab={() => setActiveTab('food')}
            />
          )}

          {activeTab === 'trending' && (
            <TrendingPanel
              key={city.id}
              cityName={city.name}
              attractions={rawAttractions}
              restaurants={rawRestaurants}
              days={days}
              scheduledRefIds={scheduledRefIds}
              onAddToPlan={handleAddStop}
              onOpenMap={() => setActiveTab('route')}
              onQuickLogExpense={handleQuickLogExpense}
            />
          )}

          {activeTab === 'hotels' && (
            <HotelsPanel
              key={city.id}
              rankedHotels={rankedHotels}
              selectedHotelId={selectedHotel?.id}
              onSelectHotel={handleSelectHotel}
              hubName={activeHub.name}
              nights={budgetSummary.nights}
              rooms={rooms}
            />
          )}

          {activeTab === 'food' && (
            <FoodPanel
              key={city.id}
              cityName={city.name}
              foodGuide={foodGuide}
              tripType={tripType}
              rankedRestaurants={rankedRestaurants}
              selectedHotelName={selectedHotel?.name || activeHub.name}
              days={days}
              addedFoodIds={addedFoodIds}
              onAddFoodToDay={(rest, dayNum) => handleAddStop(dayNum, rest, 'food')}
            />
          )}

          {activeTab === 'route' && (
            <RouteMapPanel
              city={city}
              days={days}
              selectedHotel={selectedHotel}
              restSpots={rawRestSpots}
              fuelStops={rawFuelStops}
              transportMode={transportMode}
              onTransportModeChange={handleTransportModeChange}
              preferRestStops={preferRestStops}
              onPreferRestStopsChange={setPreferRestStops}
              optimizeRoute={optimizeRoute}
              onOptimizeToggle={setOptimizeRoute}
              onQuickLogExpense={handleQuickLogExpense}
              initialScope={mapScope}
            />
          )}

          {activeTab === 'budget' && (
            <BudgetPanel
              city={city}
              budgetSummary={budgetSummary}
              targetBudget={targetBudget}
              onTargetBudgetChange={setTargetBudget}
              mealTier={mealTier}
              onMealTierChange={setMealTier}
              transportMode={transportMode}
              onTransportModeChange={handleTransportModeChange}
              rooms={rooms}
              onRoomsChange={setRooms}
              includeTransfers={includeTransfers}
              onIncludeTransfersChange={setIncludeTransfers}
              guests={guests}
              daysCount={days.length}
              nights={nights}
              onDaysChange={(d) => handleDurationChange(d)}
              onNightsChange={handleNightsChange}
              onApplyPreset={(d, n) => handleDurationChange(d, n)}
            />
          )}

          {activeTab === 'notepad' && (
            <TripNotepadPanel
              key={city.id}
              cityId={city.id}
              cityName={city.name}
              targetBudget={targetBudget}
              days={days}
              entries={currentNotepad.entries}
              scratchpad={currentNotepad.scratchpad}
              prefill={notepadPrefill}
              onClearPrefill={() => setNotepadPrefill(null)}
              onAddEntry={handleAddNotepadEntry}
              onDeleteEntry={handleDeleteNotepadEntry}
              onClearAllEntries={handleClearNotepadEntries}
              onScratchpadChange={handleScratchpadChange}
            />
          )}
        </div>

        {/* Living Culture & Art Atlas — fills bottom width gracefully with custom artwork & real heritage facts */}
        <CulturalShowcase
          city={city}
          foodGuide={foodGuide}
          onOpenFood={() => setActiveTab('food')}
          onOpenRoute={() => setActiveTab('route')}
          onOpenTrending={() => setActiveTab('trending')}
        />
      </main>

      <footer className="border-t border-[#C89B3C]/40 bg-[#1A233A] text-[#E7DAC3] mt-auto">
        <div className="heritage-arch-border -mt-[10px] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <Info className="w-4 h-4 text-[#E8C273] shrink-0" />
            <span>
              <strong className="font-heritage text-[#FFF8EA] tracking-wide">SafarPlan Heritage</strong> · Local India mock catalog + OpenStreetMap geocoding via{' '}
              <code className="bg-white/10 px-1.5 py-0.5 rounded text-[#F4DFAD]">
                src/data/dataService.js
              </code>
              .
            </span>
          </div>
          <div className="text-[#B8A586] shrink-0 tracking-wide">
            Map &copy; OpenStreetMap · Roads &copy; OSRM · Crafted for Indian Heritage Travel
          </div>
        </div>
      </footer>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#1A233A] text-[#FFF8EA] text-xs font-bold px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 border border-[#C89B3C]/70 safar-panel-enter">
          <CheckCircle2 className="w-4 h-4 text-[#7CE2C6] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </CultureFrame>
  );
}
