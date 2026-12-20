import { useMemo, useState } from 'react';
import {
  UtensilsCrossed,
  Star,
  MapPin,
  Clock,
  Plus,
  Check,
  Leaf,
  Flame,
  Sparkles,
  ShoppingBag,
} from 'lucide-react';
import { formatDistance, formatINR } from '../utils/geo';
import { TRIP_TYPES } from '../data/indiaLocations';

function DietaryBadge({ dietary }) {
  if (dietary === 'veg') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
        <Leaf className="w-3 h-3" /> Pure Veg
      </span>
    );
  }
  if (dietary === 'non-veg') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-full">
        <Flame className="w-3 h-3" /> Non-Veg
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full">
      Veg & Non-Veg
    </span>
  );
}

export default function FoodPanel({
  cityName,
  foodGuide,
  tripType,
  rankedRestaurants,
  selectedHotelName,
  days,
  addedFoodIds,
  onAddFoodToDay,
}) {
  const cuisines = useMemo(() => {
    const uniq = Array.from(new Set(rankedRestaurants.map((r) => r.cuisine)));
    return ['All', ...uniq];
  }, [rankedRestaurants]);

  const [cuisineFilter, setCuisineFilter] = useState('All');
  const [dietFilter, setDietFilter] = useState('all');
  const [sortBy, setSortBy] = useState('score');
  const [targetDay, setTargetDay] = useState(1);

  const safeTargetDay = Math.min(targetDay, Math.max(1, days.length));
  const tripMeta = TRIP_TYPES.find((t) => t.id === tripType);

  // Put dishes matching the user's selected trip type first!
  const sortedDishes = useMemo(() => {
    const list = foodGuide?.dishes || [];
    return [...list].sort((a, b) => {
      const aMatch = (a.tags || []).includes(tripType) ? 1 : 0;
      const bMatch = (b.tags || []).includes(tripType) ? 1 : 0;
      return bMatch - aMatch;
    });
  }, [foodGuide, tripType]);

  const filtered = useMemo(() => {
    return rankedRestaurants
      .filter((r) => {
        if (cuisineFilter !== 'All' && r.cuisine !== cuisineFilter) return false;
        if (dietFilter === 'veg' && r.dietary !== 'veg') return false;
        if (dietFilter === 'non-veg' && r.dietary === 'veg') return false;
        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'nearest':
            return a.distanceKm - b.distanceKm;
          case 'rating':
            return b.rating - a.rating || b.reviewCount - a.reviewCount;
          case 'costAsc':
            return a.avgCostForTwo - b.avgCostForTwo;
          case 'score':
          default:
            return b.diningScore - a.diningScore;
        }
      });
  }, [rankedRestaurants, cuisineFilter, dietFilter, sortBy]);

  return (
    <div className="space-y-4">
      {/* Famous & Authentic Local Food + Specialty Showcase */}
      {foodGuide && (
        <section className="relative overflow-hidden bg-gradient-to-br from-[#FFF6E5] via-[#FBF0DA] to-[#F7E6CE] rounded-2xl border border-[#D4B06A] shadow-sm p-4 sm:p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-orange-700 bg-orange-100/90 px-2.5 py-1 rounded-full mb-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Famous & Authentic Local Food · {cityName}
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                {foodGuide.headline}
              </h2>
            </div>

            {tripMeta && (
              <div className="text-xs font-bold bg-white/90 border border-orange-200 text-slate-800 px-3 py-1.5 rounded-xl self-start md:self-auto shrink-0">
                {tripMeta.emoji} Highlighting best picks for <span className="text-orange-600">{tripMeta.label}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {sortedDishes.map((dish) => {
              const matchesTrip = (dish.tags || []).includes(tripType);
              return (
                <div
                  key={dish.name}
                  className={`rounded-xl border p-3.5 bg-white/95 shadow-sm flex flex-col justify-between gap-2 transition-all ${
                    matchesTrip
                      ? 'border-orange-400 ring-1 ring-orange-200'
                      : 'border-orange-200/70'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {dish.bestTime}
                      </span>
                      <DietaryBadge dietary={dish.dietary} />
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-900 mt-1.5 leading-snug">
                      {dish.name}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {dish.specialty}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-extrabold text-orange-700 tabular-nums">
                        {dish.priceHint}
                      </span>
                      {matchesTrip && tripMeta && (
                        <span className="text-[10px] font-bold bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded">
                          {tripMeta.emoji} Top Pick
                        </span>
                      )}
                    </div>
                    {dish.whereToTry && (
                      <div className="text-[11px] text-slate-500 truncate">
                        Try at: <span className="font-semibold text-slate-700">{dish.whereToTry}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {foodGuide.takeawaySpecialty && (
            <div className="bg-white/90 border border-amber-200 rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 text-xs">
              <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <span className="font-extrabold uppercase tracking-wider text-[10px] text-amber-800 block">
                  Iconic Local Specialty to Carry Home
                </span>
                <span className="font-bold text-slate-800">{foodGuide.takeawaySpecialty}</span>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Filters header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <UtensilsCrossed className="w-5 h-5 text-orange-500" />
              Nearby Food & Dining Ratings
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Distances dynamically calculated from{' '}
              <span className="font-semibold text-slate-700">{selectedHotelName}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
              <span>Add to:</span>
              <select
                value={safeTargetDay}
                onChange={(e) => setTargetDay(Number(e.target.value))}
                className="bg-transparent font-bold text-slate-900 focus:outline-none"
              >
                {days.map((d) => (
                  <option key={d.dayNumber} value={d.dayNumber}>
                    Day {d.dayNumber}
                  </option>
                ))}
              </select>
            </label>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-orange-400"
            >
              <option value="score">Best Match</option>
              <option value="nearest">Nearest to Hotel</option>
              <option value="rating">Highest Rated</option>
              <option value="costAsc">Cost: Low to High</option>
            </select>
          </div>
        </div>

        {/* Dietary filter chips */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'All Diets' },
            { id: 'veg', label: 'Pure Veg Only' },
            { id: 'non-veg', label: 'Includes Non-Veg' },
          ].map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDietFilter(d.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                dietFilter === d.id
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        {/* Cuisine filter chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {cuisines.map((c) => {
            const active = cuisineFilter === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCuisineFilter(c)}
                className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap border transition-all ${
                  active
                    ? 'bg-orange-500 text-white border-orange-500 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-orange-300'
                }`}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>

      {/* Restaurant cards */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
          <p className="text-sm font-bold text-slate-700">No dining spots match those filters.</p>
          <button
            type="button"
            onClick={() => {
              setCuisineFilter('All');
              setDietFilter('all');
            }}
            className="mt-3 px-4 py-2 rounded-xl bg-orange-500 text-white text-xs font-bold hover:bg-orange-600"
          >
            Show All Restaurants
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((rest) => {
            const alreadyAdded = addedFoodIds.has(rest.id);
            return (
              <article
                key={rest.id}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-orange-300 transition-all overflow-hidden flex flex-col"
              >
                <div className={`h-20 bg-gradient-to-br ${rest.gradient} p-3.5 text-white flex items-end justify-between gap-2`}>
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-white/85">
                      {rest.cuisine} · {rest.bestFor}
                    </div>
                    <h3 className="text-sm font-extrabold truncate mt-0.5">{rest.name}</h3>
                  </div>
                  <div className="flex items-center gap-1 bg-white text-slate-900 px-2 py-1 rounded-lg text-xs font-extrabold shrink-0 shadow">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    {rest.rating.toFixed(1)}
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <DietaryBadge dietary={rest.dietary} />
                      <span className="text-[11px] font-semibold text-slate-500">
                        {rest.reviewCount.toLocaleString('en-IN')} reviews
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-600">
                      <span className="flex items-center gap-1 truncate">
                        <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                        {rest.neighborhood}
                      </span>
                      <span className="font-bold text-slate-800 shrink-0">
                        {formatDistance(rest.distanceKm)}
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{rest.openHours}</span>
                    </div>

                    <div className="bg-orange-50/70 border border-orange-100 rounded-xl p-2.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-orange-700">
                        Must Try
                      </div>
                      <div className="text-xs font-medium text-slate-700 mt-0.5">
                        {rest.mustTry}
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                        {formatINR(rest.avgCostForTwo)}
                      </div>
                      <div className="text-[11px] text-slate-500">approx. for two</div>
                    </div>

                    <button
                      type="button"
                      disabled={alreadyAdded}
                      onClick={() => onAddFoodToDay(rest, safeTargetDay)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                        alreadyAdded
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                          : 'bg-orange-500 hover:bg-orange-600 text-white shadow-sm'
                      }`}
                    >
                      {alreadyAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> In Plan
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" /> Day {safeTargetDay}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
