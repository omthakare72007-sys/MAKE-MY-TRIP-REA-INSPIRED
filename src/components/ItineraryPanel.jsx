import { useState } from 'react';
import {
  Sparkles,
  Trash2,
  Plus,
  UtensilsCrossed,
  Landmark,
  Clock,
  Ticket,
  ArrowUp,
  ArrowDown,
  Map as MapIcon,
  Star,
} from 'lucide-react';
import { formatDistance, formatDuration, formatINR } from '../utils/geo';
import { buildOptimizedRoute } from '../utils/routeOptimizer';

const SLOT_BADGE = {
  morning: 'bg-amber-100 text-amber-800',
  breakfast: 'bg-amber-100 text-amber-800',
  afternoon: 'bg-sky-100 text-sky-800',
  lunch: 'bg-orange-100 text-orange-800',
  snacks: 'bg-yellow-100 text-yellow-800',
  evening: 'bg-indigo-100 text-indigo-800',
  dinner: 'bg-rose-100 text-rose-800',
  night: 'bg-purple-100 text-purple-800',
  nightlife: 'bg-purple-100 text-purple-800',
};

export default function ItineraryPanel({
  city,
  foodGuide,
  days,
  selectedHotel,
  attractions,
  restaurants,
  transportMode,
  optimizeRoute,
  onRemoveStop,
  onMoveStop,
  onAddStop,
  onRegenerate,
  onViewDayOnMap,
  onOpenFoodTab,
}) {
  const [activeDay, setActiveDay] = useState(1);
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [pickerType, setPickerType] = useState('attraction');

  const safeDayNum = Math.min(activeDay, Math.max(1, days.length));
  const currentDay = days.find((d) => d.dayNumber === safeDayNum) || days[0];
  const rate = city.transportRates[transportMode] || city.transportRates.cab;

  const dayRoute = currentDay && selectedHotel
    ? buildOptimizedRoute(selectedHotel, currentDay.stops, rate, {
        optimize: optimizeRoute,
        returnToStart: true,
      })
    : null;

  const scheduledRefIds = new Set(days.flatMap((d) => d.stops.map((s) => s.refId)));

  const availableAttractions = attractions.filter((a) => !scheduledRefIds.has(a.id));
  const availableRestaurants = restaurants.filter((r) => !scheduledRefIds.has(r.id));

  if (!currentDay) return null;

  return (
    <div className="space-y-4">
      {/* Day selector & header */}
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E5DAC7] shadow-sm p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Suggested {days.length}-Day {city.name} Travel Plan
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Spatially grouped to reduce zig-zag travel. Add, remove, or reorder stops anytime.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onViewDayOnMap(currentDay.dayNumber)}
              className="px-3.5 py-2 rounded-xl bg-teal-50 text-teal-700 border border-teal-200 hover:bg-teal-100 text-xs font-bold flex items-center gap-1.5"
            >
              <MapIcon className="w-3.5 h-3.5" />
              View Day {currentDay.dayNumber} Map
            </button>
            <button
              type="button"
              onClick={onRegenerate}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Regenerate
            </button>
          </div>
        </div>

        {/* Day pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar mt-4 pt-3 border-t border-slate-100">
          {days.map((d) => {
            const active = d.dayNumber === currentDay.dayNumber;
            return (
              <button
                key={d.dayNumber}
                type="button"
                onClick={() => setActiveDay(d.dayNumber)}
                className={`px-4 py-2.5 rounded-xl border text-left transition-all shrink-0 min-w-[140px] ${
                  active
                    ? 'bg-sky-600 text-white border-sky-600 shadow-md shadow-sky-200'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300'
                }`}
              >
                <div className="text-[11px] font-bold uppercase tracking-wider opacity-85">
                  Day {d.dayNumber} · {d.stops.length} stops
                </div>
                <div className="text-xs font-extrabold truncate mt-0.5">{d.title}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Day Timeline + Quick Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <div className="lg:col-span-2 space-y-3">
          {/* Anchor hotel start note */}
          {selectedHotel && (
            <div className="bg-sky-50 border border-sky-200/80 rounded-xl px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
              <div className="font-semibold text-sky-900">
                <span className="font-extrabold">Start / End Anchor:</span> {selectedHotel.name} ({selectedHotel.neighborhood})
              </div>
              {dayRoute && (
                <div className="text-sky-700 font-bold shrink-0 tabular-nums">
                  {formatDistance(dayRoute.totalRoadKm)} · {formatDuration(dayRoute.totalTravelMins)}
                </div>
              )}
            </div>
          )}

          {currentDay.stops.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center">
              <p className="text-sm font-bold text-slate-700">No stops on Day {currentDay.dayNumber} yet.</p>
              <p className="text-xs text-slate-500 mt-1">Add an attraction or restaurant below to build your day.</p>
            </div>
          ) : (
            currentDay.stops.map((stop, idx) => {
              const isFood = stop.type === 'food';
              return (
                <div
                  key={stop.uid}
                  className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 flex gap-3.5 items-start hover:border-sky-300 transition-colors"
                >
                  {/* Step indicator */}
                  <div className="flex flex-col items-center shrink-0">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center text-white font-extrabold text-sm shadow-sm ${
                        isFood ? 'bg-orange-500' : 'bg-sky-600'
                      }`}
                    >
                      {idx + 1}
                    </div>
                    {idx < currentDay.stops.length - 1 && (
                      <div className="w-0.5 h-6 bg-slate-200 mt-1.5" />
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                              SLOT_BADGE[stop.slot] || 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {stop.slot}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            {isFood ? (
                              <>
                                <UtensilsCrossed className="w-3 h-3 text-orange-500" /> Dining
                              </>
                            ) : (
                              <>
                                <Landmark className="w-3 h-3 text-sky-600" /> Attraction
                              </>
                            )}
                          </span>
                          {stop.rating && (
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-emerald-700">
                              <Star className="w-3 h-3 fill-emerald-600 text-emerald-600" />
                              {stop.rating.toFixed(1)}
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm sm:text-base font-extrabold text-slate-900 mt-1">
                          {stop.name}
                        </h3>
                        <div className="text-xs text-slate-500">{stop.neighborhood}</div>
                      </div>

                      {/* Controls */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => onMoveStop(currentDay.dayNumber, idx, -1)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-30"
                          title="Move earlier"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === currentDay.stops.length - 1}
                          onClick={() => onMoveStop(currentDay.dayNumber, idx, 1)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-30"
                          title="Move later"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveStop(currentDay.dayNumber, stop.uid)}
                          className="p-1.5 rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50"
                          title="Remove stop"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {stop.description && (
                      <p className="text-xs text-slate-600 mt-2">{stop.description}</p>
                    )}
                    {stop.mustTry && (
                      <p className="text-xs text-orange-700 bg-orange-50 rounded-lg px-2.5 py-1.5 mt-2 border border-orange-100">
                        <span className="font-bold">Must try:</span> {stop.mustTry}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 mt-2.5 text-[11px] font-semibold text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        ~{formatDuration(stop.durationMins)}
                      </span>
                      {isFood ? (
                        <span className="text-orange-700 tabular-nums">
                          {formatINR(stop.avgCostForTwo)} for two
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-violet-700 tabular-nums">
                          <Ticket className="w-3.5 h-3.5" />
                          {stop.entryFee > 0 ? `${formatINR(stop.entryFee)} / person` : 'Free entry'}
                        </span>
                      )}
                      {stop.tip && (
                        <span className="text-slate-500 italic">Tip: {stop.tip}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {/* Add stop button / inline catalog picker */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4">
            <button
              type="button"
              onClick={() => setShowAddPicker((prev) => !prev)}
              className="w-full py-2.5 rounded-xl border border-dashed border-sky-400 bg-sky-50/70 hover:bg-sky-50 text-sky-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              {showAddPicker ? 'Close Stop Picker' : `Add Attraction or Food Stop to Day ${currentDay.dayNumber}`}
            </button>

            {showAddPicker && (
              <div className="mt-4 space-y-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPickerType('attraction')}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold border ${
                      pickerType === 'attraction'
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    Attractions ({availableAttractions.length} left)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPickerType('food')}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold border ${
                      pickerType === 'food'
                        ? 'bg-orange-500 text-white border-orange-500'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    Restaurants ({availableRestaurants.length} left)
                  </button>
                </div>

                <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                  {(pickerType === 'attraction' ? availableAttractions : availableRestaurants).map(
                    (item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 hover:border-sky-300 bg-slate-50/60"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">{item.name}</div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {item.neighborhood} · {item.rating}★ ·{' '}
                            {pickerType === 'attraction'
                              ? item.entryFee > 0
                                ? formatINR(item.entryFee)
                                : 'Free'
                              : `${formatINR(item.avgCostForTwo)} for 2`}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAddStop(currentDay.dayNumber, item, pickerType)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold text-white shrink-0 ${
                            pickerType === 'attraction'
                              ? 'bg-sky-600 hover:bg-sky-700'
                              : 'bg-orange-500 hover:bg-orange-600'
                          }`}
                        >
                          + Add
                        </button>
                      </div>
                    )
                  )}
                  {(pickerType === 'attraction' ? availableAttractions : availableRestaurants)
                    .length === 0 && (
                    <div className="text-xs text-slate-500 text-center py-4">
                      Every {pickerType} in {city.name} is already in your itinerary!
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Side Day Summary */}
        <aside className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 space-y-4 lg:sticky lg:top-20">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Day {currentDay.dayNumber} Snapshot
            </div>
            <h3 className="text-base font-extrabold text-slate-900 mt-0.5">{currentDay.title}</h3>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <div className="text-[10px] font-bold uppercase text-slate-400">Total Stops</div>
              <div className="text-lg font-extrabold text-slate-900 tabular-nums">
                {currentDay.stops.length}
              </div>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <div className="text-[10px] font-bold uppercase text-slate-400">Est. Route</div>
              <div className="text-lg font-extrabold text-teal-700 tabular-nums">
                {dayRoute ? formatDistance(dayRoute.totalRoadKm) : '0 km'}
              </div>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <div className="text-[10px] font-bold uppercase text-slate-400">Travel Time</div>
              <div className="text-sm font-extrabold text-slate-800 tabular-nums mt-0.5">
                {dayRoute ? formatDuration(dayRoute.totalTravelMins) : '0 min'}
              </div>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <div className="text-[10px] font-bold uppercase text-slate-400">Est. Ride Fare</div>
              <div className="text-sm font-extrabold text-sky-700 tabular-nums mt-0.5">
                {dayRoute ? formatINR(dayRoute.estimatedFare) : '₹0'}
              </div>
            </div>
          </div>

          {dayRoute && dayRoute.savedKm > 0.2 && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-800">
              <span className="font-extrabold">Route Optimizer Active:</span> Saves{' '}
              <span className="font-bold">{formatDistance(dayRoute.savedKm)}</span> ({dayRoute.savedPct}%) vs
              unoptimized stop order.
            </div>
          )}

          {foodGuide && (
            <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-orange-200 rounded-xl p-3.5 space-y-2">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-orange-700 flex items-center gap-1.5">
                <UtensilsCrossed className="w-3.5 h-3.5" />
                Famous Food & Specialty
              </div>
              <ul className="space-y-1.5">
                {(foodGuide.dishes || []).slice(0, 3).map((d) => (
                  <li key={d.name} className="text-xs text-slate-800">
                    <span className="font-extrabold">{d.name}</span>
                    <span className="text-slate-500"> · {d.priceHint}</span>
                  </li>
                ))}
              </ul>
              {foodGuide.takeawaySpecialty && (
                <div className="text-[11px] text-amber-900 pt-1 border-t border-orange-200/70">
                  <span className="font-bold">Take home:</span> {foodGuide.takeawaySpecialty}
                </div>
              )}
              {onOpenFoodTab && (
                <button
                  type="button"
                  onClick={onOpenFoodTab}
                  className="w-full py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition-colors"
                >
                  Explore All Authentic Food
                </button>
              )}
            </div>
          )}

          <div className="text-[11px] text-slate-500 border-t border-slate-100 pt-3">
            Tip: Switch to <span className="font-bold text-slate-700">Best Route Map</span> to inspect the
            interactive Leaflet route loop and compare unoptimized vs 2-opt TSP ordering.
          </div>
        </aside>
      </div>
    </div>
  );
}
