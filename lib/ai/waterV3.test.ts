import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import type { NormalizedReading } from '../types/pools';

const require = createRequire(import.meta.url);
const {
  buildWaterAiRecommendations,
  buildWaterV3Payload,
  computeLocalWaterV3,
  parseUpstreamWaterV3Response,
  resolveWaterThresholds,
} = require('./waterV3.ts') as typeof import('./waterV3');

function makeSeries(
  count: number,
  stepMinutes: number,
  endMs: number,
  fn: (idx: number) => Partial<NormalizedReading>
): NormalizedReading[] {
  const rows: NormalizedReading[] = [];
  for (let i = 0; i < count; i++) {
    const tsMs = endMs - (count - 1 - i) * stepMinutes * 60_000;
    const partial = fn(i);
    rows.push({
      poolId: 'pond-1',
      timestamp: new Date(tsMs).toISOString(),
      ph: partial.ph ?? 7.2,
      temperature: partial.temperature ?? 28.0,
      turbidity: partial.turbidity ?? 15.0,
      tds: partial.tds ?? 250,
    });
  }
  return rows;
}

test('empty readings return insufficient_data and null risk without throwing', () => {
  const nowMs = Date.parse('2026-12-17T10:00:00Z');
  const res = computeLocalWaterV3([], null, nowMs);

  assert.equal(res.anomaly.dataQuality, 'INSUFFICIENT');
  assert.equal(res.anomaly.status, 'insufficient_data');
  assert.equal(res.anomaly.parameters.ph.value, null);
  assert.equal(res.anomaly.parameters.tds.value, null);
  assert.equal(res.risk.overallByHorizon[30].riskScore, null);
  assert.equal(res.risk.overallByHorizon[60].riskScore, null);
  assert.equal(res.risk.overallByHorizon[120].riskScore, null);
  assert.equal(res.risk.overallByHorizon[30].riskProbability, null);

  const recs = buildWaterAiRecommendations(res, 'Kolam Demo');
  assert.equal(recs.length, 1);
  assert.equal(recs[0].severity, 'Perhatian');
});

test('healthy 60-minute stream yields normal anomaly, low risk, and cumulative scores', () => {
  const nowMs = Date.parse('2026-12-17T10:00:00Z');
  const rows = makeSeries(13, 5, nowMs, (i) => ({
    ph: 7.2 + (i % 2) * 0.02,
    temperature: 27.5 + (i % 2) * 0.1,
    turbidity: 14 + (i % 3) * 0.5,
    tds: 240 + (i % 2) * 2,
  }));

  const res = computeLocalWaterV3(rows, null, nowMs);
  assert.equal(res.anomaly.dataQuality, 'VALID');
  assert.equal(res.anomaly.status, 'normal');
  assert.equal(res.risk.overallByHorizon[30].riskLevel, 'low');
  assert.equal(res.risk.overallByHorizon[30].riskProbability, null);

  for (const param of ['ph', 'temperature', 'turbidity', 'tds'] as const) {
    const s30 = res.risk.byParameter[param][30].riskScore!;
    const s60 = res.risk.byParameter[param][60].riskScore!;
    const s120 = res.risk.byParameter[param][120].riskScore!;
    assert.ok(s30 <= s60 && s60 <= s120, `non-cumulative score on ${param}`);
  }
});

test('sudden sensor spike triggers anomaly with sudden_increase', () => {
  const nowMs = Date.parse('2026-12-17T10:00:00Z');
  const rows = makeSeries(10, 5, nowMs, (i) => ({
    ph: i === 9 ? 8.35 : 7.2,
    temperature: 27.5,
    turbidity: 15,
    tds: 240,
  }));

  const res = computeLocalWaterV3(rows, null, nowMs);
  assert.equal(res.anomaly.status, 'anomaly');
  assert.equal(res.anomaly.parameters.ph.status, 'anomaly');
  assert.ok(res.anomaly.parameters.ph.reasonCodes.includes('sudden_increase'));
});

test('flatline stuck sensor over >= 60 minutes triggers warning potentially_stuck', () => {
  const nowMs = Date.parse('2026-12-17T10:00:00Z');
  const rows = makeSeries(14, 5, nowMs, () => ({
    ph: 7.2,
    temperature: 27.5,
    turbidity: 15.0,
    tds: 240,
  }));

  const res = computeLocalWaterV3(rows, null, nowMs);
  assert.equal(res.anomaly.status, 'warning');
  assert.ok(res.anomaly.parameters.ph.reasonCodes.includes('potentially_stuck'));
  assert.ok(res.anomaly.parameters.tds.reasonCodes.includes('potentially_stuck'));
});

