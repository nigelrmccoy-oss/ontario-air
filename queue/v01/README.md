# Ontario Air v0.1 — Game Coder prompt pack

Source of truth: `/home/nig/ontario-air/queue/v01/`. Desktop symlink: `~/Desktop/ontario-air-devstral-prompts`.
Branch: `gamecoder/ontario-air-v01` (never `main`). Repo: `/home/nig/ontario-air`.

These prompts are for Game Coder / Devstral via the nigian queue (`/mnt/240G/ai/coder/queue/pending/`). Enqueue **01–16 only** as `zzzz-air-NN-<slug>.md` so they sort after `zzz-swo-v06-*`. **Do not enqueue `99-v010-final-gate.md` or this README** — the daemon never pushes.

## Goal

A playable unofficial Southern Ontario AQ operator desk: OSM map + 16 GB cache, official AQHI stations (no Waterloo station; Kitchener and Guelph are the local sensors), live/fixture AQHI, RAQDPS 10 km background, NPRI point sources with ESTIMATE hourly rates, Pasquill–Gifford Gaussian plumes, and two replayable scenarios (summer smog, wildfire smoke). Public sources only, no keys.

## Run order

| # | File | Depends | Task |
|---|---|---|---|
| 01 | `01-so-map-chrome.md` | none | Southern Ontario framing and operator chrome |
| 02 | `02-map-cache-bytes.md` | none | 16 GB byte-accurate LRU evict in MapCache |
| 03 | `03-cache-options-ui.md` | 02 | Options polish (size, count, persist, Clear) |
| 04 | `04-overpass-osm.md` | 02 | Local Ontario Overpass + fallback + ODbL bake |
| 05 | `05-bake-stations.md` | none | MSC GeoMet / Datamart station list + fixture |
| 06 | `06-aqhi-obs.md` | 05, 10 kernel | Parse realtime AQHI CSV (fixture in tests) |
| 07 | `07-raqdps-background.md` | none | RAQDPS background from a small fixture (no WMS scrape) |
| 08 | `08-wind-grid.md` | none | Wind grid (Open-Meteo / ECCC; fixture in tests) |
| 09 | `09-npri-sources.md` | none | NPRI major points, ESTIMATE hourly rates |
| 10 | `10-aqhi-desk.md` | 05, 06 | Wire AQHI 3 h trailing + wildfire override to the HUD |
| 11 | `11-gaussian-plume.md` | 08, 09 | Overlay plumes on the wind grid |
| 12 | `12-scada-desk.md` | 10 | Station / source SCADA panels |
| 13 | `13-scenario-smog.md` | 07, 10, 11 | Summer smog scenario |
| 14 | `14-scenario-wildfire.md` | 07, 10, 11 | Wildfire smoke scenario |
| 15 | `15-attribution.md` | all prior | Footer + SOURCES wiring |
| 16 | `16-tests-polish.md` | 13, 14 | Extra tests and polish |
| 99 | `99-v010-final-gate.md` | 01–16 | **Manual.** Not for `pending/`. |

## Data sources

See `/home/nig/ontario-air/SOURCES.md` and `docs/research-brief.md`. Skip OpenAQ, AirNow, CAMS ADS, FIRMS, Sentinel-5P. Do not bulk-scrape MSC WMS.

## Acceptance for the pack

`npm test` and `npm run build` stay green after every prompt. Footer shows ODbL + ECCC credit. Options shows cache size and Clear. Two scenarios can be started from the desk. All modelled rates and the wildfire AQHI override are labelled ESTIMATE.
