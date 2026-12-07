# RailGaadi — Product Requirements Document (PRD)

**Version:** 1.0  
**Product:** RailGaadi  
**Platform:** Responsive Web Application / PWA  
**Market:** India  
**Status:** MVP Planning  
**Audience:** Product Managers, UI/UX Designers, Frontend Engineers, Backend Engineers, QA Engineers and DevOps Engineers.

---

# 1. PRODUCT VISION

## 1.1 Product Overview

RailGaadi is an intelligent railway tracking and travel companion application designed to transform traditional train tracking into an immersive, information-rich travel experience.

The application combines real-time railway information, interactive geospatial visualization, journey analytics, weather intelligence and geographical context into a unified interface.

Instead of displaying only a train's current status, RailGaadi helps passengers understand their entire journey.

Users can:

- Search for trains using their name or number.
- Track train locations on an interactive India railway map.
- Visualize completed and remaining routes.
- Monitor arrival estimates and delays.
- Explore journey statistics and historical station timings.
- Check weather conditions along their route.
- Discover geographical landmarks, rivers, mountains, bridges and nearby attractions.
- Share live journey information.
- Save favourite trains and access recent searches.

The product should feel like a premium travel application rather than a conventional railway information website.

## 1.2 Problem Statement

Existing train tracking experiences often suffer from fragmented information and outdated interfaces.

Passengers frequently need to switch between multiple services to understand:

1. Where their train is currently located.
2. Whether it is running late.
3. When it will reach the next station.
4. How much of the journey is completed.
5. What weather conditions exist along the route.
6. What geographical features surround their journey.

Traditional railway interfaces also tend to prioritize information density over usability.

RailGaadi solves these problems by bringing railway tracking, maps, analytics and travel intelligence together.

## 1.3 Target Audience

**Primary audience**

- Daily railway commuters.
- Long-distance train passengers.
- Families tracking travelling members.
- Railway enthusiasts.
- Students and professionals travelling between cities.

**Secondary audience**

- Travel planners.
- Railway information websites.
- Developers interested in railway data.
- Tourism and geographical information enthusiasts.

## 1.4 Product Goals

### Primary goals

1. Provide a reliable train-tracking experience.
2. Visualize railway journeys through an immersive interactive map.
3. Make journey progress and delay information easy to understand.
4. Provide useful geographical and weather information.
5. Create a premium, responsive user experience.

### Secondary goals

- Encourage users to save favourite trains.
- Increase repeat visits through recent searches.
- Enable frictionless sharing.
- Establish an architecture that can support future commercial features.

## 1.5 Success Metrics

| Metric                          | Initial target                    |
| ------------------------------- | --------------------------------- |
| Search response time            | < 500 ms for cached results       |
| Cached live-status API response | < 1 second                        |
| Map initial rendering           | < 3 seconds on supported devices  |
| Core Web Vitals                 | Good                              |
| Search success rate             | > 95%                             |
| Application availability        | 99.5% MVP target                  |
| Live data freshness             | Display actual provider timestamp |
| Mobile usability                | Fully responsive                  |
| API failure recovery            | Graceful fallback                 |

Targets are engineering objectives, not guarantees. Actual railway-data freshness depends on the upstream provider.

---

# 2. USER PERSONAS

## 2.1 Daily Commuter

**Profile:** Regularly travels using the same train.

Goals:

- Check current train location.
- Know whether the train is delayed.
- Estimate arrival time.
- Quickly access favourite trains.

Pain points:

- Repeatedly searching for the same train.
- Uncertainty about arrival times.
- Difficult-to-read railway interfaces.

## 2.2 Long-Distance Traveller

**Profile:** Travels between major Indian cities.

Goals:

- Monitor the complete journey.
- Understand remaining distance.
- Check upcoming station timings.
- Monitor weather at upcoming destinations.

Pain points:

- Limited journey context.
- Difficulty understanding route progress.
- Fragmented weather information.

## 2.3 Family Member Tracking a Passenger

