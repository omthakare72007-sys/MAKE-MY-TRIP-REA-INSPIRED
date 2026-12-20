import {
  CalendarDays,
  Building2,
  UtensilsCrossed,
  Map as MapIcon,
  WalletCards,
  TrendingUp,
  NotebookPen,
} from 'lucide-react';

const TABS = [
  { id: 'plan', label: 'Travel Plan', icon: CalendarDays },
  { id: 'trending', label: 'Trending & Crowd', icon: TrendingUp },
  { id: 'hotels', label: 'Top Hotels', icon: Building2 },
  { id: 'food', label: 'Food & Specialty', icon: UtensilsCrossed },
  { id: 'route', label: 'Route, Rest & Fuel', icon: MapIcon },
  { id: 'budget', label: 'Budget Planner', icon: WalletCards },
  { id: 'notepad', label: 'Trip Notepad', icon: NotebookPen },
];

export default function TabNav({
  activeTab,
  onChange,
  overBudget,
  hotelCount,
  foodCount,
  notepadCount = 0,
}) {
  return (
    <div className="mt-7">
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1.5">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onChange(t.id)}
              className={`px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap transition-all border ${
                active
                  ? 'bg-gradient-to-r from-[#1A233A] to-[#283B5A] text-[#FFF8EA] border-[#C89B3C] shadow-md shadow-[#1A233A]/20'
                  : 'bg-[#FFFDF9] text-[#4E3F33] border-[#DFD2BA] hover:border-[#C89B3C] hover:text-[#1A233A] hover:bg-[#FAF4E8]'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-[#E8C273]' : 'text-[#9A7120]'}`} />
              <span>{t.label}</span>
              {t.id === 'hotels' && (
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded-md tabular-nums ${
                    active ? 'bg-[#C89B3C]/25 text-[#F4DFAD]' : 'bg-[#F1E8D7] text-[#6E5D4E]'
                  }`}
                >
                  {hotelCount}
                </span>
              )}
              {t.id === 'food' && (
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded-md tabular-nums ${
                    active ? 'bg-[#C89B3C]/25 text-[#F4DFAD]' : 'bg-[#F1E8D7] text-[#6E5D4E]'
                  }`}
                >
                  {foodCount}
                </span>
              )}
              {t.id === 'notepad' && notepadCount > 0 && (
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded-md tabular-nums ${
                    active ? 'bg-[#D4A24C] text-[#1A233A]' : 'bg-[#F5E1B5] text-[#7A4F0B]'
                  }`}
                >
                  {notepadCount}
                </span>
              )}
              {t.id === 'budget' && overBudget && (
                <span className="w-2 h-2 rounded-full bg-[#D94A2A] animate-pulse" />
              )}
            </button>
          );
        })}
      </div>
      <div className="heritage-divider text-[#C89B3C] text-[10px] mt-1">◆</div>
    </div>
  );
}
