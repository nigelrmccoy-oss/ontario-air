# Ontario Air

Unofficial Southern Ontario air-quality operator desk (Waterloo–GTA–Hamilton–Windsor). Browser sim: Vite + TypeScript + Three.js. **Not affiliated with Environment and Climate Change Canada, the Province of Ontario, or any municipality.**

Version **v0.1.0** — scaffold. Playable v0.1 features (stations, RAQDPS background, NPRI plumes, two scenarios) are implemented on the local `gamecoder/ontario-air-v01` branch via the prompt pack in [`queue/v01/`](queue/v01/).

## Run

```bash
npm install
npm test
npm run dev    # http://127.0.0.1:5187/
```

Work on **nigian**. Do not start a long-lived dev server and leave it running. Wrap heavy checks in `flock /tmp/nigian-heavy-tests.lock timeout 900 …`.

## Map data and cache

- Ontario OSM comes from the nig-drives Overpass on nigian (`http://127.0.0.1:12346/api/interpreter`), with public-mirror fallback. After **3 missed tiles** a mirror is cooled down. **Never touch the overpass-ontario container.**
- Scenery cache: 16 GB LRU, IndexedDB + `navigator.storage.persist()`, version-prefixed keys, cache-first. Exe builds may attach a disk folder later. Options shows size / tile count / persist flag and a Clear button.
- Bing, Cesium ion and Google 3D Tiles are **never** written to the disk/IDB cache (HTTP headers only).
- OSM is ODbL: keep `© OpenStreetMap contributors` in the footer.

## Physics (v0.1)

- **AQHI** (Stieb 2008 / ECCC): `(10/10.4)*100*[(e^(0.000871·NO2)-1)+(e^(0.000537·O3)-1)+(e^(0.000487·PM2.5)-1)]` on 3-hour trailing averages (NO2/O3 in ppb, PM2.5 in µg/m³). Wildfire override `ceil(PM2.5/10)` is **ESTIMATE** (BC practice), hourly PM2.5 only. US AQI is not AQHI.
- **Gaussian plume** with Pasquill–Gifford σy/σz (Turner Workbook). Steady plume is wrong in shifting winds and is not an ozone chemistry model.
- **RAQDPS** 10 km / 72 h fields as background (O3, NO, NO2, SO2, PM2.5, PM10, including wildfire smoke). Do not bulk-scrape MSC WMS tiles (MSC usage policy).
- NPRI annual totals converted to hourly rates are **ESTIMATE**. NPRI excludes vehicles, fires and transboundary flow.

## Sources

See [SOURCES.md](SOURCES.md). Public sources only, no API keys. Skip OpenAQ, AirNow, CAMS ADS, FIRMS (keys) and Sentinel-5P (columns, not surface).

## Licence

MIT for the code. Data keeps its own licences (ODbL, OGL-Canada, ECCC end-use, CC BY 4.0).
