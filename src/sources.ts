/** NPRI major point sources in southern Ontario. */
export type PointSource = {
  id: string;
  name: string;
  lon: number;
  lat: number;
  pollutant: 'NO2' | 'SO2' | 'PM2.5';
  annualKg: number;
  hourlyGPerS: number;
  estimate: true;
  excludedNote: string;
  /** Effective stack height in metres if known; plume.ts defaults to 80 m (ESTIMATE). */
  stackHeightM?: number;
};

export function parseNpri(json: any): PointSource[] {
  if (!json?.features) return [];
  return json.features.map((f: any) => ({
    id: f.properties.id,
    name: f.properties.name,
    lon: f.geometry.coordinates[0],
    lat: f.geometry.coordinates[1],
    pollutant: f.properties.pollutant,
    annualKg: f.properties.annualKg,
    hourlyGPerS: f.properties.hourlyGPerS,
    estimate: true,
    excludedNote: f.properties.excludedNote,
    stackHeightM: typeof f.properties.stackHeightM === 'number' ? f.properties.stackHeightM : undefined,
  }));
}

export function demoSources(): PointSource[] {
  // ESTIMATE hourly rates derived from annual totals.
  // NPRI excludes vehicles, fires, and transboundary contributions.
  return [
    {
      id: 'npri-1',
      name: 'Hamilton Steel Plant',
      lon: -79.83,
      lat: 43.25,
      pollutant: 'NO2',
      annualKg: 500000,
      hourlyGPerS: 15.28,
      estimate: true,
      excludedNote: 'Vehicles, fires, and transboundary flow excluded',
    },
    {
      id: 'npri-2',
      name: 'Sarnia Chemical Valley',
      lon: -82.40,
      lat: 42.98,
      pollutant: 'SO2',
      annualKg: 300000,
      hourlyGPerS: 8.93,
      estimate: true,
      excludedNote: 'Vehicles, fires, and transboundary flow excluded',
    },
    {
      id: 'npri-3',
      name: 'Nanticoke Generating Station',
      lon: -80.23,
      lat: 42.38,
      pollutant: 'PM2.5',
      annualKg: 150000,
      hourlyGPerS: 4.46,
      estimate: true,
      excludedNote: 'Vehicles, fires, and transboundary flow excluded',
    },
  ];
}
