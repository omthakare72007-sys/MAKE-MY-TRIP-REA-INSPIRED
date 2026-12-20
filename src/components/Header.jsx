import { MapPin, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { formatINR } from '../utils/geo';

function HeritageLotusEmblem() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M12 3C14 6.5 15 9.5 12 13C9 9.5 10 6.5 12 3Z"
        fill="#F4DFAD"
      />
      <path
        d="M12 13C15.2 10.2 18.2 9.4 20.5 10.5C19.2 13.8 16.2 16 12 16C7.8 16 4.8 13.8 3.5 10.5C5.8 9.4 8.8 10.2 12 13Z"
        fill="#D4A24C"
      />
      <path
        d="M6.5 18.5C8.5 17.5 10.5 17.5 12 18.8C13.5 17.5 15.5 17.5 17.5 18.5"
        stroke="#F4DFAD"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="12" cy="18.8" r="1.2" fill="#E8C273" />
    </svg>
  );
}

export default function Header({
  cities,
  selectedCityId,
  currentCityName,
  onSelectCity,
  budgetSummary,
  onOpenBudget,
}) {
  const isCustomCity = !cities.some((c) => c.id === selectedCityId);

  return (
    <header className="sticky top-0 z-40 bg-[#1A233A]/95 backdrop-blur-md text-[#FFF8EA] border-b border-[#C89B3C]/40 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Heritage Brand */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#B44C2B] to-[#7A2D18] border border-[#D4A24C]/70 flex items-center justify-center shadow-lg shadow-black/30">
            <HeritageLotusEmblem />
          </div>
          <div className="leading-tight">
            <div className="font-heritage font-extrabold text-lg tracking-wide flex items-center gap-2 text-[#FFF8EA]">
              SafarPlan
              <span className="hidden sm:inline-block font-sans text-[9px] font-bold uppercase tracking-[0.16em] bg-[#C89B3C]/20 text-[#F2D593] border border-[#C89B3C]/45 px-2 py-0.5 rounded-full">
                Heritage India
              </span>
            </div>
            <div className="text-[10px] tracking-[0.14em] text-[#D7C4A3] hidden sm:block">
              यात्रा · संस्कृति · मार्ग · बजट
            </div>
          </div>
        </div>

        {/* Classic City Switcher */}
        <nav className="flex items-center gap-1 bg-[#0F172A]/60 border border-[#C89B3C]/30 rounded-full p-1 overflow-x-auto no-scrollbar">
          {cities.map((c) => {
            const active = c.id === selectedCityId;
            return (
              <button
                key={c.id}
                onClick={() => onSelectCity(c.id)}
                className={`px-3 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-r from-[#F4DFAD] to-[#D4A24C] text-[#1A233A] font-bold shadow-sm'
                    : 'text-[#E7DAC3] hover:text-white hover:bg-white/10'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 hidden sm:inline" />
                {c.name}
              </button>
            );
          })}
          {isCustomCity && currentCityName && (
            <span className="px-3 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold bg-gradient-to-r from-[#F4DFAD] to-[#D4A24C] text-[#1A233A] shadow-sm flex items-center gap-1.5 whitespace-nowrap">
              <MapPin className="w-3.5 h-3.5 text-[#7A2D18]" />
              {currentCityName}
            </span>
          )}
        </nav>

        {/* Live budget crest badge */}
        <button
          onClick={onOpenBudget}
          className={`hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all shrink-0 ${
            budgetSummary.isOverBudget
              ? 'bg-[#B43C24]/25 border-[#F59E7B]/50 text-[#FFE1D6] hover:bg-[#B43C24]/35'
              : 'bg-[#1B6B5A]/30 border-[#6EC4AD]/45 text-[#DCF7EF] hover:bg-[#1B6B5A]/45'
          }`}
          title="Jump to Live Budget Planner"
        >
          {budgetSummary.isOverBudget ? (
            <AlertTriangle className="w-3.5 h-3.5 text-[#FCA58A]" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 text-[#7CE2C6]" />
          )}
          <span className="tabular-nums">{formatINR(budgetSummary.totalCost)}</span>
          <span className="text-[11px] font-medium opacity-85">
            {budgetSummary.isOverBudget
              ? `+${formatINR(budgetSummary.overAmount)} over`
              : `${budgetSummary.utilizationPct}% used`}
          </span>
        </button>
      </div>
    </header>
  );
}
