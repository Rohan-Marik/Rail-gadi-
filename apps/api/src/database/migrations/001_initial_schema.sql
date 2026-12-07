-- RailGaadi Initial PostgreSQL + PostGIS Schema
-- Matches PRD Section 8.12 Data Models

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Users
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Trains
CREATE TABLE IF NOT EXISTS trains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  train_number VARCHAR(10) NOT NULL UNIQUE,
  train_name TEXT NOT NULL,
  source_station_code VARCHAR(10) NOT NULL,
  destination_station_code VARCHAR(10) NOT NULL,
  train_type VARCHAR(40),
  running_days TEXT[] DEFAULT ARRAY['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_trains_train_number ON trains(train_number);
CREATE INDEX IF NOT EXISTS idx_trains_name_search ON trains USING GIN (to_tsvector('english', train_name));

-- 3. Stations (PostGIS Point)
CREATE TABLE IF NOT EXISTS stations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  station_code VARCHAR(10) NOT NULL UNIQUE,
  station_name TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  location GEOGRAPHY(Point, 4326) GENERATED ALWAYS AS (
    ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography
  ) STORED,
  city TEXT,
  state TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_stations_station_code ON stations(station_code);
CREATE INDEX IF NOT EXISTS idx_stations_location_gist ON stations USING GIST (location);

-- 4. Train Routes (PostGIS LineString)
CREATE TABLE IF NOT EXISTS train_routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  train_number VARCHAR(10) NOT NULL REFERENCES trains(train_number) ON DELETE CASCADE,
  total_distance_km DOUBLE PRECISION NOT NULL,
  scheduled_duration_minutes INTEGER NOT NULL,
  geometry JSONB NOT NULL,
  route_geog GEOGRAPHY(LineString, 4326),
  geometry_verified BOOLEAN NOT NULL DEFAULT TRUE,
  geometry_version INTEGER NOT NULL DEFAULT 1,
  provider_name VARCHAR(50) NOT NULL DEFAULT 'railradar',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (train_number, geometry_version)
);
CREATE INDEX IF NOT EXISTS idx_train_routes_geog_gist ON train_routes USING GIST (route_geog);

-- 5. Route Stations
CREATE TABLE IF NOT EXISTS route_stations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  train_route_id UUID NOT NULL REFERENCES train_routes(id) ON DELETE CASCADE,
  station_code VARCHAR(10) NOT NULL,
  station_name TEXT NOT NULL,
  sequence INTEGER NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  distance_from_source_km DOUBLE PRECISION NOT NULL,
  scheduled_arrival VARCHAR(10),
  scheduled_departure VARCHAR(10),
  halt_minutes INTEGER DEFAULT 0,
  platform VARCHAR(10)
);
CREATE INDEX IF NOT EXISTS idx_route_stations_route_seq ON route_stations(train_route_id, sequence);

-- 6. Train Status Snapshots (ephemeral / retention-managed)
CREATE TABLE IF NOT EXISTS train_status_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  train_number VARCHAR(10) NOT NULL,
  journey_date DATE NOT NULL,
  status VARCHAR(24) NOT NULL,
  current_station_code VARCHAR(10),
  next_station_code VARCHAR(10),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  delay_minutes INTEGER NOT NULL DEFAULT 0,
  distance_covered_km DOUBLE PRECISION,
  distance_remaining_km DOUBLE PRECISION,
  progress_percentage DOUBLE PRECISION,
  position_source VARCHAR(32) NOT NULL,
  provider_name VARCHAR(50) NOT NULL,
  last_updated_at TIMESTAMPTZ NOT NULL,
  retrieved_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_snapshots_train_date ON train_status_snapshots(train_number, journey_date, retrieved_at DESC);

-- 7. Favourites
CREATE TABLE IF NOT EXISTS favourites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  train_number VARCHAR(10) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, train_number)
);
CREATE INDEX IF NOT EXISTS idx_favourites_user_train ON favourites(user_id, train_number);

-- 8. Recent Searches
CREATE TABLE IF NOT EXISTS recent_searches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  train_number VARCHAR(10) NOT NULL,
  train_name TEXT NOT NULL,
  searched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_recent_searches_user ON recent_searches(user_id, searched_at DESC);

-- 9. Shared Journeys
CREATE TABLE IF NOT EXISTS shared_journeys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  share_id VARCHAR(32) NOT NULL UNIQUE,
  train_number VARCHAR(10) NOT NULL,
  journey_date DATE NOT NULL,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_shared_journeys_share_id ON shared_journeys(share_id);

-- 10. Provider Cache Metadata
CREATE TABLE IF NOT EXISTS provider_cache_metadata (
  cache_key TEXT PRIMARY KEY,
  provider_name VARCHAR(50) NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  etag TEXT
);
