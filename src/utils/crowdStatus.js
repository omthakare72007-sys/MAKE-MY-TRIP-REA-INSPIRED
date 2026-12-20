/**
 * Simulates current spot status & crowd movement patterns based on the user's
 * local clock hour and each place's best time slot / review popularity.
 *
 * Clearly surfaced in the UI as estimated patterns (not live sensor feeds).
 */

function slotHours(bestTime) {
  switch (bestTime) {
    case 'morning':
      return { open: 6, close: 18, peak: [7, 8, 9, 10, 17] };
    case 'breakfast':
      return { open: 7, close: 22, peak: [8, 9, 10, 19] };
    case 'afternoon':
    case 'lunch':
      return { open: 10, close: 21, peak: [12, 13, 14, 15] };
    case 'snacks':
      return { open: 9, close: 22, peak: [16, 17, 18, 19] };
    case 'evening':
      return { open: 6, close: 22, peak: [16, 17, 18, 19, 20] };
    case 'dinner':
      return { open: 11, close: 23.5, peak: [19, 20, 21, 22] };
    case 'night':
    case 'nightlife':
      return { open: 12, close: 24, peak: [19, 20, 21, 22, 23] };
    default:
      return { open: 7, close: 21, peak: [9, 10, 17, 18] };
  }
}

function deterministicJitter(id) {
  let hash = 0;
  for (let i = 0; i < (id || '').length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) % 997;
  }
  return hash % 17; // 0..16
}

function formatHour(h) {
  const hr = Math.floor(h) % 24;
  const min = h % 1 === 0.5 ? '30' : '00';
  const suffix = hr >= 12 ? 'PM' : 'AM';
  const h12 = hr % 12 === 0 ? 12 : hr % 12;
  return `${h12}:${min} ${suffix}`;
}

export function computeLiveCrowdSignals(attractions = [], restaurants = [], nowDate = new Date()) {
  const hour = nowDate.getHours() + nowDate.getMinutes() / 60;
  const intHour = Math.floor(hour);

  const combined = [
    ...attractions.map((a) => ({
      ...a,
      spotType: 'attraction',
      slotKey: a.bestTime || 'morning',
    })),
    ...restaurants.map((r) => ({
      ...r,
      spotType: 'food',
      slotKey: r.bestFor || 'dinner',
      entryFee: 0,
    })),
  ];

  const maxReviews = Math.max(1000, ...combined.map((s) => s.reviewCount || 1000));

  const enriched = combined.map((spot) => {
    const { open, close, peak } = slotHours(spot.slotKey);
    const isOpen = hour >= open && hour < close;
    const isClosingSoon = isOpen && close - hour <= 1.25;
    const popularityFactor = Math.min(1, Math.log10((spot.reviewCount || 500) + 100) / Math.log10(maxReviews + 100));
    const jitter = deterministicJitter(spot.id);

    let crowdPct = 15;
    if (isOpen) {
      if (peak.includes(intHour)) {
        crowdPct = 66 + popularityFactor * 24 + (jitter - 6);
      } else if (peak.includes(intHour + 1) || peak.includes(intHour - 1)) {
        crowdPct = 44 + popularityFactor * 22 + (jitter - 6);
      } else {
        crowdPct = 22 + popularityFactor * 18 + (jitter - 8);
      }
    } else {
      crowdPct = 8 + Math.round(jitter / 3);
    }
    crowdPct = Math.max(5, Math.min(96, Math.round(crowdPct)));

    // Crowd movement direction vs next hour
    const isRising = isOpen && peak.includes(intHour + 1) && !peak.includes(intHour);
    const isPeak = isOpen && crowdPct >= 70;
    const isCooling = isOpen && peak.includes(intHour - 1) && !peak.includes(intHour) && !peak.includes(intHour + 1);

    let trendLabel = 'Steady';
    let trendDelta = 4 + (jitter % 6);
    if (!isOpen) {
      trendLabel = 'Quiet / Closed';
      trendDelta = 0;
    } else if (isPeak) {
      trendLabel = 'Heavy Surge';
      trendDelta = 24 + (jitter % 19);
    } else if (isRising) {
      trendLabel = 'Crowd Rising';
      trendDelta = 15 + (jitter % 14);
    } else if (isCooling) {
      trendLabel = 'Easing Out';
      trendDelta = -(8 + (jitter % 10));
    }

    let statusText = 'OPEN · Calm';
    let statusTone = 'emerald';
    if (!isOpen) {
      statusText = `CLOSED · Opens ${formatHour(open)}`;
      statusTone = 'slate';
    } else if (isClosingSoon) {
      statusText = `CLOSING SOON · ${formatHour(close)}`;
      statusTone = 'amber';
    } else if (crowdPct >= 74) {
      statusText = 'OPEN · Peak Crowd';
      statusTone = 'rose';
    } else if (crowdPct >= 48) {
      statusText = 'OPEN · Busy Now';
      statusTone = 'amber';
    }

    const waitMins = !isOpen
      ? 0
      : crowdPct >= 80
      ? 25 + (jitter % 15)
      : crowdPct >= 62
      ? 12 + (jitter % 10)
      : crowdPct >= 42
      ? 5 + (jitter % 6)
      : 0;

    const quietTip =
      spot.slotKey === 'morning'
        ? 'Quietest: 6:15 AM – 8:00 AM'
        : spot.slotKey === 'evening' || spot.slotKey === 'night' || spot.slotKey === 'nightlife'
        ? 'Quietest: 4:00 PM – 5:30 PM'
        : 'Quietest: 11:00 AM – 12:15 PM or 3:30 PM – 5:00 PM';

    const trendingScore = Math.round(crowdPct * 0.55 + popularityFactor * 35 + (isOpen ? 10 : 0));

    return {
      ...spot,
      isOpen,
      isClosingSoon,
      crowdPct,
      trendLabel,
      trendDelta,
      statusText,
      statusTone,
      waitMins,
      quietTip,
      openRange: `${formatHour(open)} – ${formatHour(close)}`,
      trendingScore,
    };
  });

  return enriched.sort((a, b) => b.trendingScore - a.trendingScore);
}