Goals:

- Track a family member's train.
- Share the journey with others.
- Estimate arrival time.
- Check the last update.

Pain points:

- Uncertainty about the passenger's location.
- Inconsistent tracking information.

## 2.4 Railway Enthusiast

Goals:

- Explore railway routes.
- Observe geographical features.
- Understand elevation changes.
- Analyze journey statistics.

Pain points:

- Limited geographical visualization.
- Lack of journey analytics.

---

# 3. FUNCTIONAL REQUIREMENTS

# 3.1 LIVE TRAIN TRACKING

### Description

The core functionality of RailGaadi. Users can search for a train and view its live running information.

### Features

**FR-001: Train Search**

Allow searching by:

- Train number.
- Train name.

Requirements:

- Search input should support partial names and exact train numbers.
- Provide debounced suggestions.
- Display matching train name and number.
- Support keyboard navigation.
- Display recent searches.
- Highlight matching characters.

User story:

As a passenger, I want to search using a train name or number so that I can quickly access its running status.

Validation:

- Trim whitespace.
- Reject empty searches.
- Limit input length.
- Normalize supported search characters.
- Validate train-number format where applicable.

Edge cases:

- No matching trains.
- Multiple trains with similar names.
- Invalid train number.
- Provider unavailable.
- Train not operating on the selected date.

Empty state:  
"Search for a train to explore its live journey."

**FR-002: Live Train Location**

Display the latest available train position on the interactive map.

Requirements:

- Retrieve current railway running information.
- Resolve the train's geographical coordinates.
- Display a custom train marker.
- Show current station and next station.
- Distinguish provider-reported positions from interpolated positions.
- Never present an estimated position as an exact GPS location.

**FR-003: Running Status**

Supported statuses:

- On Time.
- Delayed.
- Early.
- Not Started.
- Arrived.
- Completed.
- Cancelled.
- Rescheduled.
- Unknown.

Requirements:

- Show delay duration when available.
- Display the source update timestamp.
- Use text and icons rather than relying only on color.

**FR-004: Upcoming Station ETA**

Display:

- Station name.
- Scheduled arrival.
- Estimated arrival.
- Delay.
- Distance remaining where available.
- Arrival/departure status.

**FR-005: Journey Progress**

Calculate journey completion using route distance.

Formula:

Progress = (Completed Route Distance / Total Route Distance) × 100

Requirements:

- Display percentage.
- Display completed and remaining distance.
- Account for repeated stations and route variations.
- Use the provider's reported progress when available.
- Mark derived values as estimates.

**FR-006: Auto Refresh**

Requirements:

- Refresh active tracking information periodically.
- Recommended default interval: 30–60 seconds, subject to provider limits.
- Pause or reduce refresh when the page is hidden.
- Prevent overlapping requests.
- Provide manual refresh.
- Show last successful update time.
- Implement exponential backoff on failures.

**FR-007: Share Live Journey**

Generate a shareable URL containing the train identifier and journey date.

Requirements:

- Use a read-only public tracking page.
- Do not expose user account information.
- Retrieve fresh tracking information when the link is opened.
- Display a timestamp indicating data freshness.
- Handle expired or unavailable journeys gracefully.

User flow:

1. Search train.
2. Open tracking dashboard.
3. Click Share Journey.
4. Copy the generated URL.
5. Recipient opens the link.
6. Application loads the journey.

---

# 3.2 IMMERSIVE JOURNEY MAP

### Description

An interactive India railway map is the central visual experience of RailGaadi.

Technology:

- MapLibre GL JS.
- MapTiler.
- Turf.js.

**FR-008: Full-Screen Interactive Map**

Requirements:

- Provide a full-screen map mode.
- Support mobile and desktop.
- Render the selected train route.
- Display station markers.
- Display the train's current position.
- Support zoom, pan, rotation and pitch.
- Provide map attribution.

**FR-009: Railway Route Visualization**

Represent the journey using:

