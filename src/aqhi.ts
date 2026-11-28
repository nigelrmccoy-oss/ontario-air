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

  const headers = lines[0].split(',');
  const result: AqhiObs[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',');
    if (values.length !== headers.length) continue;

    const obs: AqhiObs = {
      stationId: '',
      stationName: '',
    };

    for (let j = 0; j < headers.length; j++) {
      const header = headers[j].trim();
      const value = values[j].trim();

      switch (header) {
        case 'Station ID':
        case 'Station ID (numeric)':
          obs.stationId = value;
          break;
        case 'Station Name':
          obs.stationName = value;
          break;
        case 'NO2 (ppb)':
        case 'NO2':
          obs.no2Ppb = parseFloat(value) || undefined;
          break;
        case 'O3 (ppb)':
        case 'O3':
          obs.o3Ppb = parseFloat(value) || undefined;
          break;
        case 'PM2.5 (µg/m³)':
        case 'PM2.5':
          obs.pm25UgM3 = parseFloat(value) || undefined;
          break;
        case 'AQHI':
          obs.aqhi = parseFloat(value) || undefined;
          break;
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
