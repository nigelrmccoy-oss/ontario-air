/**
 * Live data feeds with clean automatic fallback to demo fixtures.
 * - Wind: Open-Meteo Forecast API (CC BY 4.0, no key). Falls back to demoWind().
 * - AQHI: ECCC Datamart Ontario AQHI realtime CSV (Open Government Licence – Canada),
 *   read through the same-origin /datamart proxy (vite dev + preview) because
 *   dd.weather.gc.ca sends no CORS header. Falls back to the demo AQHI series.
 * Never throws: every failure returns the demo fixture with live=false.
 */
import { demoWind, type WindGrid } from './wind.ts';
import { parseAqhiCsv, type AqhiObs } from './aqhi.ts';

export type WindFeed = { grid: WindGrid; live: boolean; label: string };
export type AqhiFeed = { obs: AqhiObs[]; live: boolean; label: string; file?: string };

const FETCH_TIMEOUT_MS = 8000;

async function getText(url: string): Promise<string> {
  const res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.text();
}

/** Southern Ontario bbox shared with demoWind(). */
const BBOX: [number, number, number, number] = [-85, 41, -78, 45];
/** Coarse sample lattice (degrees). Open-Meteo accepts comma-separated coordinate lists. */
const LATS = [41.5, 42.5, 43.5, 44.5];
const LONS = [-84.5, -83, -81.5, -80, -78.5];

export function openMeteoUrl(): string {
  const lats: number[] = [];
  const lons: number[] = [];
  for (const la of LATS) for (const lo of LONS) { lats.push(la); lons.push(lo); }
  const p = new URLSearchParams({
    latitude: lats.join(','),
    longitude: lons.join(','),
    current: 'wind_speed_10m,wind_direction_10m',
    wind_speed_unit: 'ms',
    timezone: 'UTC',
  });
  return `https://api.open-meteo.com/v1/forecast?${p}`;
}

type MeteoPoint = { current?: { time?: string; wind_speed_10m?: number; wind_direction_10m?: number } };

/**
 * Build a WindGrid from Open-Meteo current conditions on the lattice.
 * u/v follow demoWind()'s convention: components along the meteorological FROM direction,
 * so sampleWind() recovers dirFromDeg.
 */
export function windGridFromOpenMeteo(json: unknown): WindGrid {
  const pts = (Array.isArray(json) ? json : [json]) as MeteoPoint[];
  if (pts.length !== LATS.length * LONS.length) throw new Error(`Open-Meteo returned ${pts.length} points`);
  const uMps: number[][] = [];
  const vMps: number[][] = [];
  let stamp = '';
  LATS.forEach((_, r) => {
    const ru: number[] = [];
    const rv: number[] = [];
    LONS.forEach((_, c) => {
      const cur = pts[r * LONS.length + c]?.current;
      const speed = Number(cur?.wind_speed_10m);
      const dir = Number(cur?.wind_direction_10m);
      if (!Number.isFinite(speed) || !Number.isFinite(dir)) throw new Error('Open-Meteo point missing wind');
      const rad = (dir * Math.PI) / 180;
      ru.push(speed * Math.cos(rad));
      rv.push(speed * Math.sin(rad));
      if (!stamp && cur?.time) stamp = cur.time;
    });
    uMps.push(ru);
    vMps.push(rv);
  });
  return {
    bbox: BBOX,
    cellSizeKm: ((LONS[1] - LONS[0]) * 111.32 * Math.cos((43.45 * Math.PI) / 180)),
    timestamp: stamp ? `${stamp}Z` : new Date().toISOString(),
    uMps,
    vMps,
    attribution: 'Open-Meteo.com (CC BY 4.0), current 10 m wind',
  };
}

export async function loadWind(): Promise<WindFeed> {
  try {
    const grid = windGridFromOpenMeteo(JSON.parse(await getText(openMeteoUrl())));
    return { grid, live: true, label: 'Wind: LIVE Open-Meteo' };
  } catch {
    return { grid: demoWind(), live: false, label: 'Wind: DEMO (offline fallback, ESTIMATE)' };
  }
}

export const DATAMART_DIR = './datamart/today/air_quality/aqhi/ont/observation/realtime/csv/';

/** Latest hourly file name from the Datamart directory listing. */
export function latestAqhiFile(listingHtml: string): string | null {
  const names = [...listingHtml.matchAll(/(\d{10}_AQHI_ON_SiteObs\.csv)/g)].map((m) => m[1]);
  if (!names.length) return null;
  return names.sort()[names.length - 1];
}

export async function loadAqhi(): Promise<AqhiFeed> {
  try {
    const file = latestAqhiFile(await getText(DATAMART_DIR));
    if (!file) throw new Error('no AQHI files listed');
    const csv = await getText(DATAMART_DIR + file);
    if (/<html/i.test(csv)) throw new Error('proxy returned HTML');
    const obs = parseAqhiCsv(csv).filter((o) => Number.isFinite(o.aqhi));
    if (!obs.length) throw new Error('no AQHI rows parsed');
    return { obs, live: true, label: 'AQHI: LIVE ECCC Datamart', file };
  } catch {
    return { obs: [], live: false, label: 'AQHI: DEMO (offline fallback)' };
  }
}
