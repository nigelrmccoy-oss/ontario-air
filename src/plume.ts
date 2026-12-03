/**
 * Steady Gaussian plume (Turner Workbook / Pasquill–Gifford).
 * C = Q / (2π σy σz u) * exp(-y²/(2σy²)) * [exp(-(z-H)²/(2σz²)) + exp(-(z+H)²/(2σz²))]
 * Open-country rural coefficients (ESTIMATE for urban/complex terrain).
 * Steady plume is wrong in shifting winds and is not an ozone chemistry model.
 */
export type Stability = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

/** σy, σz in metres from downwind distance x in metres. */
export function pasquillGiffordSigma(stability: Stability, xMetres: number): { sy: number; sz: number } {
  const x = Math.max(xMetres, 1);
  const km = x / 1000;
  // Turner rural open-country approximations (Briggs 1973 form).
  const table: Record<Stability, { ay: number; by: number; az: number; bz: number; cz?: number }> = {
    A: { ay: 0.22, by: 0.0001, az: 0.20, bz: 0 },
    B: { ay: 0.16, by: 0.0001, az: 0.12, bz: 0 },
    C: { ay: 0.11, by: 0.0001, az: 0.08, bz: 0.0002 },
    D: { ay: 0.08, by: 0.0001, az: 0.06, bz: 0.0015 },
    E: { ay: 0.06, by: 0.0001, az: 0.03, bz: 0.0003 },
    F: { ay: 0.04, by: 0.0001, az: 0.016, bz: 0.0003 },
  };
  const c = table[stability];
  const sy = c.ay * km * (1 + c.by * x) ** -0.5 * 1000;
  const sz = c.az * km * (1 + c.bz * x) ** (stability === 'E' || stability === 'F' ? -1 : -0.5) * 1000;
  return { sy: Math.max(sy, 1e-6), sz: Math.max(sz, 1e-6) };
}

export function gaussianPlumeConcentration(opts: {
  qGPerS: number;
  uMps: number;
  xM: number;
  yM: number;
  zM: number;
  hM: number;
  stability: Stability;
}): number {
  const u = Math.max(opts.uMps, 0.1);
  const { sy, sz } = pasquillGiffordSigma(opts.stability, opts.xM);
  const horiz = Math.exp(-(opts.yM ** 2) / (2 * sy * sy));
  const vert =
    Math.exp(-((opts.zM - opts.hM) ** 2) / (2 * sz * sz)) +
    Math.exp(-((opts.zM + opts.hM) ** 2) / (2 * sz * sz));
  return (opts.qGPerS / (2 * Math.PI * sy * sz * u)) * horiz * vert;
}

/** Minimal source shape the plume field needs (matches PointSource in sources.ts). */
export type PlumeSource = {
  lon: number;
  lat: number;
  hourlyGPerS: number;
  pollutant?: string;
  /** Effective stack height in metres; defaults to DEFAULT_STACK_HEIGHT_M (ESTIMATE). */
  stackHeightM?: number;
};

/** Wind at the sources: speed and meteorological direction (degrees the wind blows FROM). */
export type PlumeWind = { speedMps: number; dirFromDeg: number };

/** ESTIMATE: generic effective stack height when NPRI gives none. */
export const DEFAULT_STACK_HEIGHT_M = 80;

const EARTH_RADIUS_M = 6_371_000;

/**
 * Downwind (x) and crosswind (y) distance in metres of a receptor from a source.
 * Wind direction is meteorological (FROM), so the plume travels toward dirFromDeg + 180°.
 * Local equirectangular projection: fine for the tens of km a steady plume is used for.
 */
export function plumeOffsetM(
  src: { lon: number; lat: number },
  lon: number,
  lat: number,
  dirFromDeg: number,
): { xM: number; yM: number } {
  const lat0 = ((src.lat + lat) / 2) * (Math.PI / 180);
  const eastM = (lon - src.lon) * (Math.PI / 180) * EARTH_RADIUS_M * Math.cos(lat0);
  const northM = (lat - src.lat) * (Math.PI / 180) * EARTH_RADIUS_M;
  const toRad = ((dirFromDeg + 180) % 360) * (Math.PI / 180);
  const te = Math.sin(toRad); // travel unit vector, east component
  const tn = Math.cos(toRad); // travel unit vector, north component
  return { xM: eastM * te + northM * tn, yM: eastM * tn - northM * te };
}

/**
 * Ground-level (zM = 0) concentration in g/m³ summed over point sources at one receptor,
 * using the steady Pasquill–Gifford Gaussian above (Turner Workbook).
 *
 * Limitations:
 * - A steady plume assumes one constant wind along the whole path; it is wrong in shifting
 *   winds and over long travel times.
 * - Treats pollutants as inert tracers (SO2, PM2.5, NO2 as NOx tracer). This is NOT an ozone
 *   chemistry model; ozone must never be computed from this kernel.
 * - Receptors upwind of a source (xM <= 0) get 0 from that source.
 */
export function samplePlumeField(
  sources: readonly PlumeSource[],
  wind: PlumeWind,
  lon: number,
  lat: number,
  opts: { stability?: Stability; pollutant?: string } = {},
): number {
  if (opts.pollutant === 'O3') throw new Error('samplePlumeField: ozone is secondary chemistry, not a plume tracer');
  if (!Number.isFinite(wind.speedMps) || !Number.isFinite(wind.dirFromDeg)) return 0;
  // Default stability 'D' (neutral, ESTIMATE) when no class is given.
  const stability = opts.stability ?? 'D';
  let total = 0;
  for (const s of sources) {
    if (opts.pollutant && s.pollutant && s.pollutant !== opts.pollutant) continue;
    const { xM, yM } = plumeOffsetM(s, lon, lat, wind.dirFromDeg);
    if (xM <= 0) continue;
    total += gaussianPlumeConcentration({
      qGPerS: s.hourlyGPerS,
      uMps: wind.speedMps, // kernel clamps calm winds to 0.1 m/s
      xM,
      yM,
      zM: 0,
      hM: s.stackHeightM ?? DEFAULT_STACK_HEIGHT_M,
      stability,
    });
  }
  return total;
}
