import { useMemo, useState } from 'react';
import {
  Star,
  MapPin,
  Check,
  SlidersHorizontal,
  Sparkles,
  Coffee,
  ShieldCheck,
  RotateCcw,
} from 'lucide-react';
import { formatDistance, formatINR } from '../utils/geo';

export default function HotelsPanel({
  rankedHotels,
  selectedHotelId,
  onSelectHotel,
  hubName,
  nights,
  rooms,
}) {
  const maxCatalogPrice = useMemo(
    () => Math.max(9000, ...rankedHotels.map((h) => h.pricePerNight)),
    [rankedHotels]
  );

  const [maxPrice, setMaxPrice] = useState(maxCatalogPrice);
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState('match');
  const [freeCancelOnly, setFreeCancelOnly] = useState(false);

  const filtered = useMemo(() => {
    const effectiveMax = Math.min(maxPrice, maxCatalogPrice) || maxCatalogPrice;
    return rankedHotels
      .filter((h) => {
        if (h.pricePerNight > effectiveMax) return false;
        if (h.rating < minRating) return false;
        if (freeCancelOnly && !h.freeCancellation) return false;
        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'nearest':
            return a.distanceKm - b.distanceKm;
          case 'rating':
            return b.rating - a.rating || b.reviewCount - a.reviewCount;
          case 'reviews':
            return b.reviewCount - a.reviewCount;
          case 'priceAsc':
            return a.pricePerNight - b.pricePerNight;
          case 'priceDesc':
            return b.pricePerNight - a.pricePerNight;
          case 'match':
          default:
            return b.combinedScore - a.combinedScore;
        }
      });
  }, [rankedHotels, maxPrice, maxCatalogPrice, minRating, sortBy, freeCancelOnly]);

  const resetFilters = () => {
    setMaxPrice(maxCatalogPrice);
    setMinRating(0);
    setSortBy('match');
    setFreeCancelOnly(false);
  };

  return (
    <div className="space-y-4">
      {/* Scoring explanation & filter bar */}
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E5DAC7] shadow-sm p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-sky-600" />
              Top-Rated Nearby Hotels
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ranked from <span className="font-semibold text-slate-700">{hubName}</span> using a combined score:{' '}
              <span className="font-semibold">40% Proximity · 40% Rating · 20% Review Volume</span>
            </p>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-sky-700 self-start md:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 items-end">
          {/* Max price/night */}
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
              <span>Max price / night</span>
              <span className="text-sky-700 tabular-nums font-bold">
                {formatINR(Math.min(maxPrice, maxCatalogPrice))}
              </span>
            </div>
            <input
              type="range"
              min={1000}
              max={maxCatalogPrice}
              step={250}
              value={Math.min(maxPrice, maxCatalogPrice)}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full budget-slider"
            />
          </div>

          {/* Min rating */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">Minimum Rating</span>
            <div className="flex gap-1.5">
              {[0, 4.3, 4.5, 4.7].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setMinRating(r)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                    minRating === r
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300'
                  }`}
                >
                  {r === 0 ? 'Any' : `${r}+★`}
                </button>
              ))}
            </div>
          </div>

          {/* Sort order */}
          <label className="block">
            <span className="flex items-center gap-1 text-xs font-semibold text-slate-700 mb-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Sort Order
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-sky-400"
            >
              <option value="match">Best Combined Score</option>
              <option value="nearest">Nearest to Hub</option>
              <option value="rating">Highest Rated</option>
              <option value="reviews">Most Reviewed</option>
              <option value="priceAsc">Price: Low to High</option>
              <option value="priceDesc">Price: High to Low</option>
            </select>
          </label>

          {/* Toggle */}
          <label className="flex items-center gap-2.5 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={freeCancelOnly}
              onChange={(e) => setFreeCancelOnly(e.target.checked)}
              className="rounded accent-sky-600 w-4 h-4"
            />
            <span className="text-xs font-semibold text-slate-700">Free cancellation only</span>
          </label>
        </div>
      </div>

      {/* Results count */}
      <div className="text-xs font-semibold text-slate-500 px-1">
        Showing <span className="text-slate-900 font-bold">{filtered.length}</span> of{' '}
        {rankedHotels.length} stays · Stay estimate calculated for{' '}
        <span className="text-slate-800 font-semibold">
          {rooms} room{rooms > 1 ? 's' : ''} × {nights} night{nights > 1 ? 's' : ''}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
          <p className="text-sm font-bold text-slate-700">No hotels match those filters.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-3 px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700"
          >
            Reset Hotel Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((hotel, idx) => {
            const isSelected = hotel.id === selectedHotelId;
            const totalStay = hotel.pricePerNight * rooms * nights;
            return (
              <article
                key={hotel.id}
                className={`bg-white rounded-2xl border overflow-hidden shadow-sm transition-all flex flex-col ${
                  isSelected
                    ? 'border-sky-500 ring-2 ring-sky-200 shadow-md'
                    : 'border-slate-200/80 hover:border-sky-300 hover:shadow-md'
                }`}
              >
                {/* Curated visual banner */}
                <div className={`relative h-28 bg-gradient-to-br ${hotel.gradient} p-4 text-white flex flex-col justify-between`}>
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-black/25 backdrop-blur px-2.5 py-1 rounded-full">
                      {sortBy === 'match' ? `#${idx + 1} Match · ` : ''}
                      {hotel.starCategory}★ Heritage Stay
                    </span>
                    <div className="bg-white text-slate-900 rounded-xl px-2.5 py-1 text-center shadow-sm">
                      <div className="text-xs font-extrabold leading-none tabular-nums">
                        {hotel.combinedScore}/100
                      </div>
                      <div className="text-[9px] font-bold uppercase tracking-wider text-sky-600 mt-0.5">
                        Score
                      </div>
                    </div>
                  </div>
                  <div className="flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-extrabold leading-tight truncate">{hotel.name}</h3>
                      <div className="flex items-center gap-1 text-xs text-white/90 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{hotel.neighborhood}</span>
                        <span>·</span>
                        <span className="font-semibold shrink-0">{formatDistance(hotel.distanceKm)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 bg-emerald-500 text-white px-2 py-1 rounded-lg text-xs font-extrabold shrink-0 shadow">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      {hotel.rating.toFixed(1)}
                    </div>
                  </div>
                </div>

                {/* Body */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-3">
                    {/* Score breakdown mini-bars */}
                    <div className="grid grid-cols-3 gap-2 bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                      {[
                        { label: 'Proximity', val: hotel.scoreBreakdown.proximity, bar: 'bg-teal-500' },
                        { label: 'Rating', val: hotel.scoreBreakdown.rating, bar: 'bg-emerald-500' },
                        { label: 'Reviews', val: hotel.scoreBreakdown.reviews, bar: 'bg-sky-500' },
                      ].map((m) => (
                        <div key={m.label}>
                          <div className="flex justify-between text-[10px] font-bold text-slate-600 mb-1">
                            <span>{m.label}</span>
                            <span className="tabular-nums">{m.val}</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                            <div className={`h-full rounded-full ${m.bar}`} style={{ width: `${m.val}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap text-[11px] font-semibold">
                      <span className="text-slate-500">{hotel.reviewCount.toLocaleString('en-IN')} reviews</span>
                      {hotel.breakfastIncluded && (
                        <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full">
                          <Coffee className="w-3 h-3" /> Breakfast
                        </span>
                      )}
                      {hotel.freeCancellation && (
                        <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                          <ShieldCheck className="w-3 h-3" /> Free cancel
                        </span>
                      )}
                    </div>

                    {/* Positive review highlights */}
                    <div className="space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Top Guest Highlights
                      </div>
                      <ul className="space-y-1">
                        {hotel.positiveHighlights.map((hl) => (
                          <li key={hl} className="text-xs text-slate-600 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                            <span>{hl}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Amenities */}
                    <div className="flex flex-wrap gap-1.5">
                      {hotel.amenities.map((a) => (
                        <span
                          key={a}
                          className="text-[11px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md"
                        >
                          {a}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Price & select */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-lg font-extrabold text-slate-900 tabular-nums leading-none">
                        {formatINR(hotel.pricePerNight)}
                        <span className="text-xs font-medium text-slate-500"> / night</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                        {nights === 0
                          ? 'Day trip (0 nights · ₹0 stay)'
                          : `${formatINR(totalStay)} total stay (${rooms}×${nights}n)`}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectHotel(hotel.id)}
                      className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                        isSelected
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-sky-600 hover:bg-sky-700 text-white shadow-sm shadow-sky-200'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-4 h-4" /> Selected Stay
                        </>
                      ) : (
                        'Select Stay'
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
