/** Summer smog scenario for southern Ontario. ESTIMATE: illustrative profile. */

import { BackgroundGrid } from './background.ts';
import { demoBackground } from './background.ts';
import { aqhiFromSeries } from './aqhi.ts';

/** Available scenarios */
export type ScenarioName = 'none' | 'summer-smog' | 'wildfire-smoke';

/** Scenario context */
export type ScenarioContext = {
  /** Current background grid */
  background: BackgroundGrid;
  /** Current AQHI value */
  aqhi: number;
  /** Update callback */
  update: (aqhi: number) => void;
};

/** Scenario definitions */
export const SCENARIOS: Record<ScenarioName, {
  label: string;
  apply: (ctx: ScenarioContext) => void;
}> = {
  'none': {
    label: 'none',
    apply(ctx) {
      // Default demo state
      const sample = ctx.background.values.map(p => p[0]);
      const aqhi = aqhiFromSeries(
        [sample[1]], // NO
        [sample[0]], // O3
        [sample[4]], // PM2.5
        false
      );
      ctx.update(aqhi);
    }
  },
  'summer-smog': {
    label: 'summer smog',
    apply(ctx) {
      // ESTIMATE: elevated O3 and PM2.5 typical of regional summer smog
      // Base on demo background but modify pollutant values
      const base = demoBackground();

      // Create modified values: increase O3 and PM2.5, slightly reduce NO
      const modifiedValues: number[][] = [];
      const pollutants = [...base.pollutants];

      for (let i = 0; i < pollutants.length; i++) {
        const pollutant = pollutants[i];
        const values = base.values[i];
        const modified: number[] = [];

        for (let j = 0; j < values.length; j++) {
          let val = values[j];

          // O3: +50% for summer smog
          if (pollutant === 'O3') {
            val = Math.max(10, val * 1.5);
          }
          // PM2.5: +30% for summer smog
          else if (pollutant === 'PM2.5') {
            val = Math.max(5, val * 1.3);
          }
          // NO: -20% (O3 titration effect)
          else if (pollutant === 'NO') {
            val = Math.max(0, val * 0.8);
          }
          // Other pollutants unchanged

          modified.push(val);
        }

        modifiedValues.push(modified);
      }

      const smogGrid: BackgroundGrid = {
        ...base,
        values: modifiedValues,
        timestamp: new Date().toISOString(),
        license: 'Open Government Licence – Canada (ESTIMATE: summer smog scenario)'
      };

      // Sample at origin (near Kitchener-Waterloo)
      const sample = smogGrid.values.map(p => p[0]);
      const aqhi = aqhiFromSeries(
        [sample[1]], // NO
        [sample[0]], // O3
        [sample[4]], // PM2.5
        false
      );

      ctx.update(aqhi);
    }
  },
  'wildfire-smoke': {
    label: 'wildfire smoke',
    apply(ctx) {
      // ESTIMATE: illustrative wildfire smoke event with elevated PM2.5
      // Simulates a day where PM2.5 crosses 100 µg/m³ threshold
      const base = demoBackground();

      // Create modified values: significantly increase PM2.5 for wildfire smoke
      const modifiedValues: number[][] = [];
      const pollutants = [...base.pollutants];

      for (let i = 0; i < pollutants.length; i++) {
        const pollutant = pollutants[i];
        const values = base.values[i];
        const modified: number[] = [];

        for (let j = 0; j < values.length; j++) {
          let val = values[j];

          // PM2.5: +200% for wildfire smoke (ESTIMATE: illustrative event)
          if (pollutant === 'PM2.5') {
            val = Math.max(50, val * 3.0);
          }
          // Other pollutants unchanged

          modified.push(val);
        }

        modifiedValues.push(modified);
      }

      const smokeGrid: BackgroundGrid = {
        ...base,
        values: modifiedValues,
        timestamp: new Date().toISOString(),
        license: 'Open Government Licence – Canada (ESTIMATE: wildfire smoke scenario)'
      };

      // Sample at origin (near Kitchener-Waterloo)
      const sample = smokeGrid.values.map(p => p[0]);
      // Use wildfire override: ceil(PM2.5/10)
      const aqhi = aqhiFromSeries(
        [sample[1]], // NO
        [sample[0]], // O3
        [sample[4]], // PM2.5
        true // wildfire override enabled
      );

      ctx.update(aqhi);
    }
  }
};

/**
 * Apply a scenario by name
 * @param name Scenario name
 * @param ctx Scenario context
 */
export function applyScenario(name: ScenarioName, ctx: ScenarioContext): void {
  const scenario = SCENARIOS[name];
  if (scenario) {
    scenario.apply(ctx);
  }
}
