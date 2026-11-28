# Sources — Ontario Air

Public sources only. No API keys. Mark modelled or converted values **ESTIMATE**. Do not alter the meaning of official ECCC alerts.

## Stations and AQHI observations

- MSC GeoMet AQHI stations (no key): https://api.weather.gc.ca/collections/aqhi-stations. **Used in:** station data.
- Datamart Ontario AQHI realtime CSV: https://dd.weather.gc.ca/today/air_quality/aqhi/ont/observation/realtime/csv. **Used in:** AQHI observations.
- There is no Waterloo AQHI station; use Kitchener and Guelph (and the rest of the official Ontario list) as sensors.
- Community AQHI, a station reading, a RAQDPS 10 km cell and a coarser global model can disagree. Show the source; do not silently average them away.

## AQHI formula

- Stieb, D.M. et al. (2008), “A new multipollutant, no-threshold air quality health index…”, *J. Occup. Environ. Med.* https://pubmed.ncbi.nlm.nih.gov/18376646/
- ECCC AQHI method (3-hour trailing averages; NO2 and O3 in ppb, PM2.5 in µg/m³). **Used in:** AQHI calculation.
- Wildfire override `ceil(PM2.5 / 10)` is **ESTIMATE**, following British Columbia practice, not official federal AQHI.

## Forecast background and wind

- RAQDPS (10 km, 72 h; includes wildfire smoke): https://eccc-msc.github.io/open-data/msc-data/nwp_raqdps/readme_raqdps_en/
  GeoMet WMS/WCS or Datamart GRIB2. **Do not bulk-scrape WMS tiles.** MSC usage policy: contact MSC if ≥ 86,400 requests/day. **Used in:** demo background.
- Wind: ECCC or Open-Meteo Forecast API (non-commercial free tier, CC BY 4.0). **Used in:** wind data.

## Emissions

- NPRI bulk CSV, Open Government Licence – Canada: https://open.canada.ca/data/en/dataset/40e01423-7728-429c-ac9d-2954385ccdfb
  Hourly rates derived from annual totals are **ESTIMATE**. NPRI excludes vehicles, fires and transboundary contributions. **Used in:** demo point sources.

## Map, terrain, licences

- OpenStreetMap, ODbL: Ontario extract via `http://127.0.0.1:12346/api/interpreter` on nigian, public mirrors as fallback. © OpenStreetMap contributors. **Used in:** map background.
- DEM: Open-Meteo or other public DEM as added in later prompts; cache under the 16 GB LRU.
- ECCC end-use licence: attribution required; do not alter alert meaning.
- Physics reference: Turner, *Workbook of Atmospheric Dispersion Estimates*, https://nepis.epa.gov/Exe/ZyPURL.cgi?Dockey=9101GKEZ.TXT

## Not used in v0.1

OpenAQ, AirNow, CAMS ADS, FIRMS (require keys). Sentinel-5P column products (not surface AQHI).
