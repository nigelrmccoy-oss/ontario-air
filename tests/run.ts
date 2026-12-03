import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { aqhiContinuous, trailingMean, wildfireOverrideAqhi, aqhiFromSeries } from '../src/aqhi.ts';
import { pasquillGiffordSigma, gaussianPlumeConcentration, samplePlumeField, plumeOffsetM } from '../src/plume.ts';
import { CACHE_VERSION, CACHE_CAP_BYTES, cacheKey, mayPersist, evictOldest } from '../src/map/MapCache.ts';
import {
  LOCAL_ONTARIO, MISS_LIMIT, bboxIsOntario, defaultMirrors, pickMirrors, recordMiss, recordHit,
} from '../src/map/OverpassClient.ts';

let failed = 0;
function check(name: string, fn: () => void): void {
  try { fn(); console.log('ok', name); }
  catch (e) { failed++; console.error('FAIL', name, e); }
}

check('cache version prefix and 16 GB cap', () => {
  assert.equal(CACHE_VERSION, 'v1');
  assert.equal(CACHE_CAP_BYTES, 16 * 1024 ** 3);
  assert.equal(cacheKey('overpass', 'tile:12/1141/1498'), 'v1:overpass:tile:12/1141/1498');
});

check('mayPersist blocks Bing, Cesium ion, Google 3D Tiles', () => {
  assert.equal(mayPersist('https://example.org/osm/12/0/0.json'), true);
  assert.equal(mayPersist('https://t.ssl.ak.dynamic.tiles.virtualearth.net/comp/ch/0'), false);
  assert.equal(mayPersist('https://api.cesium.com/v1/assets/1/endpoint'), false);
  assert.equal(mayPersist('https://tile.googleapis.com/v1/3dtiles/root.json'), false);
});

check('evictOldest: under cap keeps all; over cap drops oldest first; input untouched', () => {
  const entries = [
    { key: 'v1:dem:c', t: 30, bytes: 40 },
    { key: 'v1:dem:a', t: 10, bytes: 50 },
    { key: 'v1:dem:b', t: 20, bytes: 30 },
  ];
  const under = evictOldest(entries, 120);
  assert.deepEqual(under.evict, []);
  assert.equal(under.keep.length, 3);
  const over = evictOldest(entries, 60);
  assert.deepEqual(over.evict, ['v1:dem:a', 'v1:dem:b']);
  assert.deepEqual(over.keep.map((e) => e.key), ['v1:dem:c']);
  assert.ok(over.keep.reduce((n, e) => n + e.bytes, 0) <= 60);
  assert.equal(entries.length, 3);
  assert.equal(entries[1].key, 'v1:dem:a');
  assert.equal(mayPersist('https://ecn.t0.tiles.virtualearth.net/tiles/a0.jpeg'), false);
  assert.equal(mayPersist('https://api.cesium.com/v1/assets/2/endpoint'), false);
  assert.equal(mayPersist('https://tile.googleapis.com/v1/3dtiles/root.json'), false);
});

check('Ontario Overpass URL and 3-miss cooldown', () => {
  assert.equal(LOCAL_ONTARIO, 'http://127.0.0.1:12346/api/interpreter');
  assert.equal(MISS_LIMIT, 3);
  assert.equal(bboxIsOntario(-80.5, 43.4, -80.2, 43.6), true);
  assert.equal(bboxIsOntario(100, 20, 120, 40), false);
  const ms = defaultMirrors();
  const now = 1_000_000;
  assert.equal(pickMirrors(ms, now, false).some((m) => m.ontarioOnly), false);
  assert.equal(pickMirrors(ms, now, true)[0].ontarioOnly, true);
  const local = ms[0];
  recordMiss(local, now);
  recordMiss(local, now);
  assert.equal(local.coolUntil, 0);
  recordMiss(local, now);
  assert.ok(local.coolUntil > now);
  assert.equal(pickMirrors(ms, now, true).some((m) => m.name === 'local-ontario'), false);
  recordHit(local);
  assert.equal(local.coolUntil, 0);
});

check('AQHI formula on a known triple', () => {
  const got = aqhiContinuous(20, 30, 10);
  const terms = (Math.exp(0.000871 * 20) - 1) + (Math.exp(0.000537 * 30) - 1) + (Math.exp(0.000487 * 10) - 1);
  const want = (10 / 10.4) * 100 * terms;
  assert.ok(Math.abs(got - want) < 1e-12);
  assert.ok(got > 3 && got < 5, `expected ~3.7, got ${got}`);
  assert.equal(trailingMean([1, 2, 3, 4], 3), 3);
  assert.equal(wildfireOverrideAqhi(25), 3);
  assert.equal(aqhiFromSeries([1], [1], [25], true), 3);
});

