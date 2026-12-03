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

export type Desk = {
  setStations(stations: DeskStation[]): void;
  select(id: string): void;
  setSeries(id: string, series: DeskSeries): void;
  /** Scenario override value (ESTIMATE); null returns to station data. */
  setScenarioAqhi(value: number | null, label?: string): void;
  isWildfire(): boolean;
  render(): void;
};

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
  };
}
