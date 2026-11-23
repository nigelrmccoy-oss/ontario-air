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