- Completed route.
- Remaining route.
- Station points.
- Current station.
- Train position.

Visual hierarchy:

1. Train marker.
2. Current station.
3. Completed route.
4. Remaining route.
5. Intermediate stations.

Route geometry should come from a verified railway-route dataset or provider response.

Do not assume that straight-line connections between stations accurately represent railway tracks.

**FR-010: Animated Train Marker**

Requirements:

- Custom SVG-based train marker.
- Smooth position interpolation.
- Direction-aware rotation when heading data is available.
- Smooth transitions between position updates.
- No artificial movement when reliable position data is unavailable.

**FR-011: Camera Follow Mode**

Requirements:

- Provide a follow-train control.
- Automatically center the train.
- Maintain an appropriate zoom level.
- Allow users to disable follow mode by manually moving the map.
- Restore follow mode through a dedicated button.

**FR-012: Map Controls**

Controls:

- Zoom in/out.
- Reset bearing.
- Recenter train.
- Follow mode.
- Full-screen toggle.
- Route visibility.
- Station visibility.

**FR-013: Map Theme**

Primary map style:

- Premium dark map.
- Muted geographical details.
- Highlighted railway route.
- Distinct station markers.
- High-contrast train marker.

The application interface itself will use the white theme by default.

**FR-014: Map Loading**

Requirements:

- Render a map skeleton.
- Load map styles asynchronously.
- Load route geometry separately.
- Load station markers progressively.
- Avoid blocking the complete application while map tiles load.
- Handle failed map-style requests.

---

# 3.3 JOURNEY ANALYTICS

### Description

Convert railway tracking information into useful journey insights.

**FR-015: Journey Completion**

Display:

- Completion percentage.
- Distance travelled.
- Distance remaining.
- Total route distance.
- Current journey stage.

**FR-016: Live Delay Analysis**

Display:

- Current delay.
- Scheduled versus estimated arrival.
- Delay changes at successive stations.
- Overall delay summary.

Do not claim predictive accuracy beyond the available source data.

**FR-017: Distance Analytics**

Provide:

- Total route distance.
- Distance covered.
- Remaining distance.
- Distance between stations.
- Route completion percentage.

Use Turf.js for appropriate geospatial calculations.

**FR-018: Elevation Profile**

Use OpenTopography elevation data where available.

Requirements:

- Retrieve elevation samples along the route.
- Render an elevation chart.
- Display highest sampled elevation.
- Display elevation variation.
- Identify approximate elevation changes.
- Handle missing elevation samples.

Important:  
Elevation sampling along a route geometry provides geographical elevation estimates. It does not necessarily represent the precise elevation of the railway track.

**FR-019: Travel Timeline**

Display a chronological journey timeline.

Information:

- Departure.
- Station arrivals.
- Station departures.
- Delays.
- Current position.
- Upcoming stations.
- Destination arrival.

Use separate visual states:

- Completed.
- Current.
- Upcoming.

**FR-020: Station Arrival History**

Display:

- Station name.
- Scheduled arrival.
- Actual or estimated arrival.
- Departure time.
- Delay.
- Data availability.

Clearly distinguish actual, estimated and scheduled times.

**FR-021: Journey Statistics Dashboard**

Cards:

1. Journey completion.
2. Total distance.
3. Distance remaining.
4. Current delay.
5. Highest elevation.
6. Number of stations.
7. Last updated time.

**FR-022: Route Summary**

Display:

- Starting station.
- Destination.
- Total stations.
- Total distance.
- Scheduled journey duration.
- Current running status.
- Route summary.

---

# 3.4 SMART TRAVEL COMPANION

### Description

Provide geographical and environmental information related to the train's journey.

Technology:

- OpenWeather.
- OpenTopography.
- Overpass API.
- MapTiler.
- Turf.js.

**FR-023: Current Station Weather**

Display:

- Temperature.
- Feels-like temperature, if available.
- Humidity.
- Wind speed.
- Weather condition.
- Rain information.

