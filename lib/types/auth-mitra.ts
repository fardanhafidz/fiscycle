import type { NormalizedReading, PoolHealth } from './pools';

// ============================================================================
// 1. AUTH & USER MODELS (1 User = 1 Immutable Role)
// ============================================================================
export type Role = 'mitra' | 'b2b' | 'b2c' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  address?: string;
  role: Role;
  organizationName: string;
  avatarInitials: string;
  walletId?: string;
  farmId?: string;
  partnerTokenVerified?: boolean;
  onboardingCompleted?: boolean;
  serverAccount?: boolean;
  isSeededAccount?: boolean;
}

export interface RegisterDraft {
  name: string;
  organizationName: string;
  email: string;
  phone: string;
  password: string;
  acceptedTerms: boolean;
}

// ============================================================================
// 2. MITRA TAMBAK, POND & IOT TELEMETRY MODELS
// ============================================================================
export type FishSpecies = 'Nila' | 'Bandeng' | 'Lele' | 'Udang Vaname';
export type PondStatus = 'Baik' | 'Perhatian' | 'Kritis';
export type CycleStage =
  | 'Persiapan'
  | 'Tebar Benih'
  | 'Pertumbuhan'
  | 'Menjelang Panen'
  | 'Siap Panen';

export type TrendDirection = 'up' | 'down' | 'stable';

export type TelemetryMetricKey =
  | 'ph'
  | 'temperatureC'
  | 'dissolvedOxygenMgL'
  | 'turbidityNtu'
  | 'tdsPpm';

export interface TelemetryTrend {
  ph: TrendDirection;
  temperatureC: TrendDirection;
  dissolvedOxygenMgL: TrendDirection;
  turbidityNtu: TrendDirection;
  tdsPpm?: TrendDirection;
}

export interface WaterTelemetry {
  recordedAt: string;
  ph: number | null;
  temperatureC: number | null;
  dissolvedOxygenMgL: number | null; // null = sensor DO belum tersedia
  turbidityNtu: number | null;
  tdsPpm?: number | null;
  ammoniaMgL: number | null;         // null = sensor Amonia belum tersedia
  trend: TelemetryTrend;
}

export interface TelemetryHistoryPoint {
  dayLabel: string;
  ph: number;
  temperatureC: number;
  dissolvedOxygenMgL: number;
  turbidityNtu: number;
  tdsPpm?: number;
}

export interface SensorPondInfo {
  health: PoolHealth;
  issues: string[];
  locationGroup: string | null;
  sourceType: 'supabase' | 'firebase' | 'manual';
  error?: string;
  readings: NormalizedReading[]; // terbaru lebih dulu
}

export interface HarvestEstimate {
  estimatedBiomassKg: number;
  avgWeightG: number;
  targetSizeRangeG: string;
  survivalRatePct: number;
  windowStart: string;
  windowEnd: string;
  readinessStatus: 'Belum Siap' | 'Mendekati Panen' | 'Siap Panen';
  aiConfidencePct: number;
}

export interface FeedProgress {
  dailyTargetKg: number;
  realizedTodayKg: number;
  bsfMaggotSharePct: number;
  nextFeedTime: string;
}

export type AiInsightSeverity = 'Kritis' | 'Perhatian' | 'Informasi';

export interface AiInsight {
  id: string;
  pondId: string;
  severity: AiInsightSeverity;
  parameterLabel: string;
  currentValueText: string;
  safeThresholdText: string;
  title: string;
  summary: string;
  recommendedActions: string[];
  resolved: boolean;
}

export interface Pond {
  id: string;
  farmId: string;
  name: string;
  species: FishSpecies;
  status: PondStatus;
  areaM2: number;
  depthM: number;
  stockedDate: string;
  initialPopulation: number;
  cycleDay: number;
  cycleStage: CycleStage;
  imageUrl: string;
  telemetry: WaterTelemetry;
  telemetryHistory: TelemetryHistoryPoint[];
  harvest: HarvestEstimate;
  feed: FeedProgress;
  activeInsight?: AiInsight;
  sensor?: SensorPondInfo;
}

export interface Farm {
  id: string;
  partnerToken: string;
  name: string;
  ownerUserId: string;
  city: string;
  province: string;
  totalAreaM2: number;
  sensorLastSyncedText: string;
}

export interface FarmTask {
  id: string;
  pondId: string;
  title: string;
  scheduledTime: string;
  category: 'Pakan' | 'Kualitas Air' | 'BSF' | 'Panen';
  completed: boolean;
}

export interface IoTDevice {
  id: string;
  pondId: string;
  pondName: string;
  name: string;
  type: 'Sensor DO' | 'Sensor pH' | 'Sensor Suhu' | 'Gateway LoRa';
  status: 'Online' | 'Perlu Kalibrasi' | 'Offline';
  batteryPct: number;
  lastPingText: string;
}
