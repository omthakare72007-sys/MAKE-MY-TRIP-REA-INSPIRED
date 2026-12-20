import { useMemo, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Users,
  Clock,
  RefreshCw,
  MapPin,
  Plus,
  Check,
  Map as MapIcon,
  NotebookPen,
  Info,
  Minus,
} from 'lucide-react';
import { computeLiveCrowdSignals } from '../utils/crowdStatus';
import { formatINR } from '../utils/geo';

const STATUS_STYLE = {
  rose: 'bg-rose-100 text-rose-800 border-rose-200',
  amber: 'bg-amber-100 text-amber-800 border-amber-200',
  emerald: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  slate: 'bg-slate-200 text-slate-700 border-slate-300',
};

export default function TrendingPanel({
  cityName,
  attractions,
  restaurants,
  days,
  scheduledRefIds,
  onAddToPlan,
  onOpenMap,
  onQuickLogExpense,
}) {
  const [nowTs, setNowTs] = useState(() => Date.now());
  const [filter, setFilter] = useState('all'); // 'all' | 'surge' | 'calm' | 'open' | 'attraction' | 'food'
  const [targetDay, setTargetDay] = useState(1);

  const safeDay = Math.min(targetDay, Math.max(1, days.length));
  const nowDate = useMemo(() => new Date(nowTs), [nowTs]);

  const signals = useMemo(
    () => computeLiveCrowdSignals(attractions, restaurants, nowDate),
    [attractions, restaurants, nowDate]
  );

  const openSpots = signals.filter((s) => s.isOpen);
  const topSurge = openSpots[0] || signals[0];
  const calmGem = [...openSpots].sort((a, b) => a.crowdPct - b.crowdPct)[0];
  const avgCrowd = openSpots.length
    ? Math.round(openSpots.reduce((s, i) => s + i.crowdPct, 0) / openSpots.length)
    : 0;

  const filtered = useMemo(() => {
    return signals.filter((s) => {
      if (filter === 'surge') return s.isOpen && s.crowdPct >= 62;
      if (filter === 'calm') return s.isOpen && s.crowdPct < 45;
      if (filter === 'open') return s.isOpen;
      if (filter === 'attraction') return s.spotType === 'attraction';
      if (filter === 'food') return s.spotType === 'food';
      return true;
    });
  }, [signals, filter]);

  const timeLabel = nowDate.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="space-y-4">
      {/* Header & Crowd Pulse Summary */}
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E5DAC7] shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-rose-500" />
              Trending Crowd Flow & Current Spot Status · {cityName}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              Estimated status & crowd surge based on local time ({timeLabel}) and typical footfall patterns.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
              <span>Add to:</span>
              <select
                value={safeDay}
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
            <button
              type="button"
              onClick={() => setNowTs(Date.now())}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh Status
            </button>
          </div>
        </div>

        {/* 3 Spotlight KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="rounded-xl border border-rose-200 bg-gradient-to-br from-rose-50 to-orange-50 p-3.5">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-rose-700">
              🔥 Most Crowd Moving Here Now
            </div>
            <div className="text-sm font-extrabold text-slate-900 mt-1 truncate">
              {topSurge?.name || '—'}
            </div>
            <div className="text-xs text-rose-700 font-bold mt-0.5 tabular-nums">
              {topSurge ? `${topSurge.crowdPct}% busy · ${topSurge.trendLabel}` : 'Off-peak hours'}
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 p-3.5">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
              🌿 Calmest Open Spot Right Now
            </div>
            <div className="text-sm font-extrabold text-slate-900 mt-1 truncate">
              {calmGem?.name || 'All spots closed right now'}
            </div>
            <div className="text-xs text-emerald-700 font-bold mt-0.5 tabular-nums">
              {calmGem ? `${calmGem.crowdPct}% busy · Minimal wait` : 'Check opening slots below'}
            </div>
          </div>

          <div className="rounded-xl border border-sky-200 bg-gradient-to-br from-sky-50 to-indigo-50 p-3.5">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-sky-700">
              📊 City Pulse ({openSpots.length}/{signals.length} Open)
            </div>
            <div className="text-sm font-extrabold text-slate-900 mt-1 tabular-nums">
              {avgCrowd}% Average Crowd Load
            </div>
            <div className="h-2 rounded-full bg-white/80 overflow-hidden mt-2 border border-sky-200/70">
              <div
                className={`h-full rounded-full ${
                  avgCrowd >= 68 ? 'bg-rose-500' : avgCrowd >= 45 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${avgCrowd}%` }}
              />
            </div>
          </div>
        </div>

        {/* Filter chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
          {[
            { id: 'all', label: `All Spots (${signals.length})` },
            { id: 'surge', label: '🔥 High Crowd / Trending' },
            { id: 'calm', label: '🌿 Calm Alternatives' },
            { id: 'open', label: `Open Now (${openSpots.length})` },
            { id: 'attraction', label: 'Attractions & Temples' },
            { id: 'food', label: 'Food & Cafes' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border whitespace-nowrap transition-all ${
                filter === f.id
                  ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-rose-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm font-bold text-slate-600">
          No spots match this live filter at {timeLabel}. Try switching to <strong>All Spots</strong>.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((spot) => {
            const inPlan = scheduledRefIds.has(spot.id);
            const barColor =
              spot.crowdPct >= 72
                ? 'bg-gradient-to-r from-orange-500 to-rose-600'
                : spot.crowdPct >= 45
                ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                : 'bg-gradient-to-r from-emerald-400 to-teal-500';

            return (
              <article
                key={`${spot.spotType}-${spot.id}`}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-rose-300 transition-all p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`text-[10px] font-extrabold uppercase tracking-wider border px-2 py-0.5 rounded-full ${
                        STATUS_STYLE[spot.statusTone] || STATUS_STYLE.slate
                      }`}
                    >
                      {spot.statusText}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold shrink-0">
                      {spot.trendDelta > 10 ? (
                        <TrendingUp className="w-3.5 h-3.5 text-rose-600" />
                      ) : spot.trendDelta < 0 ? (
                        <TrendingDown className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Minus className="w-3.5 h-3.5 text-slate-400" />
                      )}
                      <span
                        className={
                          spot.trendDelta > 10
                            ? 'text-rose-600'
                            : spot.trendDelta < 0
                            ? 'text-emerald-600'
                            : 'text-slate-500'
                        }
                      >
                        {spot.trendDelta > 0
                          ? `+${spot.trendDelta}%`
                          : spot.trendDelta < 0
                          ? `${spot.trendDelta}%`
                          : 'Calm'}
                      </span>
                    </span>
                  </div>

                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {spot.spotType === 'food' ? '🍽️ Dining' : '📍 Attraction'} · {spot.trendLabel}
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-900 mt-0.5 leading-snug">
                      {spot.name}
                    </h3>
                    <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{spot.neighborhood}</span>
                    </div>
                  </div>

                  {/* Crowd bar */}
                  <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="inline-flex items-center gap-1 text-slate-700">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        Crowd Level
                      </span>
                      <span className="tabular-nums text-slate-900">{spot.crowdPct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${spot.crowdPct}%` }} />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 font-semibold">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {spot.openRange}
                      </span>
                      <span>
                        {spot.waitMins > 0 ? `Est. wait ~${spot.waitMins} min` : 'No wait'}
                      </span>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-600 flex items-center justify-between gap-2">
                    <span>{spot.quietTip}</span>
                    <span className="font-bold text-slate-800 shrink-0 tabular-nums">
                      {spot.spotType === 'food'
                        ? `${formatINR(spot.avgCostForTwo)}/2`
                        : spot.entryFee > 0
                        ? formatINR(spot.entryFee)
                        : 'Free'}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-2.5 border-t border-slate-100 flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={inPlan}
                    onClick={() => onAddToPlan(safeDay, spot, spot.spotType)}
                    className={`flex-1 py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all ${
                      inPlan
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                    }`}
                  >
                    {inPlan ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> In Plan
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" /> Day {safeDay}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenMap()}
                    className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-sky-50 hover:border-sky-300 hover:text-sky-700"
                    title="Open Route Map"
                  >
                    <MapIcon className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onQuickLogExpense({
                        category: spot.spotType === 'food' ? 'food' : 'stop',
                        title: spot.name,
                        amount: spot.spotType === 'food' ? spot.avgCostForTwo || 400 : spot.entryFee || 0,
                        notes: `${spot.neighborhood} · Logged from Trending (${spot.crowdPct}% crowd)`,
                      })
                    }
                    className="p-2 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                    title="Log expense in Trip Notepad"
                  >
                    <NotebookPen className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