**FR-024: Next Station Weather**

Retrieve weather information for the next station.

Requirements:

- Resolve station coordinates.
- Retrieve the closest applicable forecast.
- Display forecast time.
- Clearly distinguish forecast from current conditions.

**FR-025: Destination Weather**

Display destination weather separately.

**FR-026: Rain Forecast Along Route**

Requirements:

- Generate representative geographic sample points along the route.
- Retrieve forecast information for those locations.
- Visualize potential rain conditions.
- Display forecast validity time.
- Avoid treating sparse sample points as a complete weather observation of the railway route.

**FR-027: Geographical Discoveries**

Use Overpass API and OpenStreetMap data.

Categories:

- Rivers.
- Lakes.
- Mountains.
- Ghats.
- Bridges.
- Tunnels.
- Monuments.
- Tourist attractions.
- Nearby cities.
- Districts.

Requirements:

- Query geographical features within a configurable corridor around the railway route.
- Display categorized map markers.
- Show feature name and category.
- Provide a short geographical description when reliable data is available.
- Allow users to toggle categories.
- Avoid displaying unsupported or unverified claims.

**FR-028: Nearby Feature Details**

When a user selects a geographical feature:

Display:

- Feature name.
- Feature category.
- Approximate distance from the railway route.
- Map location.
- Available metadata.

The application should distinguish a feature near the route from one directly visible from the train.

---

# 3.5 PREMIUM USER EXPERIENCE

**FR-029: White Theme Interface**

The default application theme must be white.

Design direction:

- Apple-inspired simplicity.
- Linear-inspired layout precision.
- Stripe-inspired information presentation.
- Arc-inspired interaction quality.

**FR-030: Responsive Experience**

Support:

- Desktop.
- Laptop.
- Tablet.
- Mobile.

**FR-031: Recent Searches**

Requirements:

- Store recent searches.
- Display the latest searches.
- Allow individual removal.
- Clear all history.
- Use local storage for anonymous users.
- Synchronize across devices for authenticated users.

**FR-032: Favourite Trains**

Requirements:

- Save trains.
- Remove favourites.
- Display favourites on the dashboard.
- Retrieve current running status.
- Prevent duplicate favourites.

Authenticated users should have server-synchronized favourites.

**FR-033: Animations**

Implement:

- Animated counters.
- Skeleton loading.
- Page transitions.
- Map marker transitions.
- Button feedback.
- Card hover states.
- Route drawing animations.

Animations must respect reduced-motion preferences.

**FR-034: Minimal Dashboard**

Dashboard sections:

1. Search.
2. Favourite trains.
3. Recent searches.
4. Quick access to live tracking.
5. Application information.

---

# 4. INFORMATION ARCHITECTURE

## 4.1 Application Structure

```text
RailGaadi
│
├── Home
│   ├── Train Search
│   ├── Recent Searches
│   └── Favourite Trains
│
├── Train Tracking
│   ├── Live Status
│   ├── Journey Map
│   ├── Station Timeline
│   └── Upcoming Stations
│
├── Journey Analytics
│   ├── Distance Analytics
│   ├── Delay Analysis
│   ├── Elevation Profile
│   └── Journey Statistics
│
├── Travel Companion
│   ├── Current Weather
│   ├── Next Station Weather
│   ├── Destination Weather
│   └── Geographical Discoveries
│
├── Shared Journey
│
└── Settings
    ├── Preferences
    ├── Theme
    └── Account
```

## 4.2 Navigation

Desktop:

- Left sidebar or compact top navigation.
- Central content area.
- Optional contextual information panel.

Mobile:

- Compact top navigation.
- Search-focused home.
- Bottom navigation.
- Full-screen map.
- Bottom sheets for contextual details.

## 4.3 Primary Screens

1. Landing / Dashboard.
2. Search Results.
3. Live Tracking.
4. Full-Screen Journey Map.
5. Journey Analytics.
6. Travel Companion.
7. Shared Journey.
8. Settings.

---