check('Pasquill–Gifford Gaussian plume is finite and decreases off-axis', () => {
  const { sy, sz } = pasquillGiffordSigma('D', 1000);
  assert.ok(sy > 0 && sz > 0);
  const on = gaussianPlumeConcentration({ qGPerS: 1, uMps: 5, xM: 1000, yM: 0, zM: 0, hM: 50, stability: 'D' });
  const off = gaussianPlumeConcentration({ qGPerS: 1, uMps: 5, xM: 1000, yM: 500, zM: 0, hM: 50, stability: 'D' });
  assert.ok(on > 0 && off >= 0 && off < on);
});

check('samplePlumeField: wind FROM west carries plume east; two sources double; upwind ~0', () => {
  const src = { lon: -80.0, lat: 43.5, hourlyGPerS: 10, pollutant: 'SO2', stackHeightM: 50 };
  const wind = { speedMps: 5, dirFromDeg: 270 }; // blows FROM the west, plume travels east
  const east = { lon: -79.96, lat: 43.5 }; // ~3.2 km east = downwind
  const off = plumeOffsetM(src, east.lon, east.lat, wind.dirFromDeg);
  assert.ok(off.xM > 3000 && off.xM < 3400, `xM ${off.xM}`);
  assert.ok(Math.abs(off.yM) < 1);
  const one = samplePlumeField([src], wind, east.lon, east.lat, { stability: 'D' });
  const two = samplePlumeField([src, { ...src }], wind, east.lon, east.lat, { stability: 'D' });
  assert.ok(one > 0, `downwind value ${one}`);
  assert.ok(Math.abs(two - 2 * one) < 1e-12 * Math.max(1, one));
  const upwind = samplePlumeField([src], wind, -80.04, 43.5, { stability: 'D' });
  assert.ok(upwind < one * 1e-6, `upwind ${upwind}`);
  assert.throws(() => samplePlumeField([src], wind, east.lon, east.lat, { pollutant: 'O3' }));
});

check('bake-stations.mjs --dry-run exits 0 without network', () => {
  const result = spawnSync('node', ['scripts/bake-stations.mjs', '--dry-run'], {
    stdio: 'pipe',
    encoding: 'utf-8',
    timeout: 5000
  });
  assert.equal(result.status, 0, `Expected exit 0, got ${result.status}`);
  assert.match(result.stdout, /dry-run: no network/, 'Expected dry-run message');
});

{
  try {
    const { parseStations } = await import('../src/stations.ts');
    check('parseStations extracts properties and geometry', () => {
      const fc = {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { id: 's1', name: 'Station 1', lon: -80, lat: 43, notes: 'test' },
            geometry: { type: 'Point', coordinates: [-80, 43] }
          }
        ]
      };
      const stations = parseStations(fc);
      assert.equal(stations.length, 1);
      assert.equal(stations[0].id, 's1');
      assert.equal(stations[0].name, 'Station 1');
      assert.equal(stations[0].lon, -80);
      assert.equal(stations[0].lat, 43);
      assert.equal(stations[0].notes, 'test');
    });
  } catch (e) {
    console.log('skip parseStations (not present)');
  }

  try {
    const { parseAqhiCsv } = await import('../src/aqhi.ts');
    check('parseAqhiCsv parses CSV with headers', () => {
      const csv = 'stationId,stationName,no2Ppb,o3Ppb,pm25UgM3,aqhi,timestamp\ns1,Station 1,20,30,10,4,2024-01-01T00:00:00Z';
      const obs = parseAqhiCsv(csv);
      assert.equal(obs.length, 1);
      assert.equal(obs[0].stationId, 's1');
      assert.equal(obs[0].stationName, 'Station 1');
      assert.equal(obs[0].no2Ppb, 20);
      assert.equal(obs[0].o3Ppb, 30);
      assert.equal(obs[0].pm25UgM3, 10);
      assert.equal(obs[0].aqhi, 4);
      assert.equal(obs[0].timestamp, '2024-01-01T00:00:00Z');
    });
  } catch (e) {
    console.log('skip parseAqhiCsv (not present)');
  }
}

if (failed) {
  console.error(`${failed} failed`);
  process.exit(1);
}
console.log('all tests passed');
