import {
  WalletCards,
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  IndianRupee,
  Minus,
  Plus,
  Calendar,
  Moon,
  Sun,
} from 'lucide-react';
import { formatINR } from '../utils/geo';

const DAY_NIGHT_PRESETS = [
  { days: 1, nights: 0, label: '1D / 0N', sub: 'Day trip' },
  { days: 2, nights: 1, label: '2D / 1N', sub: 'Quick' },
  { days: 3, nights: 2, label: '3D / 2N', sub: 'Classic' },
  { days: 4, nights: 3, label: '4D / 3N', sub: 'Relaxed' },
  { days: 5, nights: 4, label: '5D / 4N', sub: 'Full' },
];

export default function BudgetPanel({
  city,
  budgetSummary,
  targetBudget,
  onTargetBudgetChange,
  mealTier,
  onMealTierChange,
  transportMode,
  onTransportModeChange,
  rooms,
  onRoomsChange,
  includeTransfers,
  onIncludeTransfersChange,
  guests,
  daysCount,
  nights,
  onDaysChange,
  onNightsChange,
  onApplyPreset,
}) {
  const cappedPct = Math.min(100, Math.max(0, budgetSummary.utilizationPct));

  return (
    <div className="space-y-4">
      {/* Top Status Banner */}
      <div
        className={`rounded-2xl border p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
          budgetSummary.isOverBudget
            ? 'bg-gradient-to-r from-rose-50 to-orange-50 border-rose-200'
            : 'bg-gradient-to-r from-emerald-50 to-teal-50 border-emerald-200'
        }`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
              budgetSummary.isOverBudget
                ? 'bg-rose-500 text-white'
                : 'bg-emerald-500 text-white'
            }`}
          >
            {budgetSummary.isOverBudget ? (
              <AlertTriangle className="w-6 h-6" />
            ) : (
              <CheckCircle2 className="w-6 h-6" />
            )}
          </div>
          <div>
            <div
              className={`text-xs font-extrabold uppercase tracking-wider ${
                budgetSummary.isOverBudget ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              {budgetSummary.isOverBudget ? 'Over Target Budget' : 'Comfortably Within Budget'}
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">
              {formatINR(budgetSummary.totalCost)}
              <span className="text-sm font-semibold text-slate-500 ml-2">
                / {formatINR(targetBudget)} target ({budgetSummary.utilizationPct}%)
              </span>
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              <span className="font-bold text-slate-800">
                {daysCount} {daysCount === 1 ? 'Day' : 'Days'} / {nights} {nights === 1 ? 'Night' : 'Nights'}
              </span>{' '}
              · {formatINR(budgetSummary.perPerson)} per person · {formatINR(budgetSummary.perDay)} per day ·
              10% buffer ({formatINR(budgetSummary.bufferCost)})
            </p>
          </div>
        </div>

        <div className="bg-white/90 border border-slate-200 rounded-xl px-4 py-3 text-right shrink-0">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {budgetSummary.isOverBudget ? 'Exceeded By' : 'Remaining Headroom'}
          </div>
          <div
            className={`text-xl font-extrabold tabular-nums ${
              budgetSummary.isOverBudget ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {budgetSummary.isOverBudget ? '+' : ''}
            {formatINR(Math.abs(budgetSummary.delta))}
          </div>
        </div>
      </div>

      {/* Main grid: Breakdown left, Interactive controls right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-5">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <WalletCards className="w-4 h-4 text-sky-600" />
                Live Budget Utilization
              </h3>
              <span className="text-xs font-bold text-slate-500 tabular-nums">
                {cappedPct}% of target
              </span>
            </div>

            {/* Overall progress bar */}
            <div className="h-4 w-full rounded-full bg-slate-100 overflow-hidden border border-slate-200/60">
              <div
                className={`h-full transition-all duration-300 ${
                  budgetSummary.isOverBudget
                    ? 'bg-gradient-to-r from-orange-500 to-rose-600'
                    : budgetSummary.utilizationPct > 85
                    ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                    : 'bg-gradient-to-r from-sky-500 to-emerald-500'
                }`}
                style={{ width: `${cappedPct}%` }}
              />
            </div>

            {/* Stacked allocation bar */}
            <div className="mt-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Cost Mix Distribution
              </div>
              <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-100">
                {budgetSummary.categories.map((cat) => (
                  <div
                    key={cat.key}
                    title={`${cat.label}: ${formatINR(cat.amount)} (${cat.sharePct}%)`}
                    className={`${cat.color} h-full transition-all duration-300`}
                    style={{ width: `${cat.sharePct}%` }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Per-category cards */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            {budgetSummary.categories.map((cat) => {
              const targetShareBar =
                targetBudget > 0 ? Math.min(100, Math.round((cat.amount / targetBudget) * 100)) : 0;
              return (
                <div
                  key={cat.key}
                  className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${cat.color}`} />
                        {cat.label}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">{cat.detail}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className={`text-sm font-extrabold tabular-nums ${cat.textColor}`}>
                        {formatINR(cat.amount)}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {cat.sharePct}% of total
                      </div>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200/70 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${cat.color}`}
                      style={{ width: `${targetShareBar}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Subtotal / Total footer */}
          <div className="bg-slate-900 text-white rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="text-xs text-slate-300">
              Subtotal: <span className="font-bold text-white tabular-nums">{formatINR(budgetSummary.subtotal)}</span>
              {' '}+ 10% Buffer:{' '}
              <span className="font-bold text-white tabular-nums">{formatINR(budgetSummary.bufferCost)}</span>
            </div>
            <div className="text-lg font-extrabold tabular-nums">
              Grand Total: {formatINR(budgetSummary.totalCost)}
            </div>
          </div>

          {/* Smart over-budget tips */}
          {budgetSummary.tips.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4" />
                Smart Ways to Get Under Budget
              </div>
              <ul className="space-y-1.5">
                {budgetSummary.tips.map((tip) => (
                  <li key={tip} className="text-xs text-amber-900 flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Interactive Budget Controls Sidebar */}
        <aside className="bg-[#FFFDF9] rounded-2xl border border-[#E5DAC7] shadow-sm p-5 space-y-5">
          <h3 className="text-sm font-extrabold text-slate-900">Tune Your Budget</h3>

          {/* Days & Nights Option to Fix Plan */}
          <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-sky-950 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-sky-600" />
                Days & Nights (Fix Plan)
              </div>
              {nights !== Math.max(0, daysCount - 1) && (
                <button
                  type="button"
                  onClick={() => onNightsChange(Math.max(0, daysCount - 1))}
                  className="text-[10px] font-bold text-sky-700 hover:underline"
                >
                  Sync {Math.max(0, daysCount - 1)}N
                </button>
              )}
            </div>

            {/* Quick Presets */}
            <div className="grid grid-cols-5 gap-1">
              {DAY_NIGHT_PRESETS.map((p) => {
                const active = daysCount === p.days && nights === p.nights;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => onApplyPreset(p.days, p.nights)}
                    className={`py-1.5 px-1 rounded-lg text-center border transition-all ${
                      active
                        ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                        : 'bg-white text-slate-700 border-sky-200 hover:border-sky-400'
                    }`}
                  >
                    <div className="text-[10px] font-extrabold leading-tight">{p.label}</div>
                    <div className={`text-[9px] leading-tight mt-0.5 ${active ? 'text-sky-100' : 'text-slate-400'}`}>
                      {p.sub}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Separate Days & Nights Steppers */}
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-white rounded-xl border border-slate-200 px-2.5 py-2 flex items-center justify-between gap-1">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                    <Sun className="w-3 h-3 text-amber-500" /> Days
                  </div>
                  <div className="text-sm font-extrabold text-slate-900 tabular-nums">{daysCount}</div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onDaysChange(Math.max(1, daysCount - 1))}
                    disabled={daysCount <= 1}
                    className="w-6 h-6 rounded-md bg-slate-50 border border-slate-300 flex items-center justify-center disabled:opacity-35"
                    aria-label="Decrease days"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDaysChange(Math.min(5, daysCount + 1))}
                    disabled={daysCount >= 5}
                    className="w-6 h-6 rounded-md bg-slate-50 border border-slate-300 flex items-center justify-center disabled:opacity-35"
                    aria-label="Increase days"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 px-2.5 py-2 flex items-center justify-between gap-1">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                    <Moon className="w-3 h-3 text-indigo-500" /> Nights
                  </div>
                  <div className="text-sm font-extrabold text-slate-900 tabular-nums">{nights}</div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onNightsChange(Math.max(0, nights - 1))}
                    disabled={nights <= 0}
                    className="w-6 h-6 rounded-md bg-slate-50 border border-slate-300 flex items-center justify-center disabled:opacity-35"
                    aria-label="Decrease nights"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNightsChange(Math.min(5, nights + 1))}
                    disabled={nights >= 5}
                    className="w-6 h-6 rounded-md bg-slate-50 border border-slate-300 flex items-center justify-center disabled:opacity-35"
                    aria-label="Increase nights"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
            {nights === 0 && (
              <div className="text-[10px] font-bold text-emerald-700">
                0 nights selected — hotel stay cost set to ₹0 (same-day trip).
              </div>
            )}
          </div>

          {/* Target Budget Slider + Input */}
          <div className="space-y-2">
            <label className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span className="flex items-center gap-1">
                <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
                Target Budget
              </span>
              <span className="text-emerald-700 tabular-nums">{formatINR(targetBudget)}</span>
            </label>
            <input
              type="range"
              min={5000}
              max={100000}
              step={1000}
              value={Math.min(100000, Math.max(5000, targetBudget))}
              onChange={(e) => onTargetBudgetChange(Number(e.target.value))}
              className="w-full budget-slider"
            />
            <input
              type="number"
              min={1000}
              max={500000}
              step={500}
              value={targetBudget}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                onTargetBudgetChange(Number.isNaN(v) ? 0 : Math.max(0, v));
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 tabular-nums focus:outline-none focus:border-sky-400"
            />
          </div>

          {/* Rooms stepper */}
          <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 p-3">
            <div>
              <div className="text-xs font-bold text-slate-800">Hotel Rooms</div>
              <div className="text-[11px] text-slate-500">
                For {guests} guest{guests > 1 ? 's' : ''} · {budgetSummary.nights} night{budgetSummary.nights > 1 ? 's' : ''}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onRoomsChange(Math.max(1, rooms - 1))}
                disabled={rooms <= 1}
                className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center disabled:opacity-40"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-sm font-extrabold tabular-nums w-5 text-center">{rooms}</span>
              <button
                type="button"
                onClick={() => onRoomsChange(Math.min(5, rooms + 1))}
                disabled={rooms >= 5}
                className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Meal Tier */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700">Daily Meal Tier</div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'budget', label: 'Budget' },
                { id: 'standard', label: 'Standard' },
                { id: 'premium', label: 'Premium' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onMealTierChange(t.id)}
                  className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                    mealTier === t.id
                      ? 'bg-orange-500 text-white border-orange-500'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-orange-300'
                  }`}
                >
                  <div>{t.label}</div>
                  <div className="text-[10px] font-medium opacity-85 tabular-nums">
                    {formatINR(city.dailyFoodBasePerPerson[t.id])}/p
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Transport mode */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700">Local Transport Mode</div>
            <div className="grid grid-cols-2 gap-1.5">
              {Object.entries(city.transportRates).map(([key, cfg]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onTransportModeChange(key)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border text-left transition-all ${
                    transportMode === key
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-teal-300'
                  }`}
                >
                  <div>{cfg.label}</div>
                  <div className="text-[10px] opacity-80 tabular-nums">
                    ₹{cfg.perKm}/km + ₹{cfg.basePerDay}/day
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Include airport/station transfer toggle */}
          <label className="flex items-start gap-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={includeTransfers}
              onChange={(e) => onIncludeTransfersChange(e.target.checked)}
              className="mt-0.5 accent-sky-600 w-4 h-4"
            />
            <div className="text-xs">
              <div className="font-bold text-slate-800">Include Arrival / Departure Transfers</div>
              <div className="text-slate-500 mt-0.5 tabular-nums">
                Adds {formatINR((city.transferCostPerTrip || 400) * 2)} round-trip estimate ({daysCount}d trip)
              </div>
            </div>
          </label>
        </aside>
      </div>
    </div>
  );
}
