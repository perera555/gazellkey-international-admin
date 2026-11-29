import "server-only";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import { feature, mesh } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import countries from "world-atlas/countries-110m.json";

// World clock & weather (Dashboard): the countries Gazellekey works
// with most - head office, work-visa countries, and where our travellers go.
// Weather is live from Open-Meteo (free, no key; only city coordinates are sent).

export type WorldCity = {
  city: string;
  country: string;
  code: string; // ISO country code, shown as a small badge
  timeZone: string;
  lat: number;
  lon: number;
  hq?: boolean;
  label?: { dx: number; dy: number; anchor: "start" | "middle" | "end" }; // name on the map
};

export const WORLD_CITIES: WorldCity[] = [
  { city: "Colombo", country: "Sri Lanka", code: "LK", timeZone: "Asia/Colombo", lat: 6.93, lon: 79.86, hq: true, label: { dx: 0, dy: 22, anchor: "middle" } },
  { city: "Dubai", country: "United Arab Emirates", code: "AE", timeZone: "Asia/Dubai", lat: 25.2, lon: 55.27, label: { dx: -10, dy: -10, anchor: "end" } },
  { city: "Doha", country: "Qatar", code: "QA", timeZone: "Asia/Qatar", lat: 25.29, lon: 51.53 },
  { city: "Riyadh", country: "Saudi Arabia", code: "SA", timeZone: "Asia/Riyadh", lat: 24.71, lon: 46.68 },
  { city: "Kuwait City", country: "Kuwait", code: "KW", timeZone: "Asia/Kuwait", lat: 29.37, lon: 47.98 },
  { city: "Muscat", country: "Oman", code: "OM", timeZone: "Asia/Muscat", lat: 23.59, lon: 58.41 },
  { city: "Malé", country: "Maldives", code: "MV", timeZone: "Indian/Maldives", lat: 4.18, lon: 73.51 },
  { city: "Singapore", country: "Singapore", code: "SG", timeZone: "Asia/Singapore", lat: 1.35, lon: 103.82, label: { dx: 0, dy: 20, anchor: "middle" } },
  { city: "Phnom Penh", country: "Cambodia", code: "KH", timeZone: "Asia/Phnom_Penh", lat: 11.56, lon: 104.92 },
  { city: "Seoul", country: "South Korea", code: "KR", timeZone: "Asia/Seoul", lat: 37.57, lon: 126.98 },
  { city: "Tokyo", country: "Japan", code: "JP", timeZone: "Asia/Tokyo", lat: 35.68, lon: 139.69, label: { dx: 10, dy: 4, anchor: "start" } },
  { city: "Sydney", country: "Australia", code: "AU", timeZone: "Australia/Sydney", lat: -33.87, lon: 151.21, label: { dx: 10, dy: 4, anchor: "start" } },
  { city: "Rome", country: "Italy", code: "IT", timeZone: "Europe/Rome", lat: 41.9, lon: 12.5, label: { dx: 10, dy: 12, anchor: "start" } },
  { city: "London", country: "United Kingdom", code: "GB", timeZone: "Europe/London", lat: 51.51, lon: -0.13, label: { dx: -10, dy: -8, anchor: "end" } },
  { city: "New York", country: "United States", code: "US", timeZone: "America/New_York", lat: 40.71, lon: -74.01, label: { dx: 10, dy: 4, anchor: "start" } },
];

export type CityWeather = { temperature: number; code: number; isDay: boolean };

export type WorldClockData = {
  width: number;
  height: number;
  land: string; // SVG path of the countries
  borders: string; // SVG path of the borders between them
  cities: (WorldCity & { x: number; y: number; weather: CityWeather | null })[];
};

const WIDTH = 960;
const HEIGHT = 470;

// The map never changes: worked out once per server start
let mapCache: Pick<WorldClockData, "land" | "borders"> & { project: (lon: number, lat: number) => [number, number] } | null = null;

function worldMap() {
  if (mapCache == null) {
    const topology = countries as unknown as Topology<{ countries: GeometryCollection }>;
    const projection = geoNaturalEarth1().fitSize([WIDTH, HEIGHT], { type: "Sphere" });
    const path = geoPath(projection).digits(1);
    mapCache = {
      land: path(feature(topology, topology.objects.countries)) ?? "",
      borders: path(mesh(topology, topology.objects.countries, (a, b) => a !== b)) ?? "",
      project: (lon, lat) => projection([lon, lat]) ?? [0, 0],
    };
  }
  return mapCache;
}

// Current weather of every city in one request, cached for 15 minutes.
// Without an answer the clocks still work - only the weather is left out.
async function currentWeather(): Promise<(CityWeather | null)[]> {
  const latitude = WORLD_CITIES.map((city) => city.lat).join(",");
  const longitude = WORLD_CITIES.map((city) => city.lon).join(",");
  try {
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,is_day&timezone=auto`,
      { next: { revalidate: 900 }, signal: AbortSignal.timeout(5000) },
    );
    if (!response.ok) {
      return WORLD_CITIES.map(() => null);
    }
    const body = (await response.json()) as { current?: { temperature_2m: number; weather_code: number; is_day: number } }[];
    return WORLD_CITIES.map((_, index) => {
      const current = body[index]?.current;
      return current ? { temperature: Math.round(current.temperature_2m), code: current.weather_code, isDay: current.is_day == 1 } : null;
    });
  } catch {
    return WORLD_CITIES.map(() => null);
  }
}

export async function getWorldClockData(): Promise<WorldClockData> {
  const map = worldMap();
  const weather = await currentWeather();
  return {
    width: WIDTH,
    height: HEIGHT,
    land: map.land,
    borders: map.borders,
    cities: WORLD_CITIES.map((city, index) => {
      const [x, y] = map.project(city.lon, city.lat);
      return { ...city, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, weather: weather[index] };
    }),
  };
}