# 5. UI/UX SPECIFICATION

Refer to the separate `design.md` document for detailed design tokens and visual guidelines.

## 5.1 Dashboard

Layout:

- Minimal header.
- RailGaadi logo.
- Search bar.
- Welcome section.
- Favourite trains.
- Recent searches.

Search bar:

- Train number/name input.
- Search icon.
- Clear button.
- Suggestions dropdown.
- Loading indicator.

Favourite train card:

- Train number.
- Train name.
- Source and destination.
- Current status.
- Last update.

## 5.2 Search Results

Display search results as compact cards.

Each card includes:

- Train name.
- Train number.
- Source station.
- Destination station.
- Operating information where available.
- View Journey action.

## 5.3 Live Tracking Screen

Desktop layout:

Main area:

- Journey header.
- Route progress.
- Interactive map.
- Journey timeline.

Contextual panel:

- Current station.
- Next station.
- ETA.
- Delay.
- Distance remaining.
- Last updated timestamp.

Mobile layout:

- Compact journey header.
- Map.
- Bottom information sheet.
- Horizontally scrollable statistics.

## 5.4 Analytics Screen

Cards:

- Completion percentage.
- Total distance.
- Remaining distance.
- Current delay.
- Elevation.

Charts:

- Elevation profile.
- Station arrival timeline.
- Delay comparison.

Use accessible chart labels and textual summaries.

## 5.5 Travel Companion Screen

Sections:

- Current weather.
- Next station forecast.
- Destination weather.
- Route weather.
- Geographical discoveries.

Category filters:

- Water bodies.
- Mountains.
- Bridges and tunnels.
- Tourist attractions.
- Cities and districts.

## 5.6 Modals and Drawers

Required overlays:

- Train search suggestions.
- Share journey modal.
- Station detail drawer.
- Geographical feature detail drawer.
- Favourite confirmation.
- Error notification.

Mobile should use bottom sheets where appropriate.

## 5.7 Empty, Loading and Error States

Every screen must have defined states.

Examples:

No train selected:  
"Search for a train to get started."

No favourites:  
"Your favourite trains will appear here."

No weather:  
"Weather information is currently unavailable."

No elevation:  
"Elevation data is unavailable for this route."

Map error:  
"Unable to load the map. Please try again."

Stale data:  
"Last updated at [timestamp]. Information may be outdated."

---

# 6. TECHNICAL ARCHITECTURE

## 6.1 Recommended Technology Stack

### Frontend

- Next.js.
- React.
- TypeScript.
- Tailwind CSS.
- shadcn/ui.
- Framer Motion.
- TanStack Query.
- Zustand.
- MapLibre GL JS.
- Recharts or ECharts.
- Turf.js.

### Backend

- Node.js.
- NestJS or structured Next.js backend services.
- TypeScript.
- PostgreSQL.
- PostGIS.
- Redis.
- BullMQ for background processing.

### Infrastructure

- Vercel or containerized deployment.
- Managed PostgreSQL.
- Managed Redis.
- Object storage if needed.
- CDN.
- Centralized logging and monitoring.

The backend should be independently deployable even if the initial MVP uses a single deployment.

## 6.2 High-Level Architecture

```text
Client Application
        │
        ▼
Next.js Frontend
        │
        ▼
Backend API / BFF
        │
        ├───────────────────┐
        ▼                   ▼
 Authentication       Application Services
                            │
        ┌───────────────────┼───────────────────┐
        ▼                   ▼                   ▼
  Train Service      Weather Service       Geo Service
        │                   │                   │
        ▼                   ▼                   ▼
   RailRadar           OpenWeather          Overpass
        │
        └───────────────────────────────────────┐
                                                ▼
                                    Map & Elevation Services
                                                │
                                    ┌───────────┼───────────┐
                                    ▼           ▼           ▼
                                 MapTiler    OpenTopo    Turf.js

   PostgreSQL + PostGIS
   Redis Cache
   Background Workers
```

