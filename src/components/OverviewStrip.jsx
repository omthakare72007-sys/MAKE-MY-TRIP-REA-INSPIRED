import { Hotel, ListChecks, Route, Wallet } from 'lucide-react';
import { formatDistance, formatDuration, formatINR } from '../utils/geo';

export default function OverviewStrip({
  selectedHotel,
  totalStops,
  totalFoodStops,
  budgetSummary,
  targetBudget,
  onSelectTab,
}) {
  const cards = [
    {
      tab: 'hotels',
      icon: Hotel,
      iconClass: 'bg-[#1A233A] text-[#F4DFAD] border border-[#C89B3C]/60',
      label: 'Selected Stay',
      value: selectedHotel ? selectedHotel.name : 'Choose a stay',
      sub: selectedHotel
        ? `${selectedHotel.rating}★ · ${formatINR(selectedHotel.pricePerNight)}/night · ${formatDistance(selectedHotel.distanceKm)}`
        : 'Pick a stay to anchor routes',
    },
    {
      tab: 'plan',
      icon: ListChecks,
      iconClass: 'bg-[#7A3524] text-[#F9E8C4] border border-[#D4A24C]/50',
      label: 'Planned Stops',
      value: `${totalStops} stops scheduled`,
      sub: `${totalFoodStops} dining spot${totalFoodStops !== 1 ? 's' : ''} included`,
    },
    {
      tab: 'route',
      icon: Route,
      iconClass: 'bg-[#1B6B5A] text-[#E6F8F2] border border-[#72C4B0]/50',
      label: 'Optimized Route',
      value: `${formatDistance(budgetSummary.totalRouteKm)} · ${formatDuration(budgetSummary.totalTravelMins)}`,
      sub:
        budgetSummary.totalRouteSavedKm > 0.2
          ? `Saves ${formatDistance(budgetSummary.totalRouteSavedKm)} via 2-opt TSP`
          : 'Curved round-trip from stay',
    },
    {
      tab: 'budget',
      icon: Wallet,
      iconClass: budgetSummary.isOverBudget
        ? 'bg-[#B43C24] text-[#FFE8E0] border border-[#E9957F]/60'
        : 'bg-[#9A7120] text-[#FFF8EA] border border-[#E6C57A]/60',
      label: 'Est. Total vs Budget',
      value: formatINR(budgetSummary.totalCost),
      sub: budgetSummary.isOverBudget
        ? `${formatINR(budgetSummary.overAmount)} over ${formatINR(targetBudget)} target`
        : `${formatINR(Math.abs(budgetSummary.delta))} remaining of ${formatINR(targetBudget)}`,
      accentText: budgetSummary.isOverBudget ? 'text-[#B43C24]' : 'text-[#1B6B5A]',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 -mt-10 relative z-10">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            key={card.tab}
            type="button"
            onClick={() => onSelectTab(card.tab)}
            className="text-left heritage-card rounded-2xl p-4 flex items-start gap-3.5"
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${card.iconClass}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#8B7355]">
                {card.label}
              </div>
              <div className="text-sm font-extrabold text-[#241C16] truncate tabular-nums mt-0.5">
                {card.value}
              </div>
              <div className={`text-xs mt-0.5 truncate ${card.accentText || 'text-[#6E5D4E]'}`}>
                {card.sub}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
