# RailGaadi

Intelligent Indian Railways live tracking & travel companion built around **Next.js**, **NestJS**, **MapLibre GL JS**, **Turf.js**, **PostgreSQL + PostGIS**, and **Redis**.

## Specifications

- [Product Requirements Document (PRD.md)](./PRD.md)
- [Design System & UI/UX Guidelines (design.md)](./design.md)

## Monorepo Layout

```text
railGadi/
├── packages/
│   └── shared/      # Shared TypeScript domain types, API contracts, validation & progress utilities
├── apps/
│   ├── api/         # NestJS REST API (/api/v1), PostGIS SQL migrations, Redis/in-memory cache, RailRadar & OpenWeather adapters
│   └── web/         # Next.js App Router frontend, white UI + dark MapLibre railway map, TanStack Query, Zustand
├── docker-compose.yml
└── .env.example
```

## Quick Start (Local Development)

### Requirements

- Node.js 20 or newer
- npm 10 or newer
- Docker (optional, for PostgreSQL/PostGIS and Redis)

### Setup

1. Copy `.env.example` to `.env` and add your provider API keys. Live train search, status, routes, and station lookups require a RailRadar API key; weather data also requires an OpenWeather API key.
2. Install dependencies:
   ```bash
   npm ci
   ```
3. (Optional) Start PostgreSQL + PostGIS and Redis via Docker:
   ```bash
   docker compose up -d
   ```
   If Postgres or Redis are not running locally, the API automatically falls back to an in-memory TTL cache (with stale-on-error support) and in-memory persistence so you can develop immediately.
4. Run both API (`http://localhost:4000/api/v1`) and Web (`http://localhost:3000`):
   ```bash
   npm run dev
   ```

The API reads the monorepo-root `.env` file. In development, the frontend defaults to `http://localhost:4000/api/v1`; to change it, set `NEXT_PUBLIC_API_BASE_URL` in `apps/web/.env.local`. In production, the frontend defaults to the same-origin `/api/v1` route, which Vercel rewrites to the API service. Avoid setting a localhost URL for `NEXT_PUBLIC_API_BASE_URL` in Vercel. `RAILRADAR_BASE_URL` should be the API origin (for example, `https://api.railradar.in`); the adapter adds the `/v1` path. Without provider credentials, affected endpoints return an explicit configuration error instead of sample data. Keep real credentials in local environment files; `.env.example` contains placeholders and is safe to commit.

## Scripts

- `npm run dev` — Start API and Web dev servers concurrently
- `npm run build` — Build shared, API, and Web packages
- `npm run typecheck` — Type-check all workspaces
- `npm run test` — Run unit tests across all workspaces

GitHub Actions runs the type checks, tests, and production build for pushes and pull requests.

## Vercel Deployment

The root `vercel.json` configures this monorepo as a multi-service Vercel project. It deploys `apps/api` as the NestJS API and `apps/web` as the Next.js frontend; requests under `/api/` are routed to the API service and all other requests to the frontend. Configure the API's provider credentials and production database/cache environment variables in the Vercel project settings.

## Implemented Phase 1–3 Endpoints (`/api/v1`)

- `GET /api/v1/health`
- `GET /api/v1/trains/search?q=<query>`
- `GET /api/v1/trains/:trainNumber/status?date=YYYY-MM-DD`
- `GET /api/v1/trains/:trainNumber/route?date=YYYY-MM-DD`
- `GET /api/v1/stations/:stationCode`
- `GET /api/v1/weather/station/:stationCode`
- `GET /api/v1/weather/coordinates?lat=...&lon=...`
- `POST /api/v1/shares`
- `GET /api/v1/shares/:shareId`
