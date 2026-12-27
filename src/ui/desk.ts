/**
 * Operator desk HUD: AQHI KPI (3-hour trailing NO2/O3/PM2.5, official ECCC formula),
 * station count, selected station, and a wildfire-override toggle.
 * The wildfire override ceil(PM2.5/10) is an ESTIMATE (BC practice), not official federal AQHI.
 * Canadian AQHI only — no US AQI anywhere.
 */
import { aqhiFromSeries, formatAqhi } from '../aqhi.ts';

export type DeskStation = { id: string; name: string };

/** Hourly series, oldest → newest. NO2/O3 in ppb, PM2.5 in µg/m³. */
export type DeskSeries = { no2Ppb: number[]; o3Ppb: number[]; pm25UgM3: number[]; source: string; demo: boolean };

/** Official published AQHI per station id (ECCC Datamart). Shown as-is instead of recomputing from pollutants. */
let published = new Map<string, { aqhi: number; source: string }>();

export type Desk = {
  setStations(stations: DeskStation[]): void;
  select(id: string): void;
  setSeries(id: string, series: DeskSeries): void;
  /** Scenario override value (ESTIMATE); null returns to station data. */
  setScenarioAqhi(value: number | null, label?: string): void;
  isWildfire(): boolean;
  render(): void;
  /** AQHI text for a station by id or name (case-insensitive), or null if no such station/series. */
  stationAqhi(idOrName: string): { text: string; source: string } | null;
  /** Replace the published-AQHI table (live Datamart). Pass an empty map to return to series/demo. */
  setPublishedAqhi(values: Map<string, { aqhi: number; source: string }>): void;
  showFaceplate(fp: Faceplate | null): void;
};

/** Compact SCADA-style faceplate for a picked marker or point source. */
export type Faceplate = {
  title: string;
  kind: 'station' | 'city' | 'source';
  lon: number;
  lat: number;
  /** e.g. "AQHI 3" or "SO2 8.93 g/s ESTIMATE" */
  value: string;
  /** e.g. "MSC station", "NPRI ESTIMATE", "RAQDPS", "demo fixture" */
  source: string;
};

function buildFaceplate(): { el: HTMLElement; fill(fp: Faceplate | null): void } {
  const el = document.createElement('aside');
  el.id = 'faceplate';
  el.hidden = true;
  const head = document.createElement('div');
  head.className = 'fp-head';
  const title = document.createElement('b');
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '×';
  close.title = 'Close';
  close.addEventListener('click', () => { el.hidden = true; });
  head.append(title, close);
  const rows = document.createElement('div');
  el.append(head, rows);
  const row = (k: string, v: string): HTMLElement => {
    const r = document.createElement('div');
    r.className = 'kpi';
    const a = document.createElement('span');
    a.textContent = k;
    const b = document.createElement('b');
    b.textContent = v;
    r.append(a, b);
    return r;
  };
  return {
    el,
    fill(fp: Faceplate | null): void {
      if (!fp) { el.hidden = true; return; }
      title.textContent = fp.title;
      el.dataset.kind = fp.kind;
      rows.replaceChildren(
        row('Type', fp.kind),
        row('Lat, lon', `${fp.lat.toFixed(4)}, ${fp.lon.toFixed(4)}`),
        row(fp.kind === 'source' ? 'Emission' : 'AQHI', fp.value),
        row('Source:', fp.source),
      );
      el.hidden = false;
    },
  };
}

