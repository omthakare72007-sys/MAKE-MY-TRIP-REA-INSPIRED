import { useEffect, useMemo, useRef, useState } from 'react';
import {
  NotebookPen,
  Fuel,
  MapPin,
  UtensilsCrossed,
  Bed,
  Receipt,
  Plus,
  Trash2,
  Download,
  FileText,
  Gauge,
  Search,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { formatINR } from '../utils/geo';
import { FUEL_PRICES_BY_CITY } from '../data/fuelStops';

const CATEGORY_META = {
  fuel: { label: 'Fuel Refill', icon: Fuel, color: 'bg-red-100 text-red-700 border-red-200' },
  stop: { label: 'Stop / Ticket', icon: MapPin, color: 'bg-sky-100 text-sky-700 border-sky-200' },
  food: { label: 'Food & Chai', icon: UtensilsCrossed, color: 'bg-orange-100 text-orange-700 border-orange-200' },
  stay: { label: 'Stay / Dharmashala', icon: Bed, color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  other: { label: 'Toll / Ferry / Other', icon: Receipt, color: 'bg-violet-100 text-violet-700 border-violet-200' },
};

function currentLocalDateTimeInput() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function TripNotepadPanel({
  cityId,
  cityName,
  targetBudget,
  days,
  entries,
  scratchpad,
  prefill,
  onClearPrefill,
  onAddEntry,
  onDeleteEntry,
  onClearAllEntries,
  onScratchpadChange,
}) {
  const cityFuel = FUEL_PRICES_BY_CITY[cityId] || FUEL_PRICES_BY_CITY.default;

  const [category, setCategory] = useState('fuel');
  const [title, setTitle] = useState('');
  const [fuelType, setFuelType] = useState('Petrol');
  const [liters, setLiters] = useState('');
  const [pricePerUnit, setPricePerUnit] = useState(String(cityFuel.petrol));
  const [amount, setAmount] = useState('');
  const [odometer, setOdometer] = useState('');
  const [timestamp, setTimestamp] = useState(currentLocalDateTimeInput);
  const [notes, setNotes] = useState('');

  const [filterCat, setFilterCat] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  // Sync default unit price ONLY when city switches (never overwrite prefilled pump price!)
  const prevCityRef = useRef(cityId);
  useEffect(() => {
    if (prevCityRef.current === cityId) return;
    prevCityRef.current = cityId;
    const map = {
      Petrol: cityFuel.petrol,
      Diesel: cityFuel.diesel,
      CNG: cityFuel.cng,
      EV: cityFuel.ev,
    };
    setPricePerUnit(String(map[fuelType] ?? cityFuel.petrol));
  }, [cityId, cityFuel, fuelType]);

  const handleSelectFuelType = (ft) => {
    setFuelType(ft);
    const map = {
      Petrol: cityFuel.petrol,
      Diesel: cityFuel.diesel,
      CNG: cityFuel.cng,
      EV: cityFuel.ev,
    };
    setPricePerUnit(String(map[ft] ?? cityFuel.petrol));
  };

  // Apply quick-log prefill from Route Map fuel stops or Trending spots
  useEffect(() => {
    if (!prefill) return;
    setCategory(prefill.category || 'other');
    setTitle(prefill.title || '');
    if (prefill.fuelType) setFuelType(prefill.fuelType);
    if (prefill.pricePerUnit != null) setPricePerUnit(String(prefill.pricePerUnit));
    if (prefill.liters != null) setLiters(String(prefill.liters));
    if (prefill.amount != null) setAmount(String(prefill.amount));
    setNotes(prefill.notes || '');
    setTimestamp(currentLocalDateTimeInput());
    onClearPrefill?.();
  }, [prefill, onClearPrefill]);

  // Auto-calculate total for fuel refills when liters & rate are entered
  const computedFuelTotal = useMemo(() => {
    if (category !== 'fuel') return null;
    const l = parseFloat(liters);
    const r = parseFloat(pricePerUnit);
    if (Number.isFinite(l) && l > 0 && Number.isFinite(r) && r > 0) {
      return Math.round(l * r);
    }
    return null;
  }, [category, liters, pricePerUnit]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const numericAmount =
      category === 'fuel'
        ? parseFloat(amount) || computedFuelTotal || 0
        : parseFloat(amount) || 0;

    if (!title.trim() && numericAmount <= 0) return;

    onAddEntry({
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category,
      title: title.trim() || CATEGORY_META[category].label,
      amount: Math.max(0, Math.round(numericAmount)),
      fuelType: category === 'fuel' ? fuelType : null,
      liters: category === 'fuel' && parseFloat(liters) > 0 ? parseFloat(liters) : null,
      pricePerUnit:
        category === 'fuel' && parseFloat(pricePerUnit) > 0
          ? parseFloat(pricePerUnit)
          : null,
      odometer:
        category === 'fuel' && parseFloat(odometer) > 0 ? parseFloat(odometer) : null,
      timestamp: timestamp || currentLocalDateTimeInput(),
      notes: notes.trim(),
    });

    setTitle('');
    setLiters('');
    setAmount('');
    setOdometer('');
    setNotes('');
    setTimestamp(currentLocalDateTimeInput());
  };

  // Summary analytics including fuel refills and live mileage (km/L)
  const stats = useMemo(() => {
    const totalSpent = entries.reduce((s, e) => s + (e.amount || 0), 0);
    const fuelEntries = entries.filter((e) => e.category === 'fuel');
    const fuelSpent = fuelEntries.reduce((s, e) => s + (e.amount || 0), 0);
    const fuelLiters = fuelEntries.reduce((s, e) => s + (e.liters || 0), 0);

    const odoReadings = fuelEntries
      .filter((e) => Number.isFinite(e.odometer) && e.odometer > 0)
      .sort((a, b) => a.odometer - b.odometer);

    let avgMileage = null;
    if (odoReadings.length >= 2) {
      const dist = odoReadings[odoReadings.length - 1].odometer - odoReadings[0].odometer;
      const litUsed = odoReadings.slice(1).reduce((s, e) => s + (e.liters || 0), 0);
      if (dist > 0 && litUsed > 0) {
        avgMileage = dist / litUsed;
      }
    }

    const byCat = Object.keys(CATEGORY_META).reduce((acc, k) => {
      acc[k] = entries.filter((e) => e.category === k).reduce((s, e) => s + (e.amount || 0), 0);
      return acc;
    }, {});

    const delta = targetBudget - totalSpent;
    return {
      totalSpent,
      fuelSpent,
      fuelLiters,
      fuelCount: fuelEntries.length,
      avgMileage,
      byCat,
      delta,
      isOver: delta < 0,
      pct: targetBudget > 0 ? Math.round((totalSpent / targetBudget) * 100) : 0,
    };
  }, [entries, targetBudget]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries
      .filter((e) => filterCat === 'all' || e.category === filterCat)
      .filter(
        (e) =>
          !q ||
          (e.title || '').toLowerCase().includes(q) ||
          (e.notes || '').toLowerCase().includes(q) ||
          (e.fuelType || '').toLowerCase().includes(q)
      )
      .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
  }, [entries, filterCat, searchQuery]);

  const itineraryQuickStops = useMemo(
    () => days.flatMap((d) => d.stops.slice(0, 3)).slice(0, 6),
    [days]
  );

  const exportFile = (format) => {
    const safeCity = cityName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    let content = '';
    let mime = 'text/plain;charset=utf-8';
    let ext = 'txt';

    if (format === 'csv') {
      mime = 'text/csv;charset=utf-8';
      ext = 'csv';
      const header = 'Date/Time,Category,Title,Fuel Type,Qty (L/kWh),Rate (INR),Odometer (km),Total (INR),Notes';
      const rows = entries.map((e) =>
        [
          e.timestamp,
          CATEGORY_META[e.category]?.label || e.category,
          `"${(e.title || '').replace(/"/g, '""')}"`,
          e.fuelType || '',
          e.liters ?? '',
          e.pricePerUnit ?? '',
          e.odometer ?? '',
          e.amount ?? 0,
          `"${(e.notes || '').replace(/"/g, '""')}"`,
        ].join(',')
      );
      content = [header, ...rows].join('\n');
    } else {
      content = [
        `=== SafarPlan Trip Notepad: ${cityName} ===`,
        `Total Recorded: ${formatINR(stats.totalSpent)} / Target ${formatINR(targetBudget)}`,
        `Fuel Spent: ${formatINR(stats.fuelSpent)} (${stats.fuelLiters.toFixed(1)} L/kWh across ${stats.fuelCount} refill(s))`,
        stats.avgMileage ? `Estimated Mileage: ${stats.avgMileage.toFixed(1)} km/L` : null,
        '',
        '--- EXPENSE & REFILL LOG ---',
        ...entries.map(
          (e) =>
            `[${(e.timestamp || '').replace('T', ' ')}] ${CATEGORY_META[e.category]?.label || e.category}: ${e.title} — ${formatINR(e.amount)}${e.liters ? ` (${e.liters} ${e.fuelType === 'EV' ? 'kWh' : 'L'} @ ₹${e.pricePerUnit})` : ''}${e.odometer ? ` | Odo: ${e.odometer} km` : ''}${e.notes ? ` | Note: ${e.notes}` : ''}`
        ),
        '',
        '--- TRIP NOTES & REMINDERS ---',
        scratchpad || '(empty)',
      ]
        .filter((l) => l !== null && l !== undefined)
        .join('\n');
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `safarplan-${safeCity}-notepad.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Top KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div
          className={`rounded-2xl border p-4 shadow-sm ${
            stats.isOver
              ? 'bg-rose-50 border-rose-200'
              : 'bg-emerald-50 border-emerald-200'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-600">
            <span>Recorded Spend</span>
            {stats.isOver ? (
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            )}
          </div>
          <div className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">
            {formatINR(stats.totalSpent)}
          </div>
          <div className={`text-xs font-bold mt-0.5 tabular-nums ${stats.isOver ? 'text-rose-700' : 'text-emerald-700'}`}>
            {stats.isOver
              ? `${formatINR(Math.abs(stats.delta))} over target`
              : `${formatINR(stats.delta)} left of ${formatINR(targetBudget)}`}
          </div>
        </div>

        <div className="rounded-2xl border border-red-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-red-700">
            <span>Fuel Refills</span>
            <Fuel className="w-4 h-4" />
          </div>
          <div className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">
            {formatINR(stats.fuelSpent)}
          </div>
          <div className="text-xs text-slate-500 font-semibold mt-0.5 tabular-nums">
            {stats.fuelLiters.toFixed(1)} L/kWh · {stats.fuelCount} refill{stats.fuelCount !== 1 ? 's' : ''}
          </div>
        </div>

        <div className="rounded-2xl border border-sky-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-sky-700">
            <span>Avg Mileage</span>
            <Gauge className="w-4 h-4" />
          </div>
          <div className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">
            {stats.avgMileage ? `${stats.avgMileage.toFixed(1)} km/L` : '—'}
          </div>
          <div className="text-xs text-slate-500 font-semibold mt-0.5">
            {stats.avgMileage
              ? 'From logged odometer readings'
              : 'Log 2 refills with odometer km'}
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-amber-800">
            <span>Stops & Notes</span>
            <NotebookPen className="w-4 h-4" />
          </div>
          <div className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">
            {entries.length} logged
          </div>
          <div className="text-xs text-slate-500 font-semibold mt-0.5">
            Auto-saved locally for {cityName}
          </div>
        </div>
      </div>

      {/* Main Split: Record Form + Freeform Scratchpad | Notebook History */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-start">
        {/* Left: Add Expense / Refill Form + Scratchpad */}
        <div className="lg:col-span-2 space-y-4">
          <form
            onSubmit={handleSubmit}
            className="bg-[#FFFDF9] rounded-2xl border border-[#E5DAC7] shadow-sm p-4 sm:p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <NotebookPen className="w-4 h-4 text-amber-600" />
                Record Expense / Refill
              </h2>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {cityName}
              </span>
            </div>

            {/* Category selector */}
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-3 gap-1.5">
              {Object.entries(CATEGORY_META).map(([key, meta]) => {
                const Icon = meta.icon;
                const active = category === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategory(key)}
                    className={`px-2 py-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 transition-all ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-amber-300'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{meta.label.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>

            {/* Title / Station */}
            <label className="block">
              <span className="text-[11px] font-bold text-slate-600">
                {category === 'fuel'
                  ? 'Fuel Station / Pump Name'
                  : category === 'stop'
                  ? 'Stop / Temple / Attraction Name'
                  : category === 'food'
                  ? 'Restaurant / Chai Stall'
                  : category === 'stay'
                  ? 'Hotel / Dharmashala Name'
                  : 'Expense Description'}
              </span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  category === 'fuel'
                    ? 'e.g. IndianOil Deccan Pump'
                    : 'e.g. Shaniwar Wada ticket / Misal breakfast'
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-sky-400"
              />
            </label>

            {/* Quick-fill chips from planned itinerary stops */}
            {category !== 'fuel' && itineraryQuickStops.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {itineraryQuickStops.map((s) => (
                  <button
                    key={s.uid}
                    type="button"
                    onClick={() => {
                      setTitle(s.name);
                      setCategory(s.type === 'food' ? 'food' : 'stop');
                      setAmount(
                        String(s.type === 'food' ? s.avgCostForTwo || 400 : s.entryFee || 0)
                      );
                    }}
                    className="text-[10px] font-bold bg-slate-100 hover:bg-sky-100 text-slate-700 hover:text-sky-800 px-2 py-1 rounded-full transition-colors truncate max-w-[160px]"
                  >
                    + {s.name}
                  </button>
                ))}
              </div>
            )}

            {/* Fuel-specific fields */}
            {category === 'fuel' && (
              <div className="rounded-xl bg-red-50/60 border border-red-100 p-3 space-y-2.5">
                <div className="grid grid-cols-4 gap-1">
                  {['Petrol', 'Diesel', 'CNG', 'EV'].map((ft) => (
                    <button
                      key={ft}
                      type="button"
                      onClick={() => handleSelectFuelType(ft)}
                      className={`py-1.5 rounded-lg text-[11px] font-bold border ${
                        fuelType === ft
                          ? 'bg-red-600 text-white border-red-600'
                          : 'bg-white text-slate-700 border-red-200'
                      }`}
                    >
                      {ft}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <label className="block">
                    <span className="text-[10px] font-bold text-slate-600">
                      {fuelType === 'EV' ? 'Units (kWh)' : 'Liters / kg'}
                    </span>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={liters}
                      onChange={(e) => setLiters(e.target.value)}
                      placeholder="12.5"
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums focus:outline-none focus:border-red-400"
                    />
                  </label>

                  <label className="block">
                    <span className="text-[10px] font-bold text-slate-600">₹ / Unit</span>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={pricePerUnit}
                      onChange={(e) => setPricePerUnit(e.target.value)}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums focus:outline-none focus:border-red-400"
                    />
                  </label>

                  <label className="block">
                    <span className="text-[10px] font-bold text-slate-600">Odometer km</span>
                    <input
                      type="number"
                      min="0"
                      value={odometer}
                      onChange={(e) => setOdometer(e.target.value)}
                      placeholder="opt."
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums focus:outline-none focus:border-red-400"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Total Cost + Date/Time */}
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="text-[11px] font-bold text-slate-600">
                  Total Cost (₹)
                  {computedFuelTotal ? (
                    <span className="text-red-600 ml-1">(auto: ₹{computedFuelTotal})</span>
                  ) : null}
                </span>
                <input
                  type="number"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder={computedFuelTotal ? String(computedFuelTotal) : '0'}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-extrabold tabular-nums text-slate-900 focus:outline-none focus:border-sky-400"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-bold text-slate-600">When (Date & Time)</span>
                <input
                  type="datetime-local"
                  value={timestamp}
                  onChange={(e) => setTimestamp(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] font-semibold text-slate-800 focus:outline-none focus:border-sky-400"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-[11px] font-bold text-slate-600">Notes (optional)</span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Receipt #, paid via UPI/cash, air check done, darshan token..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-sky-400"
              />
            </label>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-md shadow-orange-200 transition-all"
            >
              <Plus className="w-4 h-4" />
              Save to Trip Notepad
            </button>
          </form>

          {/* Lined Freeform Scratchpad */}
          <div className="rounded-2xl border border-amber-300/90 bg-amber-50/80 shadow-sm p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                <FileText className="w-4 h-4" />
                Freeform Travel Scratchpad
              </h3>
              <span className="text-[10px] font-bold text-amber-700">Auto-saved</span>
            </div>
            <textarea
              rows={7}
              value={scratchpad}
              onChange={(e) => onScratchpadChange(e.target.value)}
              placeholder={`Write anything for your ${cityName} trip...\n• Temple darshan slot & locker number\n• Hotel check-in contact\n• Items to pack or buy\n• Fuel station stops on highway`}
              className="w-full rounded-xl border border-amber-200 bg-white/90 px-3.5 py-2.5 text-xs text-slate-800 leading-6 focus:outline-none focus:border-amber-400 resize-y"
              style={{
                backgroundImage: 'linear-gradient(transparent 23px, #fde68a55 24px)',
                backgroundSize: '100% 24px',
              }}
            />
          </div>
        </div>

        {/* Right: Chronological Notebook Log + Category Totals */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Trip Ledger & Refill History
              </h2>
              <p className="text-xs text-slate-500">
                Every logged fuel refill, stop fee, meal & stay for {cityName}
              </p>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => exportFile('csv')}
                disabled={entries.length === 0}
                className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-sky-300 bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1 disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
              <button
                type="button"
                onClick={() => exportFile('txt')}
                disabled={entries.length === 0 && !scratchpad}
                className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-amber-300 bg-amber-50 text-xs font-bold text-amber-800 flex items-center gap-1 disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5" /> TXT
              </button>
              {entries.length > 0 && !confirmClear && (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="px-3 py-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold"
                >
                  Clear
                </button>
              )}
              {confirmClear && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllEntries();
                      setConfirmClear(false);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold"
                  >
                    Confirm Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-2 py-1.5 rounded-lg bg-slate-200 text-slate-700 text-xs font-bold"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Mini category breakdown pills */}
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(CATEGORY_META).map(([k, meta]) => (
              <div
                key={k}
                className={`text-[11px] font-bold border px-2.5 py-1 rounded-full tabular-nums ${meta.color}`}
              >
                {meta.label}: {formatINR(stats.byCat[k] || 0)}
              </div>
            ))}
          </div>

          {/* Search & Category filter */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex items-center gap-2 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search station, stop, or note..."
                className="w-full bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {[
                { id: 'all', label: 'All' },
                { id: 'fuel', label: 'Fuel' },
                { id: 'stop', label: 'Stops' },
                { id: 'food', label: 'Food' },
                { id: 'stay', label: 'Stay' },
                { id: 'other', label: 'Other' },
              ].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setFilterCat(c.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border whitespace-nowrap ${
                    filterCat === c.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Entries list */}
          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
            {filteredEntries.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-1.5">
                <p className="text-sm font-bold text-slate-700">Your trip notepad is empty.</p>
                <p className="text-xs text-slate-500">
                  Log a fuel refill from the form on the left, or click{' '}
                  <strong>Log Refill</strong> on any petrol pump in the <strong>Best Route Map</strong> tab.
                </p>
              </div>
            ) : (
              filteredEntries.map((entry) => {
                const meta = CATEGORY_META[entry.category] || CATEGORY_META.other;
                const Icon = meta.icon;
                const formattedTime = (entry.timestamp || '').replace('T', ' · ');
                return (
                  <div
                    key={entry.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex items-start justify-between gap-3 hover:border-amber-300 transition-colors"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${meta.color}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-extrabold text-slate-900">
                            {entry.title}
                          </span>
                          {entry.fuelType && (
                            <span className="text-[10px] font-bold bg-red-600 text-white px-1.5 py-0.5 rounded">
                              {entry.fuelType}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {meta.label} · {formattedTime}
                        </div>
                        {(entry.liters || entry.odometer) && (
                          <div className="text-[11px] font-semibold text-slate-700 mt-1 tabular-nums">
                            {entry.liters
                              ? `${entry.liters} ${entry.fuelType === 'EV' ? 'kWh' : 'L'} @ ₹${entry.pricePerUnit}`
                              : ''}
                            {entry.liters && entry.odometer ? ' · ' : ''}
                            {entry.odometer ? `Odometer: ${entry.odometer.toLocaleString('en-IN')} km` : ''}
                          </div>
                        )}
                        {entry.notes && (
                          <div className="text-xs text-slate-600 mt-1 italic">
                            “{entry.notes}”
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                        {formatINR(entry.amount)}
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50"
                        title="Delete entry"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
