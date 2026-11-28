/** Official Ontario AQHI stations. */
export type Station = {
  id: string;
  name: string;
  lon: number;
  lat: number;
  notes?: string;
};

export type StationsFeatureCollection = {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    properties: Station;
    geometry: {
      type: 'Point';
      coordinates: [number, number];
    };
  }>;
};

/** Parse stations JSON into Station objects. */
export function parseStations(json: StationsFeatureCollection): Station[] {
  return json.features.map(f => f.properties);
}

/** Load stations from the baked JSON file. */
export async function loadStations(): Promise<Station[]> {
  const res = await fetch('./data/stations.json');
  if (!res.ok) throw new Error(`Failed to load stations: ${res.status}`);
  return parseStations(await res.json());
}
