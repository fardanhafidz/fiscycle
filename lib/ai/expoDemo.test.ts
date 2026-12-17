import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as nodeModule from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import type { Pond } from '../types/auth-mitra';
import type { NormalizedReading } from '../types/pools';

type ResolveContext = { parentURL?: string };
type NextResolve = (specifier: string, context: ResolveContext) => unknown;
const registerHooksFn = (
  nodeModule as unknown as {
    registerHooks?: (hooks: {
      resolve: (
        specifier: string,
        context: ResolveContext,
        nextResolve: NextResolve
      ) => unknown;
    }) => void;
  }
).registerHooks;

registerHooksFn?.({
  resolve(specifier: string, context: ResolveContext, nextResolve: NextResolve) {
    if (
      (specifier.startsWith('./') || specifier.startsWith('../')) &&
      !path.extname(specifier) &&
      context.parentURL?.startsWith('file:')
    ) {
      const candidate = path.resolve(
        path.dirname(fileURLToPath(context.parentURL)),
        `${specifier}.ts`
      );
      if (fs.existsSync(candidate)) {
        return nextResolve(`${specifier}.ts`, context);
      }
    }
    return nextResolve(specifier, context);
  },
});

const require = nodeModule.createRequire(import.meta.url);
const { isSeededDemoAccount } = require('../seededAccount.ts') as typeof import('../seededAccount');
const { computeLocalWaterV3 } = require('./waterV3.ts') as typeof import('./waterV3');
const {
  buildExpoScenarioReadings,
  computeFleetWaterAiSummary,
} = require('./expoDemo.ts') as typeof import('./expoDemo');

function makePond(id: string, name: string, readings: NormalizedReading[]): Pond {
  const latest = readings[readings.length - 1] ?? null;
  return {
    id,
    farmId: 'FARM-0028',
    name,
    species: 'Lele',
    status: 'Baik',
    areaM2: 200,
    depthM: 1.5,
    stockedDate: '2026-10-01',
    initialPopulation: 3000,
    cycleDay: 30,
    cycleStage: 'Pertumbuhan',
    imageUrl: '/images/pond-1.jpg',
    telemetry: {
      recordedAt: latest?.timestamp ?? '',
      ph: latest?.ph ?? null,
      temperatureC: latest?.temperature ?? null,
      dissolvedOxygenMgL: null,
      turbidityNtu: latest?.turbidity ?? null,
      tdsPpm: latest?.tds ?? null,
      ammoniaMgL: null,
      trend: {
        ph: 'stable',
        temperatureC: 'stable',
        dissolvedOxygenMgL: 'stable',
        turbidityNtu: 'stable',
        tdsPpm: 'stable',
      },
    },
    telemetryHistory: [],
    harvest: {
      estimatedBiomassKg: 100,
      avgWeightG: 120,
      targetSizeRangeG: '120-150g',
      survivalRatePct: 90,
      windowStart: '2026-12-20',
      windowEnd: '2026-12-25',
      readinessStatus: 'Mendekati Panen',
      aiConfidencePct: 90,
    },
    feed: {
      dailyTargetKg: 10,
      realizedTodayKg: 5,
      bsfMaggotSharePct: 30,
      nextFeedTime: '16:30 WIB',
    },
    sensor: {
      health: readings.length > 0 ? 'safe' : 'offline',
      issues: [],
      locationGroup: 'b40',
      sourceType: 'supabase',
      readings,
    },
  };
}

test('isSeededDemoAccount matches only seeded demo IDs/emails', () => {
  assert.equal(isSeededDemoAccount(null), false);
  assert.equal(
    isSeededDemoAccount({
      id: '00000000-0000-4000-8000-000000000001',
      email: 'mitra@fiscycle.com',
    }),
    true
  );
  assert.equal(
    isSeededDemoAccount({
      id: 'user-custom-123',
      email: 'ADMIN@FISCYCLE.COM',
    }),
    true
  );
  assert.equal(
    isSeededDemoAccount({
      id: '11111111-2222-4333-8444-555555555555',
      email: 'petambak.baru@example.com',
    }),
    false
  );
});

test('buildExpoScenarioReadings triggers expected Model A and Model C outcomes across scenarios', () => {
  const nowMs = Date.parse('2026-12-17T12:00:00Z');
  const liveBase: NormalizedReading[] = [
    {
      poolId: 'p1',
      timestamp: new Date(nowMs - 5 * 60_000).toISOString(),
      ph: 7.1,
      temperature: 27.6,
      turbidity: 14.2,
      tds: 245,
    },
    {
      poolId: 'p1',
      timestamp: new Date(nowMs).toISOString(),
      ph: 7.12,
      temperature: 27.7,
      turbidity: 14.5,
      tds: 248,
    },
  ];

  const liveRes = computeLocalWaterV3(
    buildExpoScenarioReadings(liveBase, 'p1', 'live', nowMs),
    null,
    nowMs
  );
  assert.equal(liveRes.anomaly.status, 'normal');

  const spikeRes = computeLocalWaterV3(
    buildExpoScenarioReadings(liveBase, 'p1', 'ph_spike', nowMs),
    null,
    nowMs
  );
  assert.equal(spikeRes.anomaly.status, 'anomaly');
  assert.ok(spikeRes.anomaly.parameters.ph.reasonCodes.includes('sudden_increase'));

  const highRes = computeLocalWaterV3(
    buildExpoScenarioReadings(liveBase, 'p1', 'turbidity_tds_high', nowMs),
    null,
    nowMs
  );
  assert.equal(highRes.risk.overallByHorizon[30].activeViolation, true);
  assert.ok((highRes.risk.overallByHorizon[30].riskScore ?? 0) >= 85);
  assert.equal(highRes.risk.overallByHorizon[30].riskLevel, 'high');

  const stuckRes = computeLocalWaterV3(
    buildExpoScenarioReadings(liveBase, 'p1', 'stuck_sensor', nowMs),
    null,
    nowMs
  );
  assert.equal(stuckRes.anomaly.status, 'warning');
  assert.ok(stuckRes.anomaly.parameters.ph.reasonCodes.includes('potentially_stuck'));
});

test('computeFleetWaterAiSummary aggregates fleet counts and selects highestRiskPond safely', () => {
  const nowMs = Date.parse('2026-12-17T12:00:00Z');
  const normalPond = makePond('p-ok', 'Kolam Sehat', [
    {
      poolId: 'p-ok',
      timestamp: new Date(nowMs).toISOString(),
      ph: 7.2,
      temperature: 27.5,
      turbidity: 15,
      tds: 240,
    },
  ]);
  const riskyReadings = buildExpoScenarioReadings([], 'p-risk', 'turbidity_tds_high', nowMs);
  const riskyPond = makePond('p-risk', 'Kolam Kritis', riskyReadings);
  const emptyPond = makePond('p-empty', 'Kolam Manual', []);

  const summary = computeFleetWaterAiSummary([normalPond, riskyPond, emptyPond], nowMs);
  assert.equal(summary.totalPonds, 3);
  assert.equal(summary.liveSensorPonds, 2);
  assert.equal(summary.normalCount, 1);
  assert.equal(summary.anomalyCount, 1);
  assert.ok(summary.highestRiskPond !== null);
  assert.equal(summary.highestRiskPond.pondId, 'p-risk');
  assert.equal(summary.highestRiskPond.activeViolation, true);
  assert.ok(summary.highestRiskPond.riskScore >= 85);
});
