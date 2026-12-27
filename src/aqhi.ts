/** Official AQHI (Stieb 2008 / ECCC). NO2 and O3 in ppb, PM2.5 in µg/m³. */
export const AQHI_FACTOR = 10 / 10.4;

/** AQHI observation from CSV row */
export type AqhiObs = {
  stationId: string;
  stationName: string;
  no2Ppb?: number;
  o3Ppb?: number;
  pm25UgM3?: number;
  aqhi?: number;
  timestamp?: string;
};

/**
 * Parse ECCC Ontario AQHI realtime CSV.
 * Example CSV format:
 * # Date,Time,Station ID,Station Name,NO2 (ppb),O3 (ppb),PM2.5 (µg/m³),AQHI
 * 2026-11-28,14:00,12345,Waterloo,12.5,35.2,8.7,4
 */
export function parseAqhiCsv(text: string): AqhiObs[] {
  const lines = text.split('\n').filter(line => line.trim() && !line.trim().startsWith('#'));
  if (lines.length === 0) return [];

  const headers = lines[0].split(',').map(h => h.trim());

  // ECCC Datamart Ontario realtime layout (wide): Date,Hour (UTC),<station id>,<station id>,...
  // Each cell is the official AQHI for that station and hour. Newest rows first.
  if (headers[0] === 'Date' && /^Hour/i.test(headers[1] ?? '')) {
    return parseWideAqhi(lines, headers);
  }
  const result: AqhiObs[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim());
    const obs: AqhiObs = {
      stationId: '',
      stationName: '',
    };

    for (let j = 0; j < headers.length; j++) {
      const header = headers[j];
      const value = values[j];

      switch (header) {
        case 'stationId':
        case 'Station ID':
        case 'Station ID (numeric)':
          obs.stationId = value;
          break;
        case 'stationName':
        case 'Station Name':
          obs.stationName = value;
          break;
        case 'no2Ppb':
        case 'NO2 (ppb)':
        case 'NO2':
          obs.no2Ppb = value === '' ? undefined : parseFloat(value);
          break;
        case 'o3Ppb':
        case 'O3 (ppb)':
        case 'O3':
          obs.o3Ppb = value === '' ? undefined : parseFloat(value);
          break;
        case 'pm25UgM3':
        case 'PM2.5 (µg/m³)':
        case 'PM2.5':
          obs.pm25UgM3 = value === '' ? undefined : parseFloat(value);
          break;
        case 'aqhi':
        case 'AQHI':
          obs.aqhi = value === '' ? undefined : parseFloat(value);
          break;
        case 'timestamp':
        case 'Date':
          obs.timestamp = value;
          break;
        case 'Time':
          if (obs.timestamp) obs.timestamp += ' ' + value;
          break;
      }
    }

    if (obs.stationId || obs.stationName) {
      result.push(obs);
    }
  }

  return result;
}

/** Helper to maintain a rolling buffer of hourly observations */
export function hourlyBuffer<T>(maxHours = 3): {
  buffer: T[];
  append: (value: T) => void;
  get: () => T[];
} {
  const buffer: T[] = [];
  return {
    buffer,
    append(value: T) {
      buffer.push(value);
      if (buffer.length > maxHours) {
        buffer.shift();
      }
    },
    get() {
      return [...buffer];
    },
  };
}

export function aqhiContinuous(no2Ppb: number, o3Ppb: number, pm25UgM3: number): number {
  const t =
    (Math.exp(0.000871 * no2Ppb) - 1) +
    (Math.exp(0.000537 * o3Ppb) - 1) +
    (Math.exp(0.000487 * pm25UgM3) - 1);
  return AQHI_FACTOR * 100 * t;
}

/** 3-hour trailing arithmetic mean, oldest → newest. Empty → NaN. */
export function trailingMean(values: number[], hours = 3): number {
  if (!values.length) return NaN;
  const slice = values.slice(-hours);
  return slice.reduce((a, b) => a + b, 0) / slice.length;
}

/**
 * Wildfire-smoke override used in British Columbia practice, marked ESTIMATE:
 * hourly PM2.5 only, ceil(PM2.5 / 10). This is not official federal AQHI.
 */
export function wildfireOverrideAqhi(pm25UgM3Hourly: number): number {
  return Math.ceil(pm25UgM3Hourly / 10);
}

export function aqhiFromSeries(no2: number[], o3: number[], pm25: number[], wildfire = false): number {
  if (wildfire) {
    const last = pm25[pm25.length - 1];
    if (last === undefined) return NaN;
    return wildfireOverrideAqhi(last);
  }
  return aqhiContinuous(trailingMean(no2), trailingMean(o3), trailingMean(pm25));
}

/**
 * AQHI display: whole number on the 1–10 scale, "10+" above 10 (ECCC presentation).
 * Non-finite → "—". Does not change the formula.
 */
export function formatAqhi(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const r = Math.round(value);
  if (r > 10) return '10+';
  return String(Math.max(1, r));
}

/** MSC location id -> station name for the Ontario Datamart AQHI CSV columns (from MSC GeoMet aqhi-stations). */
export const ONTARIO_AQHI_IDS: Record<string, string> = {
  FAFFD: 'Barrie', FALIF: 'Brampton', FALJI: 'Brantford', FAMXK: 'Burlington', FAYJG: 'Grand Bend',
  FAZKI: 'Dorset', FBKKK: 'Guelph', FBLJL: 'Hamilton Downtown', FBLKS: 'Hamilton Mountain', FCAEN: 'London',
  FCCOT: 'Cornwall', FCFUU: 'North Bay', FCGKZ: 'Oakville', FCIBD: 'Port Stanley', FCKTB: 'Toronto West',
  FCNJT: 'Windsor West', FCTOV: 'Sudbury', FCWOV: 'Tiverton', FCWYG: 'Toronto Downtown', FDATE: 'Windsor Downtown',
  FDCHU: 'Hamilton West', FDEGT: 'Windsor', FDGED: 'Newmarket', FDGEJ: 'Peterborough', FDGEM: 'Milton',
  FDJFN: 'St. Catharines', FDMOP: 'Oshawa', FDQBU: 'Toronto East', FDQBX: 'Toronto North', FDSUS: 'Parry Sound',
  FDZCP: 'Sault Ste. Marie', FEAKO: 'Mississauga', FEARV: 'Sarnia', FEBWC: 'Kitchener', FEUTC: 'Chatham',
  FEUZB: 'Toronto', FEVJR: 'Kingston', FEVJS: 'Belleville', FEVNS: 'Hamilton', FEVNT: 'Ottawa', FCWFX: 'Thunder Bay',
};

/** Latest valid AQHI per station from the wide Datamart CSV. */
function parseWideAqhi(lines: string[], headers: string[]): AqhiObs[] {
  const rows = lines.slice(1).map((l) => l.split(',').map((v) => v.trim()));
  const key = (r: string[]) => r[0] + 'T' + (r[1] ?? '').padStart(2, '0');
  rows.sort((a, b) => key(b).localeCompare(key(a)));
  const out: AqhiObs[] = [];
  for (let j = 2; j < headers.length; j++) {
    const id = headers[j];
    if (!id) continue;
    for (const row of rows) {
      const raw = row[j];
      if (raw === undefined || raw === '') continue;
      const v = Number(raw);
      if (!Number.isFinite(v)) continue;
      out.push({
        stationId: id,
        stationName: ONTARIO_AQHI_IDS[id] ?? id,
        aqhi: v,
        timestamp: row[0] + ' ' + (row[1] ?? '').padStart(2, '0') + ':00 UTC',
      });
      break;
    }
  }
  return out;
}
