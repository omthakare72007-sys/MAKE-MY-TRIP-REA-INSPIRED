# SafarPlan — Clean-Room Travel, Route & Budget Planner

An original, responsive travel-planning web application built from scratch with **React**, **Vite**, **Tailwind CSS**, and **Leaflet + OpenStreetMap**. Runs immediately out of the box with zero API keys required.

## Features
- **Multi-City Support:** Preloaded with **Pune** (default), **Goa**, and **Jaipur** with rich local JSON datasets.
- **Top-Rated Nearby Hotels:** Ranked by a combined score (`40% Proximity · 40% Rating · 20% Review Volume`) relative to your chosen city hub, with price, rating, free-cancellation, and sort filters.
- **Food & Dining Ratings:** Nearby restaurants with distances dynamically calculated from your selected hotel, cuisine chips, pure-veg / non-veg tags, review counts, and cost for two.
- **Interactive Travel Plans:** Day-by-day itinerary generator (`1–5` days) tailored to group size and interests (`heritage`, `food`, `nightlife`, `nature`, `budget`). Add attractions/restaurants, remove stops, or reorder stops anytime.
- **Best Route Optimization:** Interactive Leaflet + OpenStreetMap map with a client-side **Nearest-Neighbor + 2-opt TSP** heuristic plotting hotel anchor, attractions, and dining stops with leg-by-leg distance, travel time, and ride fare estimates. Toggle between optimized and original order to compare distance saved.
- **Live Budget Planner (INR ₹):** Real-time breakdown across **Stay**, **Food**, **Local Transport**, **Tickets & Activities**, and a **10% Safety Buffer**, complete with target budget progress bars, over-budget warnings, and actionable savings tips.

## Project Structure
```text
src/
├── data/
│   ├── cities.js            # City metadata, hubs, transport & meal rates
│   ├── hotels.js            # Local hotel catalog (Pune, Goa, Jaipur)
│   ├── restaurants.js       # Local dining catalog
│   ├── attractions.js       # Local attractions catalog
│   └── dataService.js       # Pluggable data-access layer (ready for live APIs)
├── utils/
│   ├── geo.js               # Haversine distance, ranking scores, INR/distance formatters
│   ├── routeOptimizer.js    # Nearest-Neighbor + 2-opt TSP heuristic
│   ├── itineraryGenerator.js# Spatial day-by-day itinerary builder
│   └── budgetCalculator.js  # Live INR budget breakdown & saving tips
└── components/
    ├── Header.jsx
    ├── TripHeroControls.jsx
    ├── OverviewStrip.jsx
    ├── TabNav.jsx
    ├── ItineraryPanel.jsx
    ├── HotelsPanel.jsx
    ├── FoodPanel.jsx
    ├── RouteMapPanel.jsx
    └── BudgetPanel.jsx
```

## Run Locally
```powershell
npm.cmd install
npm.cmd run dev
```
(Or use `npm install` and `npm run dev` in Command Prompt / terminals with PowerShell script execution enabled.)

## Build for Production
```powershell
npm.cmd run build
npm.cmd run preview
```

## Plugging in Real APIs Later
All UI components consume data strictly through [`src/data/dataService.js`](src/data/dataService.js). Replace `mockProvider` with an adapter backed by Google Places, Foursquare, or OSRM routing without modifying any React components.
