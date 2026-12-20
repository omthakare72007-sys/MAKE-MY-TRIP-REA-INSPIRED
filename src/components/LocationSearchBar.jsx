import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, MapPin, Globe, Loader2, X, UtensilsCrossed } from 'lucide-react';
import { dataService } from '../data/dataService';
import { searchIndiaViaNominatim } from '../data/dynamicCityBuilder';
import { AUTHENTIC_FOOD_BY_CITY } from '../data/indiaLocations';

const TYPE_BADGE = {
  temple: '🛕 Temple',
  trekking: '🥾 Trek',
  beach: '🏖️ Beach',
  heritage: '🏛️ Heritage',
  food: '🍛 Food',
  relax: '♿ Calm',
};

export default function LocationSearchBar({ currentCity, onSelectDestination }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [remoteResults, setRemoteResults] = useState([]);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const wrapRef = useRef(null);

  const allLocal = useMemo(() => dataService.listAllSearchableDestinations(), []);

  const localMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allLocal.slice(0, 12);
    return allLocal.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.state.toLowerCase().includes(q) ||
        (item.tripTypes || []).some((t) => t.toLowerCase().includes(q)) ||
        (AUTHENTIC_FOOD_BY_CITY[item.id]?.dishes || []).some((d) =>
          d.name.toLowerCase().includes(q)
        )
    );
  }, [allLocal, query]);

  // Close on outside click
  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Debounced live OpenStreetMap Nominatim search across India when query >= 3 chars
  useEffect(() => {
    const clean = query.trim();
    if (!open || clean.length < 3) {
      setRemoteResults([]);
      setLoadingRemote(false);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    const timer = setTimeout(() => {
      setLoadingRemote(true);
      searchIndiaViaNominatim(clean, controller.signal)
        .then((rows) => {
          if (cancelled) return;
          const existingIds = new Set(localMatches.map((m) => m.name.toLowerCase()));
          setRemoteResults(rows.filter((r) => !existingIds.has(r.name.toLowerCase())));
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setLoadingRemote(false);
        });
    }, 380);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open, localMatches]);

  const handleChoose = (dest) => {
    onSelectDestination(dest);
    setQuery('');
    setOpen(false);
  };

  return (
    <div ref={wrapRef} className="relative w-full">
      <div className="flex items-center gap-2.5 bg-[#FFFDF9] text-[#241C16] rounded-xl border-2 border-[#D4A24C]/80 focus-within:border-[#F4DFAD] shadow-xl px-4 py-3">
        <Search className="w-5 h-5 text-[#B44C2B] shrink-0" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setOpen(false);
            } else if (e.key === 'Enter' && open) {
              const first = localMatches[0] || remoteResults[0];
              if (first) {
                e.preventDefault();
                handleChoose(first);
              }
            }
          }}
          aria-label="Search destinations across India"
          placeholder={`Search any city in India (currently: ${currentCity.name}, ${currentCity.state}) — e.g. Varanasi, Manali, Tirupati, Kochi...`}
          className="w-full bg-transparent text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="p-1 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold bg-[#FAF3E6] text-[#7A4F0B] border border-[#DFC793] px-2.5 py-1 rounded-lg shrink-0">
          <MapPin className="w-3.5 h-3.5 text-[#B44C2B]" />
          {currentCity.name}
        </span>
      </div>

      {/* Dropdown */}
      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 mt-2 bg-[#FFFDF9] rounded-2xl shadow-2xl border border-[#D8C7AA] overflow-hidden z-50 max-h-[380px] overflow-y-auto"
        >
          <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
            <span>
              {query.trim()
                ? `India matches for "${query.trim()}"`
                : 'Popular Destinations Across India (21 Instant + Live Search)'}
            </span>
            {loadingRemote && (
              <span className="inline-flex items-center gap-1 text-sky-600 normal-case">
                <Loader2 className="w-3 h-3 animate-spin" /> Searching India...
              </span>
            )}
          </div>

          {localMatches.length > 0 && (
            <div className="divide-y divide-slate-100">
              {localMatches.map((dest) => {
                const foodPreview = AUTHENTIC_FOOD_BY_CITY[dest.id]?.dishes?.[0]?.name;
                return (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => handleChoose(dest)}
                    className="w-full px-4 py-2.5 text-left hover:bg-sky-50/80 transition-colors flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-sky-600 shrink-0" />
                        <span className="text-sm font-extrabold text-slate-900">{dest.name}</span>
                        <span className="text-xs font-medium text-slate-500">{dest.state}</span>
                        {dest.id === currentCity.id && (
                          <span className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded">
                            Active
                          </span>
                        )}
                      </div>
                      {foodPreview && (
                        <div className="text-[11px] text-orange-700 flex items-center gap-1 mt-0.5 pl-6 truncate">
                          <UtensilsCrossed className="w-3 h-3 shrink-0" />
                          <span>Famous: {foodPreview}</span>
                        </div>
                      )}
                    </div>

                    <div className="hidden sm:flex items-center gap-1 flex-wrap justify-end shrink-0">
                      {(dest.tripTypes || []).slice(0, 3).map((t) => (
                        <span
                          key={t}
                          className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full"
                        >
                          {TYPE_BADGE[t] || t}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Remote OpenStreetMap India results */}
          {remoteResults.length > 0 && (
            <div className="border-t border-slate-200">
              <div className="px-4 py-1.5 bg-indigo-50 text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                Live India Locations (OpenStreetMap)
              </div>
              <div className="divide-y divide-slate-100">
                {remoteResults.map((dest) => (
                  <button
                    key={`${dest.id}-${dest.lat}`}
                    type="button"
                    onClick={() => handleChoose(dest)}
                    className="w-full px-4 py-2.5 text-left hover:bg-indigo-50/70 transition-colors flex items-start gap-2.5"
                  >
                    <Globe className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-slate-900">
                        {dest.name}{' '}
                        <span className="text-xs font-medium text-slate-500">· {dest.state}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{dest.displayName}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {localMatches.length === 0 && remoteResults.length === 0 && !loadingRemote && (
            <div className="px-4 py-6 text-center text-xs text-slate-500">
              {query.trim().length < 3
                ? 'Type at least 3 letters to search any town or city in India.'
                : 'No matching Indian location found. Try a nearby city name like Nashik, Hampi, Shirdi, or Madurai.'}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
