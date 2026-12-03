/**
 * Ontario OSM: try the nigian Overpass first, then public mirrors.
 * Never touch the overpass-ontario container. ODbL attribution required.
 * After 3 missed tiles on a mirror, that mirror is cooled down.
 * China / global bboxes must not use the Ontario extract (it only covers Ontario).
 */
export const LOCAL_ONTARIO = 'http://127.0.0.1:12346/api/interpreter';
export const MISS_LIMIT = 3;
export const LOCAL_TIMEOUT_MS = 3_000;
export const PUBLIC_TIMEOUT_MS = 30_000;
export const ODBL_CREDIT = '© OpenStreetMap contributors';

/** Southern Ontario rough AABB (WGS-84). */
export const ONTARIO_SOUTH = { minLon: -83.2, minLat: 41.6, maxLon: -78.8, maxLat: 44.6 };

export type Mirror = {
  name: string;
  url: string;
  misses: number;
  coolUntil: number;
  ontarioOnly: boolean;
};

export function defaultMirrors(): Mirror[] {
  return [
    { name: 'local-ontario', url: LOCAL_ONTARIO, misses: 0, coolUntil: 0, ontarioOnly: true },
    { name: 'kumi', url: 'https://overpass.kumi.systems/api/interpreter', misses: 0, coolUntil: 0, ontarioOnly: false },
    { name: 'private.coffee', url: 'https://overpass.private.coffee/api/interpreter', misses: 0, coolUntil: 0, ontarioOnly: false },
    { name: 'overpass-api.de', url: 'https://overpass-api.de/api/interpreter', misses: 0, coolUntil: 0, ontarioOnly: false },
  ];
}

export function bboxIsOntario(minLon: number, minLat: number, maxLon: number, maxLat: number): boolean {
  const o = ONTARIO_SOUTH;
  return minLon >= o.minLon - 0.5 && maxLon <= o.maxLon + 0.5 && minLat >= o.minLat - 0.5 && maxLat <= o.maxLat + 0.5;
}

export function pickMirrors(all: Mirror[], now: number, ontario: boolean): Mirror[] {
  return all.filter((m) => {
    if (m.coolUntil > now) return false;
    if (m.ontarioOnly && !ontario) return false;
    return true;
  });
}

/** Record a missed tile. After MISS_LIMIT misses, cool the mirror (10 min local, 5 min public). */
export function recordMiss(m: Mirror, now: number): void {
  m.misses += 1;
  if (m.misses >= MISS_LIMIT) {
    m.coolUntil = now + (m.ontarioOnly ? 600_000 : 300_000);
    m.misses = 0;
  }
}

export function recordHit(m: Mirror): void {
  m.misses = 0;
  m.coolUntil = 0;
}

export function cooldownMsRemaining(m: Mirror, now: number): number {
  return Math.max(0, m.coolUntil - now);
}

/**
 * Build an Overpass QL query for southern Ontario features.
 * Tight feature set: admin boundaries + water + motorway + trunk.
 */
export function buildQuery(bbox: { minLon: number; minLat: number; maxLon: number; maxLat: number }): string {
  const { minLon, minLat, maxLon, maxLat } = bbox;
  return `[out:json][timeout:25];
(
  // Admin boundaries
  relation["boundary"="administrative"]["admin_level"="6"](${minLon},${minLat},${maxLon},${maxLat});
  relation["boundary"="administrative"]["admin_level"="8"](${minLon},${minLat},${maxLon},${maxLat});
  relation["boundary"="administrative"]["admin_level"="9"](${minLon},${minLat},${maxLon},${maxLat});

  // Water features
  way["natural"="water"]["waterway"!~"^(river|canal|stream|drain)"](${minLon},${minLat},${maxLon},${maxLat});
  way["natural"="water"]["water"](${minLon},${minLat},${maxLon},${maxLat});
  way["natural"="coastline"](${minLon},${minLat},${maxLon},${maxLat});

  // Roads
  way["highway"="motorway"](${minLon},${minLat},${maxLon},${maxLat});
  way["highway"="motorway_link"](${minLon},${minLat},${maxLon},${maxLat});
  way["highway"="trunk"](${minLon},${minLat},${maxLon},${maxLat});
  way["highway"="trunk_link"](${minLon},${minLat},${maxLon},${maxLat});
);
out body;
>;
out skel qt;
`;
}

/**
 * Query Overpass API with fallback to public mirrors.
 * @param ql Overpass QL query string
 * @param opts Options including mirrors list and current timestamp
 */
export async function queryOverpass(
  ql: string,
  opts: {
    mirrors: Mirror[];
    now: number;
    ontario: boolean;
  }
): Promise<{ data: any; mirror: Mirror } | null> {
  const { mirrors, now, ontario } = opts;
  const candidates = pickMirrors(mirrors, now, ontario);

  for (const mirror of candidates) {
    try {
      const controller = new AbortController();
      const timeout = mirror.url === LOCAL_ONTARIO
        ? LOCAL_TIMEOUT_MS
        : PUBLIC_TIMEOUT_MS;

      const timeoutId = setTimeout(() => controller.abort(), timeout);

      const res = await fetch(mirror.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(ql)}`,
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      recordHit(mirror);
      return { data, mirror };
    } catch (err) {
      recordMiss(mirror, now);
      continue;
    }
  }

  return null;
}
