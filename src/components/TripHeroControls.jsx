import {
  Calendar,
  Users,
  IndianRupee,
  Sparkles,
  Navigation2,
  Minus,
  Plus,
} from 'lucide-react';
import { INTEREST_OPTIONS } from '../data/cities';
import { TRIP_TYPES } from '../data/indiaLocations';
import LocationSearchBar from './LocationSearchBar';

export default function TripHeroControls({
  city,
  onSelectDestination,
  tripType,
  onTripTypeChange,
  hubId,
  onHubChange,
  durationDays,
  nights,
  onDurationChange,
  guests,
  onGuestsChange,
  targetBudget,
  onTargetBudgetChange,
  interests,
  onToggleInterest,
  onRegenerate,
}) {
  return (
    <section
      className={`relative bg-gradient-to-br ${city.theme.gradient} text-[#FFF8EA] pt-7 pb-16 sm:pt-10 sm:pb-22 overflow-hidden`}
    >
      {/* Bespoke sunlit Jaipur Palace Arch Courtyard artwork background */}
      <img
        src="/assets/hero-palace-arch.jpg"
        alt="Sunlit Indian palace courtyard with scalloped cusped arches"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-78 pointer-events-none select-none"
      />
      {/* Balanced warm terracotta-indigo scrim keeping both arches & text vivid */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#2B170F]/72 via-[#3B1E12]/42 to-[#1A233A]/88 pointer-events-none" />
      <div className="absolute inset-0 heritage-jali-overlay opacity-25 pointer-events-none" />

      {/* Ornamental top gold arch hairline */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] bg-[#1A233A]/45 backdrop-blur border border-[#D4A24C]/55 text-[#F4DFAD] px-3.5 py-1 rounded-full mb-2.5">
              <span>{city.state}</span>
              <span className="text-[#D4A24C]">◆</span>
              <span>Best season: {city.bestSeason}</span>
              {city.isDynamic && (
                <>
                  <span className="text-[#D4A24C]">◆</span>
                  <span>Starter Guide</span>
                </>
              )}
            </div>
            <h1 className="font-heritage text-3xl sm:text-5xl font-bold tracking-tight text-[#FFFBF2] drop-shadow-[0_3px_16px_rgba(0,0,0,0.65)]">
              Discover {city.name}
            </h1>
            <p className="text-sm sm:text-base text-[#F7ECD6] mt-1.5 max-w-2xl leading-relaxed drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]">
              {city.tagline}
            </p>
          </div>
          <div className="text-[11px] font-semibold bg-[#1A233A]/45 backdrop-blur border border-[#D4A24C]/40 px-3.5 py-2 rounded-xl text-[#F4DFAD] self-start sm:self-auto tracking-wide">
            21+ India Destinations · Dharmashalas · Live Routes
          </div>
        </div>

        {/* All-India Search Bar */}
        <LocationSearchBar
          currentCity={city}
          onSelectDestination={onSelectDestination}
        />

        {/* Classic Parchment Trip Configuration Pavilion */}
        <div className="bg-[#FFFDF9] text-[#241C16] rounded-2xl shadow-2xl shadow-black/25 border border-[#D8C7AA] p-4 sm:p-6 space-y-4">
          {/* Trip Type Selector */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#7A5D2E]">
                ◆ Choose Your Journey Style
              </div>
              <span className="text-[11px] text-[#7A6855] hidden sm:inline">
                Adapts stays, food specialties, dharmashalas & route mode
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {TRIP_TYPES.map((t) => {
                const active = tripType === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onTripTypeChange(t.id)}
                    className={`rounded-xl border px-3 py-2.5 text-left transition-all ${
                      active
                        ? 'bg-gradient-to-br from-[#1A233A] to-[#2B3E5E] text-[#FFF8EA] border-[#C89B3C] shadow-md ring-1 ring-[#D4A24C]/50'
                        : 'bg-[#FAF5EB] text-[#241C16] border-[#E3D6BE] hover:border-[#C89B3C] hover:bg-[#F4ECDC]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-extrabold leading-tight">
                      <span className="text-sm">{t.emoji}</span>
                      <span className="truncate">{t.label}</span>
                    </div>
                    <div
                      className={`text-[10px] leading-snug mt-1 line-clamp-2 ${
                        active ? 'text-[#E7D3A6]' : 'text-[#6E5D4E]'
                      }`}
                    >
                      {t.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-3 border-t border-[#ECE2D0]">
            {/* Anchor Hub */}
            <label className="block rounded-xl border border-[#DFD2BA] hover:border-[#C89B3C] transition-colors px-3.5 py-2.5 bg-[#FAF5EB]/80">
              <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#7A5D2E]">
                <Navigation2 className="w-3.5 h-3.5 text-[#B44C2B]" />
                Nearby Hub (Stay Anchor)
              </span>
              <select
                value={hubId}
                onChange={(e) => onHubChange(e.target.value)}
                className="mt-1 w-full bg-transparent text-sm font-bold text-[#241C16] focus:outline-none truncate"
              >
                {city.hubs.map((hub) => (
                  <option key={hub.id} value={hub.id}>
                    {hub.name}
                  </option>
                ))}
              </select>
            </label>

            {/* Duration 1-5 days */}
            <div className="rounded-xl border border-[#DFD2BA] px-3.5 py-2.5 bg-[#FAF5EB]/80 flex items-center justify-between gap-2">
              <div>
                <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#7A5D2E]">
                  <Calendar className="w-3.5 h-3.5 text-[#B44C2B]" />
                  Trip Duration
                </span>
                <div className="mt-1 text-sm font-bold text-[#241C16] tabular-nums">
                  {durationDays} {durationDays === 1 ? 'Day' : 'Days'}
                  <span className="text-xs font-medium text-[#6E5D4E] ml-1">
                    ({nights ?? Math.max(0, durationDays - 1)} {(nights ?? Math.max(0, durationDays - 1)) === 1 ? 'night' : 'nights'})
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onDurationChange(Math.max(1, durationDays - 1))}
                  disabled={durationDays <= 1}
                  className="w-8 h-8 rounded-lg border border-[#D4C3A3] bg-white flex items-center justify-center text-[#241C16] hover:bg-[#F4ECDC] disabled:opacity-35"
                  aria-label="Decrease days"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDurationChange(Math.min(5, durationDays + 1))}
                  disabled={durationDays >= 5}
                  className="w-8 h-8 rounded-lg border border-[#D4C3A3] bg-white flex items-center justify-center text-[#241C16] hover:bg-[#F4ECDC] disabled:opacity-35"
                  aria-label="Increase days"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Group size */}
            <div className="rounded-xl border border-[#DFD2BA] px-3.5 py-2.5 bg-[#FAF5EB]/80 flex items-center justify-between gap-2">
              <div>
                <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#7A5D2E]">
                  <Users className="w-3.5 h-3.5 text-[#B44C2B]" />
                  Travelers
                </span>
                <div className="mt-1 text-sm font-bold text-[#241C16] tabular-nums">
                  {guests} {guests === 1 ? 'Guest' : 'Guests'}
                  <span className="text-xs font-medium text-[#6E5D4E] ml-1">
                    (~{Math.ceil(guests / 2)} rm)
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onGuestsChange(Math.max(1, guests - 1))}
                  disabled={guests <= 1}
                  className="w-8 h-8 rounded-lg border border-[#D4C3A3] bg-white flex items-center justify-center text-[#241C16] hover:bg-[#F4ECDC] disabled:opacity-35"
                  aria-label="Decrease travelers"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onGuestsChange(Math.min(8, guests + 1))}
                  disabled={guests >= 8}
                  className="w-8 h-8 rounded-lg border border-[#D4C3A3] bg-white flex items-center justify-center text-[#241C16] hover:bg-[#F4ECDC] disabled:opacity-35"
                  aria-label="Increase travelers"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Target Budget INR */}
            <label className="block rounded-xl border border-[#DFD2BA] hover:border-[#C89B3C] transition-colors px-3.5 py-2.5 bg-[#FAF5EB]/80">
              <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#7A5D2E]">
                <IndianRupee className="w-3.5 h-3.5 text-[#1B6B5A]" />
                Target Budget (INR ₹)
              </span>
              <div className="mt-1 flex items-center gap-1">
                <span className="text-sm font-bold text-[#6E5D4E]">₹</span>
                <input
                  type="number"
                  min={2000}
                  max={500000}
                  step={500}
                  value={targetBudget}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    onTargetBudgetChange(Number.isNaN(val) ? 0 : Math.max(0, val));
                  }}
                  className="w-full bg-transparent text-sm font-bold text-[#241C16] tabular-nums focus:outline-none"
                />
              </div>
            </label>
          </div>

          {/* Interests row + Classic Terracotta CTA */}
          <div className="pt-3 border-t border-[#ECE2D0] flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#8B7355] mr-1">
                Interests:
              </span>
              {INTEREST_OPTIONS.map((opt) => {
                const active = interests.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onToggleInterest(opt.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#1B6B5A] text-[#FFF8EA] border-[#1B6B5A] shadow-sm'
                        : 'bg-[#FFFDF9] text-[#4A3B2F] border-[#DCCDB4] hover:border-[#C89B3C] hover:bg-[#FAF3E6]'
                    }`}
                  >
                    <span>{opt.emoji}</span>
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onRegenerate}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#B44C2B] to-[#8E351B] hover:from-[#9F4124] hover:to-[#782C16] text-[#FFF8EA] border border-[#D4A24C]/60 font-bold text-sm shadow-md shadow-[#7A2D18]/25 transition-all shrink-0"
            >
              <Sparkles className="w-4 h-4 text-[#F4DFAD]" />
              Rebuild Travel Plan
            </button>
          </div>
        </div>
      </div>

      {/* Ornamental brass scallop arch border along the bottom of the hero */}
      <div className="absolute bottom-0 left-0 right-0 heritage-arch-border pointer-events-none" />
    </section>
  );
}
