/** Official AQHI (Stieb 2008 / ECCC). NO2 and O3 in ppb, PM2.5 in µg/m³. */
export const AQHI_FACTOR = 10 / 10.4;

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