## 6.3 Provider Architecture

Create independent provider adapters.

Example:

```ts
interface TrainProvider {
  searchTrains(query: string): Promise<TrainSearchResult[]>;
  getRunningStatus(
    trainNumber: string,
    journeyDate: string
  ): Promise<RunningStatus>;
  getRoute(
    trainNumber: string,
    journeyDate: string
  ): Promise<TrainRoute>;
}
```

Implement:

- `RailRadarProvider`.
- `OpenWeatherProvider`.
- `OpenTopographyProvider`.
- `OverpassProvider`.
- `MapTilerProvider`.

Do not couple application business logic directly to third-party response formats.

Normalize provider responses into internal domain models.

## 6.4 Frontend Folder Structure

```text
src/
├── app/
│   ├── page.tsx
│   ├── search/
│   ├── train/[trainId]/
│   ├── share/[shareId]/
│   ├── analytics/
│   └── settings/
├── components/
│   ├── ui/
│   ├── layout/
│   ├── search/
│   ├── train/
│   ├── map/
│   ├── analytics/
│   ├── weather/
│   └── geography/
├── features/
│   ├── train-tracking/
│   ├── journey-map/
│   ├── analytics/
│   ├── travel-companion/
│   ├── favourites/
│   └── recent-searches/
├── hooks/
├── services/
├── providers/
├── stores/
├── types/
├── utils/
├── constants/
└── styles/
```

## 6.5 Backend Folder Structure

```text
src/
├── modules/
│   ├── trains/
│   ├── tracking/
│   ├── routes/
│   ├── stations/
│   ├── weather/
│   ├── elevation/
│   ├── geography/
│   ├── analytics/
│   ├── favourites/
│   └── sharing/
├── providers/
│   ├── railradar/
│   ├── openweather/
│   ├── opentopography/
│   ├── overpass/
│   └── maptiler/
├── common/
│   ├── cache/
│   ├── guards/
│   ├── interceptors/
│   ├── filters/
│   └── validators/
├── database/
├── queues/
├── config/
└── main.ts
```

## 6.6 State Management

Use TanStack Query for:

- Train search.
- Running status.
- Route information.
- Weather.
- Elevation.
- Geographical features.

Use Zustand for:

- Selected train.
- Map camera state.
- Follow mode.
- Selected map layers.
- UI drawers and modals.
- User preferences.

Keep server state separate from transient UI state.

## 6.7 Reusable Hooks

- `useTrainSearch()`
- `useTrainStatus()`
- `useTrainRoute()`
- `useLiveTracking()`
- `useJourneyProgress()`
- `useMapCamera()`
- `useMapFollow()`
- `useStationWeather()`
- `useRouteWeather()`
- `useElevationProfile()`
- `useNearbyFeatures()`
- `useFavouriteTrains()`
- `useRecentSearches()`

## 6.8 Important Engineering Rule

The frontend must never directly expose private provider API credentials.

All sensitive provider requests should pass through the backend.

Public map tile URLs and public client-side configuration should use appropriately restricted credentials.

---

# 7. API DESIGN

Base URL: `/api/v1`

All endpoints should return normalized JSON responses.

Standard success response:

```json
{
  "success": true,
  "data": {},
  "meta": {
    "timestamp": "2026-12-06T10:00:00Z",
    "cached": false
  }
}
```

Standard error response:

```json
{
  "success": false,
  "error": {
    "code": "PROVIDER_UNAVAILABLE",
    "message": "Train information is temporarily unavailable."
  }
}
```

## 7.1 Train Search

`GET /trains/search?q=rajdhani`

Purpose: Search trains by name or number.

Caching:

- Search queries: 5–15 minutes.
- Normalize query strings.
- Debounce frontend requests by approximately 250 ms.

## 7.2 Live Running Status

`GET /trains/:trainNumber/status?date=YYYY-MM-DD`

Purpose: Retrieve the latest running status.

Caching:

- Short-lived cache: 15–30 seconds where provider agreements permit.
- Stale response fallback: configurable.
- Respect upstream provider rate limits.

Retry:

- Retry transient network failures.
- Use exponential backoff.
- Do not retry invalid requests.

## 7.3 Train Route

`GET /trains/:trainNumber/route?date=YYYY-MM-DD`

Purpose: Retrieve station sequence and route geometry.

Caching:

- Station sequence: 12–24 hours.
- Route geometry: 7–30 days or until dataset version changes.

## 7.4 Station Information

`GET /stations/:stationCode`

Purpose: Retrieve station information and coordinates.

## 7.5 Station Weather

`GET /weather/station/:stationCode`  
`GET /weather/coordinates?lat=22.5&lon=88.3`

Caching:

- Current conditions: approximately 10 minutes.
- Forecast: approximately 30–60 minutes.

## 7.6 Route Weather

`GET /routes/:routeId/weather`

Purpose: Retrieve forecast samples along the railway route.

## 7.7 Elevation Profile

`GET /routes/:routeId/elevation`

Purpose: Generate elevation samples.

## 7.8 Nearby Geographical Features

`GET /routes/:routeId/features?categories=river,bridge,monument`

Purpose: Retrieve nearby geographical features.

## 7.9 Favourite Trains

- `GET /users/me/favourites`
- `POST /users/me/favourites`
- `DELETE /users/me/favourites/:trainNumber`

## 7.10 Recent Searches

- `GET /users/me/recent-searches`
- `POST /users/me/recent-searches`
- `DELETE /users/me/recent-searches/:id`

Anonymous users may use local storage.

## 7.11 Share Journey

- `POST /shares`
- `GET /shares/:shareId`

## 7.12 API Error Handling

Standard error codes:

- `INVALID_REQUEST`
- `TRAIN_NOT_FOUND`
- `TRAIN_NOT_RUNNING`
- `ROUTE_NOT_FOUND`
- `STATION_NOT_FOUND`
- `PROVIDER_TIMEOUT`
- `PROVIDER_UNAVAILABLE`
- `RATE_LIMITED`
- `CACHE_UNAVAILABLE`
- `INTERNAL_ERROR`

Provider failures must be isolated. Failure of the weather service should not prevent the live train tracking screen from loading.

---

# 8. DATA MODELS

Use TypeScript domain interfaces and PostgreSQL persistence.

Recommended tables:

- `users`
- `trains`
- `stations`
- `train_routes`
- `route_stations`
- `train_status_snapshots`
- `favourites`
- `recent_searches`
- `shared_journeys`
- `provider_cache_metadata`

Use PostGIS for geographical queries.

Important indexes:

- `trains(train_number)`
- `stations(station_code)`
- `route_stations(train_route_id, sequence)`
- `favourites(user_id, train_number)`
- `shared_journeys(share_id)`
- GiST index on geographical geometry columns.

Live running information should not be stored as permanent static train data. Use timestamped snapshots or ephemeral cache entries according to retention requirements.

---

# 9. COMPONENT INVENTORY

## Layout Components

`AppShell`, `Header`, `Sidebar`, `MobileNavigation`, `PageContainer`, `DashboardLayout`, `SectionHeader`

## Search Components

`TrainSearchBar`, `SearchSuggestions`, `SearchResultCard`, `RecentSearchList`, `FavouriteTrainCard`

## Tracking Components

`JourneyHeader`, `RunningStatusBadge`, `DelayIndicator`, `CurrentStationCard`, `NextStationCard`, `JourneyProgressBar`, `JourneyTimeline`, `StationTimelineItem`, `JourneyShareModal`

## Map Components

`JourneyMap`, `TrainMarker`, `StationMarker`, `RouteLayer`, `CompletedRouteLayer`, `RemainingRouteLayer`, `MapControls`, `FollowTrainButton`, `MapLegend`, `MapLoadingOverlay`

## Analytics Components