test('3+ consecutive threshold excursions set activeViolation=true and riskScore >= 85', () => {
  const nowMs = Date.parse('2026-12-17T10:00:00Z');
  const rows = makeSeries(8, 5, nowMs, (i) => ({
    ph: 7.2,
    temperature: 27.5,
    turbidity: i >= 5 ? 96.5 : 20,
    tds: i >= 5 ? 617 : 250,
  }));

  const res = computeLocalWaterV3(rows, null, nowMs);
  const turbRisk = res.risk.byParameter.turbidity[30];
  const tdsRisk = res.risk.byParameter.tds[30];
  const overall = res.risk.overallByHorizon[30];

  assert.equal(turbRisk.activeViolation, true);
  assert.ok((turbRisk.riskScore ?? 0) >= 85);
  assert.equal(tdsRisk.activeViolation, true);
  assert.ok((tdsRisk.riskScore ?? 0) >= 85);
  assert.equal(overall.activeViolation, true);
  assert.equal(overall.riskLevel, 'high');
  assert.equal(overall.riskProbability, null);
});

test('partial/invalid sensors never turn null into zero and keep valid coverage', () => {
  const nowMs = Date.parse('2026-12-17T10:00:00Z');
  const rows = makeSeries(5, 5, nowMs, (i) => ({
    ph: i === 4 ? 15 : 7.1,
    temperature: 27.8,
    turbidity: 14,
    tds: i === 4 ? null : 250,
  }));
  rows[4].tds = null;

  const res = computeLocalWaterV3(rows, null, nowMs);
  assert.equal(res.anomaly.parameters.ph.status, 'invalid_data');
  assert.equal(res.anomaly.parameters.tds.status, 'insufficient_data');
  assert.equal(res.anomaly.parameters.tds.value, null);
  assert.equal(res.risk.byParameter.ph[30].riskScore, null);
  assert.equal(res.risk.byParameter.tds[30].riskScore, null);
  assert.deepEqual(res.risk.overallByHorizon[30].coverage, ['temperature', 'turbidity']);
});

test('stale readings (>10m old) mark dataQuality=STALE while still evaluating latest segment', () => {
  const nowMs = Date.parse('2026-12-17T12:00:00Z');
  const lastReadingMs = Date.parse('2026-12-17T10:00:00Z');
  const rows = makeSeries(6, 5, lastReadingMs, () => ({
    ph: 7.1,
    temperature: 27.5,
    turbidity: 18,
    tds: 260,
  }));

  const res = computeLocalWaterV3(rows, null, nowMs);
  assert.equal(res.anomaly.dataQuality, 'STALE');
  assert.equal(res.anomaly.isStale, true);
  assert.ok(res.risk.overallByHorizon[30].riskScore !== null);
  assert.ok(res.warnings.includes('STALE_TELEMETRY_EVALUATED_ON_LATEST'));
});

test('buildWaterV3Payload sets as_of only for historical_replay and deduplicates timestamps', () => {
  const nowMs = Date.parse('2026-12-17T10:00:00Z');
  const dupTs = '2026-12-17T09:55:00.000Z';
  const rows: NormalizedReading[] = [
    { poolId: 'p1', timestamp: dupTs, ph: 7.0, temperature: 27, turbidity: 10, tds: 200 },
    { poolId: 'p1', timestamp: dupTs, ph: 7.2, temperature: 27.5, turbidity: 11, tds: 210 },
  ];

  const shadow = buildWaterV3Payload(rows, 'catfish_control', 'shadow', nowMs);
  assert.equal('as_of' in shadow, false);
  assert.equal(shadow.readings.length, 1);
  assert.equal(shadow.readings[0].ph, 7.2);

  const replay = buildWaterV3Payload(rows, 'catfish_control', 'historical_replay', nowMs);
  assert.equal('as_of' in replay, true);
});

test('parseUpstreamWaterV3Response parses actual water-ai-v3 grouped fixture', () => {
  const fixturePath = path.resolve(
    process.cwd(),
    '../fiscycle-model-ai/water-ai-v3/reports/final-release/predict_all_actual.json'
  );
  const raw = JSON.parse(fs.readFileSync(fixturePath, 'utf-8')) as unknown;
  const thresholds = resolveWaterThresholds();
  const parsed = parseUpstreamWaterV3Response(raw, thresholds, {
    poolId: 'catfish_control',
    timestamp: '2026-12-06T14:31:30.873864+00:00',
    ph: 6.66,
    temperature: 29.8,
    turbidity: 9.58,
    tds: 335,
  });

  assert.ok(parsed !== null);
  assert.equal(parsed.engine, 'LIVE_WATER_V3');
  assert.equal(parsed.anomaly.status, 'normal');
  assert.equal(parsed.risk.byParameter.ph[30].riskScore, 67.1506);
  assert.equal(parsed.risk.overallByHorizon[30].riskScore, 85.5);
  assert.equal(parsed.risk.overallByHorizon[30].riskProbability, null);
});