export function bindDesk(root: HTMLElement): Desk {
  const kpiAqhi = root.querySelector<HTMLElement>('#kpiAqhi') ?? document.querySelector<HTMLElement>('#kpiAqhi');
  const kpiStations = root.querySelector<HTMLElement>('#kpiStations') ?? document.querySelector<HTMLElement>('#kpiStations');

  const stationRow = document.createElement('div');
  stationRow.className = 'kpi';
  const stationLabel = document.createElement('span');
  stationLabel.textContent = 'Station';
  const stationSelect = document.createElement('select');
  stationSelect.id = 'stationSelect';
  stationRow.append(stationLabel, stationSelect);

  const wfRow = document.createElement('label');
  wfRow.className = 'kpi';
  const wfText = document.createElement('span');
  wfText.textContent = 'Wildfire override (ESTIMATE)';
  const wildfire = document.createElement('input');
  wildfire.type = 'checkbox';
  wildfire.id = 'wildfireMode';
  wfRow.append(wfText, wildfire);

  const note = document.createElement('p');
  note.id = 'aqhiNote';
  note.className = 'sub';

  root.append(stationRow, wfRow, note);

  // Faceplate sits beside the HUD (same positioned parent), never over #top.
  const faceplate = buildFaceplate();
  (root.parentElement ?? document.body).append(faceplate.el);

  let stations: DeskStation[] = [];
  let selected = '';
  const series = new Map<string, DeskSeries>();
  let scenario: { value: number; label: string } | null = null;

  function render(): void {
    if (kpiStations) kpiStations.textContent = String(stations.length);
    if (!kpiAqhi) return;
    const name = stations.find((s) => s.id === selected)?.name ?? '—';
    if (scenario) {
      kpiAqhi.textContent = `${formatAqhi(scenario.value)} ESTIMATE`;
      note.textContent = `Scenario: ${scenario.label} (illustrative, not a forecast)`;
      return;
    }
    const pub = published.get(selected);
    if (pub && !wildfire.checked) {
      kpiAqhi.textContent = formatAqhi(pub.aqhi);
      kpiAqhi.title = 'Official AQHI published by ECCC (Datamart realtime observation)';
      note.textContent = name + ': ' + pub.source;
      return;
    }
    const s = series.get(selected);
    if (!s) {
      kpiAqhi.textContent = '—';
      note.textContent = `${name}: no observations`;
      return;
    }
    const wf = wildfire.checked;
    const v = aqhiFromSeries(s.no2Ppb, s.o3Ppb, s.pm25UgM3, wf);
    kpiAqhi.textContent = wf ? `${formatAqhi(v)} ESTIMATE (wildfire override)` : formatAqhi(v);
    kpiAqhi.title = wf ? 'ceil(latest hourly PM2.5 / 10) — ESTIMATE, BC practice, not official AQHI' : 'AQHI from 3-hour trailing NO2, O3, PM2.5 (ECCC formula)';
    note.textContent = `${name}: ${s.source}${s.demo ? ' — demo series, not live' : ''}`;
  }

  stationSelect.addEventListener('change', () => { selected = stationSelect.value; render(); });
  wildfire.addEventListener('change', () => render());

  return {
    setStations(list: DeskStation[]): void {
      stations = list.slice();
      stationSelect.replaceChildren(...stations.map((s) => {
        const o = document.createElement('option');
        o.value = s.id;
        o.textContent = s.name;
        return o;
      }));
      if (!stations.some((s) => s.id === selected)) selected = stations[0]?.id ?? '';
      stationSelect.value = selected;
      render();
    },
    select(id: string): void { selected = id; stationSelect.value = id; render(); },
    setSeries(id: string, s: DeskSeries): void { series.set(id, s); render(); },
    setScenarioAqhi(value: number | null, label = ''): void {
      scenario = value === null || !Number.isFinite(value) ? null : { value, label };
      render();
    },
    isWildfire(): boolean { return wildfire.checked; },
    render,
    stationAqhi(idOrName: string): { text: string; source: string } | null {
      const q = idOrName.toLowerCase();
      const st = stations.find((x) => x.id.toLowerCase() === q || x.name.toLowerCase().replace(/ \(demo\)$/, '') === q);
      if (!st) return null;
      const pub = published.get(st.id);
      if (pub && !wildfire.checked) return { text: formatAqhi(pub.aqhi), source: pub.source };
      const s = series.get(st.id);
      if (!s) return null;
      const wf = wildfire.checked;
      const v = aqhiFromSeries(s.no2Ppb, s.o3Ppb, s.pm25UgM3, wf);
      return {
        text: wf ? `${formatAqhi(v)} ESTIMATE (wildfire override)` : formatAqhi(v),
        source: s.demo ? `MSC station, ${s.source}` : s.source,
      };
    },
    showFaceplate(fp: Faceplate | null): void { faceplate.fill(fp); },
    setPublishedAqhi(values): void { published = new Map(values); render(); },
  };
}