`AnalyticsDashboard`, `StatCard`, `DistanceCard`, `DelayChart`, `ElevationChart`, `JourneySummary`, `StationHistoryTable`

## Weather Components

`WeatherCard`, `TemperatureDisplay`, `WeatherForecastCard`, `RainForecastTimeline`, `RouteWeatherPanel`

## Geography Components

`FeatureCategoryFilter`, `GeographyMarker`, `FeatureDetailDrawer`, `NearbyFeatureCard`

## Shared Components

`Button`, `Input`, `Badge`, `Tooltip`, `Modal`, `Drawer`, `BottomSheet`, `Skeleton`, `EmptyState`, `ErrorState`, `Toast`, `AnimatedCounter`

---

# 10. PERFORMANCE STRATEGY

- Dynamic imports for map and chart modules.
- Memoization for expensive calculations.
- Keep map state isolated from unrelated React state.
- Debounce search input.
- Redis caching and request deduplication.
- GeoJSON sources and layers for station markers.

---

# 11. SECURITY

- Server-side provider credentials.
- Request validation and rate limiting.
- CORS restrictions and secure headers.
- Parameterized SQL.
- Minimal user PII; read-only share links without user data exposure.

---

# 12. ACCESSIBILITY

Target: WCAG 2.2 AA.

- Semantic HTML, keyboard navigation, visible focus states.
- Screen-reader labels, non-color status indicators, reduced-motion support.
- Touch targets >= 44 × 44 CSS pixels.
- Textual alternative for map information.

---

# 13. DEVELOPMENT ROADMAP

- Phase 1 — Foundation
- Phase 2 — Train Search & Tracking
- Phase 3 — Immersive Map
- Phase 4 — Journey Analytics
- Phase 5 — Smart Travel Companion
- Phase 6 — Premium Experience
- Phase 7 — Production Readiness

---

# 14. TESTING STRATEGY

Unit, integration, end-to-end, and edge case testing covering calculations, adapters, caching, invalid inputs, stale data, and provider timeouts.

---

# 15. ADDITIONAL PRODUCT REQUIREMENTS

- Preserve provider name, retrieval timestamp, source timestamp, data freshness, and actual/scheduled/estimated status.
- Verified railway route geometry or provider response; never assume straight lines equal tracks.
- Provider resilience: timeout handling, retries, caching, circuit breakers, graceful degradation.

---

# 16. MVP SCOPE AND PRIORITY

| Feature              | Priority | Release  |
| -------------------- | -------- | -------- |
| Train search         | P0       | MVP      |
| Live train status    | P0       | MVP      |
| Station timeline     | P0       | MVP      |
| Journey map          | P0       | MVP      |
| Train marker         | P0       | MVP      |
| Route visualization  | P0       | MVP      |
| Journey progress     | P0       | MVP      |
| Auto refresh         | P0       | MVP      |
| Recent searches      | P1       | MVP      |
| Favourite trains     | P1       | MVP      |
| Journey analytics    | P1       | MVP      |
| Weather integration  | P1       | MVP      |
| Elevation profile    | P2       | Post-MVP |
| Route weather        | P2       | Post-MVP |
| Overpass discoveries | P2       | Post-MVP |
| Shareable journey    | P1       | MVP      |
| PWA                  | P2       | Post-MVP |
| User accounts        | P2       | Post-MVP |

---

# 17. FINAL PRODUCT ACCEPTANCE CRITERIA

1. Users can search supported trains.
2. Live status is displayed with an explicit update timestamp.
3. Train routes render correctly when verified geometry is available.
4. Current train position is clearly distinguished from estimated positions.
5. Completed and remaining routes are visually differentiated.
6. Users can inspect upcoming stations and journey progress.
7. Map interactions work on desktop and mobile.
8. API failures do not crash the application.
9. Weather and geographical information degrade gracefully.
10. Favourites and recent searches work as designed.
11. Shared journeys do not expose private account information.
12. Core application workflows pass automated tests.
13. Accessibility and performance requirements are validated.

# END OF PRD
