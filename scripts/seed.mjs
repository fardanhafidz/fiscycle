/**
 * Seeder idempotent terpadu untuk Neon PostgreSQL.
 * Mengisi 4 akun (1 per role), 1 tambak utama, 9 kolam IoT real (Supabase/Firebase),
 * perangkat IoT, tugas harian, batch BSF, dompet poin, setoran limbah, katalog retail,
 * pesanan B2B/B2C, penawaran alokasi, prospek CRM, dan tiket eskalasi.
 *
 * Cara pakai:
 *   node scripts/seed.mjs
 *   node scripts/seed.mjs --wipe
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, scryptSync } from 'node:crypto';
import { neon } from '@neondatabase/serverless';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '..');

function loadEnvLocal() {
  if (process.env.DATABASE_URL) return;
  const envPath = resolve(ROOT_DIR, '.env.local');
  if (!existsSync(envPath)) return;

  const lines = readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

function hashPassword(password) {
  const salt = randomBytes(16);
  return `scrypt:${salt.toString('hex')}:${scryptSync(password, salt, 64).toString('hex')}`;
}

function addDaysIso(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

const SUPABASE_URL = 'https://yxnqqcnqibxncezhrbnl.supabase.co';
const SUPABASE_KEY = 'sb_publishable_QWmfgE6fx333FuSobZLmcw_r-JlIwlm';
const FIREBASE_TRUBUS_URL = 'https://monitoring-aquaculture-default-rtdb.firebaseio.com';
const FIREBASE_PONOROGO_URL = 'https://ponorogo-aquaculture-default-rtdb.asia-southeast1.firebasedatabase.app';

const DEFAULT_PASSWORD = process.env.FISCYCLE_SEED_PASSWORD || 'fiscycle123';
const MITRA_USER_ID = process.env.FISCYCLE_DEMO_USER_ID || '00000000-0000-4000-8000-000000000001';
const B2B_USER_ID = '00000000-0000-4000-8000-000000000002';
const B2C_USER_ID = '00000000-0000-4000-8000-000000000003';
const ADMIN_USER_ID = '00000000-0000-4000-8000-000000000004';
const FARM_ID = 'FARM-0028';

const SEED_ACCOUNTS = [
  {
    id: MITRA_USER_ID,
    role: 'mitra',
    email: 'mitra@fiscycle.com',
    name: 'Budi Santoso',
    phone: '081234567890',
    organizationName: 'Tambak Makmur',
    address: 'Jl. Raya Tambak No. 18, Lamongan, Jawa Timur',
    partnerTokenVerified: true,
    onboardingCompleted: true,
    password: DEFAULT_PASSWORD,
  },
  {
    id: B2B_USER_ID,
    role: 'b2b',
    email: 'b2b@fiscycle.com',
    name: 'Hendro Wijaya',
    phone: '081355550007',
    organizationName: 'ABC Restaurant',
    address: 'Jl. Raya Darmo No. 88, Surabaya',
    partnerTokenVerified: false,
    onboardingCompleted: true,
    password: DEFAULT_PASSWORD,
  },
  {
    id: B2C_USER_ID,
    role: 'b2c',
    email: 'b2c@fiscycle.com',
    name: 'Ibu Sari Wulandari',
    phone: '081277770012',
    organizationName: 'Rumah Tangga Surabaya',
    address: 'Jl. Manyar Kertoarjo No. 21, Surabaya',
    partnerTokenVerified: false,
    onboardingCompleted: true,
    password: DEFAULT_PASSWORD,
  },
  {
    id: ADMIN_USER_ID,
    role: 'admin',
    email: 'admin@fiscycle.com',
    name: 'Andi Pratama',
    phone: '081199990001',
    organizationName: 'Fiscycle Operations',
    address: 'Jl. Basuki Rahmat No. 45, Surabaya',
    partnerTokenVerified: true,
    onboardingCompleted: true,
    password: DEFAULT_PASSWORD,
  },
];

const SEED_POOLS = [
  {
    name: 'Kolam B40 1',
    locationGroup: 'b40',
    sourceType: 'supabase',
    endpointUrl: SUPABASE_URL,
    targetResource: 'automatic_pool',
    sourcePoolId: 'catfish_auto',
    authToken: SUPABASE_KEY,
    species: 'Lele',
    areaM2: 320,
    depthM: 1.4,
    stockedDate: addDaysIso(-62),
    initialPopulation: 5500,
    cycleDay: 62,
    cycleStage: 'Pertumbuhan',
    imageUrl: '/images/pond-1.jpg',
    estimatedBiomassKg: 440,
    avgWeightG: 145,
    targetSizeRangeG: '125-170g/ekor',
    survivalRatePct: 92.4,
    harvestWindowStart: addDaysIso(12),
    harvestWindowEnd: addDaysIso(16),
    readinessStatus: 'Mendekati Panen',
    aiConfidencePct: 92,
    dailyFeedTargetKg: 15.0,
    realizedFeedTodayKg: 10.0,
    bsfMaggotSharePct: 35,
    nextFeedTime: '16:30 WIB',
  },
  {
    name: 'Kolam B40 2',
    locationGroup: 'b40',
    sourceType: 'supabase',
    endpointUrl: SUPABASE_URL,
    targetResource: 'control_pool',
    sourcePoolId: 'catfish_control',
    authToken: SUPABASE_KEY,
    species: 'Lele',
    areaM2: 320,
    depthM: 1.4,
    stockedDate: addDaysIso(-55),
    initialPopulation: 5000,
    cycleDay: 55,
    cycleStage: 'Pertumbuhan',
    imageUrl: '/images/pond-2.jpg',
    estimatedBiomassKg: 380,
    avgWeightG: 120,
    targetSizeRangeG: '125-170g/ekor',
    survivalRatePct: 90.8,
    harvestWindowStart: addDaysIso(18),
    harvestWindowEnd: addDaysIso(22),
    readinessStatus: 'Belum Siap',
    aiConfidencePct: 89,
    dailyFeedTargetKg: 13.5,
    realizedFeedTodayKg: 8.5,
    bsfMaggotSharePct: 25,
    nextFeedTime: '16:30 WIB',
  },
  {
    name: 'Trubus Jaya 1',
    locationGroup: 'trubus',
    sourceType: 'firebase',
    endpointUrl: FIREBASE_TRUBUS_URL,
    targetResource: 'smart_aquaculture/kolam_01',
    sourcePoolId: null,
    authToken: null,
    species: 'Nila',
    areaM2: 450,
    depthM: 1.6,
    stockedDate: addDaysIso(-88),
    initialPopulation: 4800,
    cycleDay: 88,
    cycleStage: 'Siap Panen',
    imageUrl: '/images/pond-4.jpg',
    estimatedBiomassKg: 580,
    avgWeightG: 345,
    targetSizeRangeG: '300-400g/ekor',
    survivalRatePct: 93.2,
    harvestWindowStart: addDaysIso(1),
    harvestWindowEnd: addDaysIso(4),
    readinessStatus: 'Siap Panen',
    aiConfidencePct: 96,
    dailyFeedTargetKg: 18.0,
    realizedFeedTodayKg: 14.0,
    bsfMaggotSharePct: 38,
    nextFeedTime: '17:00 WIB',
  },
  {
    name: 'Trubus Jaya 2',
    locationGroup: 'trubus',
    sourceType: 'firebase',
    endpointUrl: FIREBASE_TRUBUS_URL,
    targetResource: 'smart_aquaculture/kolam_02',
    sourcePoolId: null,
    authToken: null,
    species: 'Nila',
    areaM2: 400,
    depthM: 1.5,
    stockedDate: addDaysIso(-74),
    initialPopulation: 4200,
    cycleDay: 74,
    cycleStage: 'Menjelang Panen',
    imageUrl: '/images/pond-3.jpg',
    estimatedBiomassKg: 490,
    avgWeightG: 295,
    targetSizeRangeG: '250-350g/ekor',
    survivalRatePct: 91.5,
    harvestWindowStart: addDaysIso(6),
    harvestWindowEnd: addDaysIso(10),
    readinessStatus: 'Mendekati Panen',
    aiConfidencePct: 94,
    dailyFeedTargetKg: 16.0,
    realizedFeedTodayKg: 11.5,
    bsfMaggotSharePct: 32,
    nextFeedTime: '16:30 WIB',
  },
  {
    name: 'Trubus Jaya 3',
    locationGroup: 'trubus',
    sourceType: 'firebase',
    endpointUrl: FIREBASE_TRUBUS_URL,
    targetResource: 'smart_aquaculture/kolam_03',
    sourcePoolId: null,
    authToken: null,
    species: 'Bandeng',
    areaM2: 500,
    depthM: 1.6,
    stockedDate: addDaysIso(-92),
    initialPopulation: 3500,
    cycleDay: 92,
    cycleStage: 'Siap Panen',
    imageUrl: '/images/pond-5.jpg',
    estimatedBiomassKg: 620,
    avgWeightG: 460,
    targetSizeRangeG: '400-600g/ekor',
    survivalRatePct: 91.0,
    harvestWindowStart: addDaysIso(2),
    harvestWindowEnd: addDaysIso(5),
    readinessStatus: 'Siap Panen',
    aiConfidencePct: 95,
    dailyFeedTargetKg: 17.0,
    realizedFeedTodayKg: 12.0,
    bsfMaggotSharePct: 28,
    nextFeedTime: '17:00 WIB',
  },
  {
    name: 'Ponorogo 1',
    locationGroup: 'ponorogo',
    sourceType: 'firebase',
    endpointUrl: FIREBASE_PONOROGO_URL,
    targetResource: 'smart_aquaculture/ponorogo_01',
    sourcePoolId: null,
    authToken: null,
    species: 'Nila',
    areaM2: 420,
    depthM: 1.5,
    stockedDate: addDaysIso(-84),
    initialPopulation: 4600,
    cycleDay: 84,
    cycleStage: 'Siap Panen',
    imageUrl: '/images/pond-4.jpg',
    estimatedBiomassKg: 540,
    avgWeightG: 340,
    targetSizeRangeG: '300-400g/ekor',
    survivalRatePct: 92.8,
    harvestWindowStart: addDaysIso(2),
    harvestWindowEnd: addDaysIso(6),
    readinessStatus: 'Siap Panen',
    aiConfidencePct: 95,
    dailyFeedTargetKg: 16.5,
    realizedFeedTodayKg: 13.0,
    bsfMaggotSharePct: 35,
    nextFeedTime: '16:45 WIB',
  },
  {
    name: 'Ponorogo 2',
    locationGroup: 'ponorogo',
    sourceType: 'firebase',
    endpointUrl: FIREBASE_PONOROGO_URL,
    targetResource: 'smart_aquaculture/ponorogo_02',
    sourcePoolId: null,
    authToken: null,
    species: 'Nila',
    areaM2: 380,
    depthM: 1.5,
    stockedDate: addDaysIso(-42),
    initialPopulation: 4000,
    cycleDay: 42,
    cycleStage: 'Pertumbuhan',
    imageUrl: '/images/pond-6.jpg',
    estimatedBiomassKg: 280,
    avgWeightG: 165,
    targetSizeRangeG: '200-300g/ekor',
    survivalRatePct: 94.0,
    harvestWindowStart: addDaysIso(28),
    harvestWindowEnd: addDaysIso(34),
    readinessStatus: 'Belum Siap',
    aiConfidencePct: 88,
    dailyFeedTargetKg: 11.0,
    realizedFeedTodayKg: 7.5,
    bsfMaggotSharePct: 30,
    nextFeedTime: '16:30 WIB',
  },
  {
    name: 'Kolam Ponorogo 3',
    locationGroup: 'ponorogo',
    sourceType: 'supabase',
    endpointUrl: SUPABASE_URL,
    targetResource: 'ponorogo_3',
    sourcePoolId: 'ponorogo_3',
    authToken: SUPABASE_KEY,
    species: 'Lele',
    areaM2: 300,
    depthM: 1.4,
    stockedDate: addDaysIso(-26),
    initialPopulation: 4500,
    cycleDay: 26,
    cycleStage: 'Tebar Benih',
    imageUrl: '/images/pond-1.jpg',
    estimatedBiomassKg: 165,
    avgWeightG: 65,
    targetSizeRangeG: '100-125g/ekor',
    survivalRatePct: 95.1,
    harvestWindowStart: addDaysIso(35),
    harvestWindowEnd: addDaysIso(40),
    readinessStatus: 'Belum Siap',
    aiConfidencePct: 86,
    dailyFeedTargetKg: 8.5,
    realizedFeedTodayKg: 5.5,
    bsfMaggotSharePct: 20,
    nextFeedTime: '16:30 WIB',
  },
  {
    name: 'Kolam Ponorogo 4',
    locationGroup: 'ponorogo',
    sourceType: 'supabase',
    endpointUrl: SUPABASE_URL,
    targetResource: 'ponorogo_4',
    sourcePoolId: 'ponorogo_4',
    authToken: SUPABASE_KEY,
    species: 'Bandeng',
    areaM2: 460,
    depthM: 1.6,
    stockedDate: addDaysIso(-68),
    initialPopulation: 3200,
    cycleDay: 68,
    cycleStage: 'Menjelang Panen',
    imageUrl: '/images/pond-3.jpg',
    estimatedBiomassKg: 430,
    avgWeightG: 360,
    targetSizeRangeG: '300-400g/ekor',
    survivalRatePct: 91.8,
    harvestWindowStart: addDaysIso(8),
    harvestWindowEnd: addDaysIso(12),
    readinessStatus: 'Mendekati Panen',
    aiConfidencePct: 91,
    dailyFeedTargetKg: 14.0,
    realizedFeedTodayKg: 10.0,
    bsfMaggotSharePct: 30,
    nextFeedTime: '17:00 WIB',
  },
];

async function applySchema(sql) {
  const schemaPath = resolve(ROOT_DIR, 'db', 'schema.sql');
  const raw = readFileSync(schemaPath, 'utf8');
  // Execute statement-by-statement while preserving DO $$ ... $$; blocks
  const statements = [];
  let buf = '';
  let inDollarBlock = false;
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.startsWith('--') && !buf.trim()) continue;
    buf += line + '\n';
    const matches = line.match(/\$\$/g);
    if (matches && matches.length % 2 === 1) {
      inDollarBlock = !inDollarBlock;
    }
    if (!inDollarBlock && trimmed.endsWith(';')) {
      const stmt = buf.trim();
      if (stmt) statements.push(stmt);
      buf = '';
    }
  }
  if (buf.trim()) statements.push(buf.trim());

  for (const stmt of statements) {
    await sql.query(stmt);
  }
}

async function wipeTables(sql) {
  await sql`
    TRUNCATE TABLE
      ai_inference_logs,
      escalation_tickets,
      mitra_onboarding_state,
      mitra_otp_codes,
      leads,
      supply_allocation_offers,
      orders,
      retail_products,
      waste_contributions,
      point_transactions,
      wallets,
      bsf_photo_samples,
      bsf_feed_allocations,
      bsf_batches,
      ai_insights,
      iot_devices,
      feed_logs,
      farm_tasks,
      pools,
      farms,
      users
    RESTART IDENTITY CASCADE
  `;
}

async function main() {
  loadEnvLocal();
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL tidak ditemukan. Isi di .env.local atau environment variable.');
    process.exit(1);
  }

  const sql = neon(process.env.DATABASE_URL);
  await applySchema(sql);

  if (process.argv.includes('--wipe')) {
    console.log('Menghapus data lama (--wipe)...');
    await wipeTables(sql);
  }

  // 1. Seed Users
  for (const acc of SEED_ACCOUNTS) {
    const passwordHash = hashPassword(acc.password);
    await sql`
      INSERT INTO users (
        id, email, name, role, password_hash, phone,
        organization_name, address, partner_token_verified, onboarding_completed
      )
      VALUES (
        ${acc.id}, ${acc.email}, ${acc.name}, ${acc.role}, ${passwordHash}, ${acc.phone},
        ${acc.organizationName}, ${acc.address}, ${acc.partnerTokenVerified}, ${acc.onboardingCompleted}
      )
      ON CONFLICT (id) DO UPDATE SET
        email                  = EXCLUDED.email,
        name                   = EXCLUDED.name,
        role                   = EXCLUDED.role,
        password_hash          = EXCLUDED.password_hash,
        phone                  = EXCLUDED.phone,
        organization_name      = EXCLUDED.organization_name,
        address                = EXCLUDED.address,
        partner_token_verified = EXCLUDED.partner_token_verified,
        onboarding_completed   = EXCLUDED.onboarding_completed
    `;
  }

  // 2. Seed Farm
  const totalArea = SEED_POOLS.reduce((s, p) => s + p.areaM2, 0);
  await sql`
    INSERT INTO farms (id, owner_user_id, partner_token, name, city, province, total_area_m2)
    VALUES (${FARM_ID}, ${MITRA_USER_ID}, 'FSC-FARM-0028', 'Tambak Makmur', 'Lamongan', 'Jawa Timur', ${totalArea})
    ON CONFLICT (id) DO UPDATE SET
      owner_user_id = EXCLUDED.owner_user_id,
      partner_token = EXCLUDED.partner_token,
      name          = EXCLUDED.name,
      city          = EXCLUDED.city,
      province      = EXCLUDED.province,
      total_area_m2 = EXCLUDED.total_area_m2
  `;

  // 3. Seed 9 Real IoT Pools + Cultivation Metadata
  const poolIdByName = new Map();
  for (const pool of SEED_POOLS) {
    const [row] = await sql`
      INSERT INTO pools (
        user_id, farm_id, name, location_group, source_type, endpoint_url,
        target_resource, source_pool_id, auth_token,
        ph_min, ph_max, temp_min, temp_max, tds_max, turbidity_max,
        species, area_m2, depth_m, stocked_date, initial_population,
        cycle_day, cycle_stage, image_url, estimated_biomass_kg, avg_weight_g,
        target_size_range_g, survival_rate_pct, harvest_window_start, harvest_window_end,
        readiness_status, ai_confidence_pct, daily_feed_target_kg, realized_feed_today_kg,
        bsf_maggot_share_pct, next_feed_time, is_active
      )
      VALUES (
        ${MITRA_USER_ID}, ${FARM_ID}, ${pool.name}, ${pool.locationGroup}, ${pool.sourceType},
        ${pool.endpointUrl}, ${pool.targetResource}, ${pool.sourcePoolId}, ${pool.authToken},
        6.50, 8.50, 26.0, 32.0, 500, 8.0,
        ${pool.species}, ${pool.areaM2}, ${pool.depthM}, ${pool.stockedDate}, ${pool.initialPopulation},
        ${pool.cycleDay}, ${pool.cycleStage}, ${pool.imageUrl}, ${pool.estimatedBiomassKg}, ${pool.avgWeightG},
        ${pool.targetSizeRangeG}, ${pool.survivalRatePct}, ${pool.harvestWindowStart}, ${pool.harvestWindowEnd},
        ${pool.readinessStatus}, ${pool.aiConfidencePct}, ${pool.dailyFeedTargetKg}, ${pool.realizedFeedTodayKg},
        ${pool.bsfMaggotSharePct}, ${pool.nextFeedTime}, TRUE
      )
      ON CONFLICT (user_id, name) DO UPDATE SET
        farm_id                = EXCLUDED.farm_id,
        location_group         = EXCLUDED.location_group,
        source_type            = EXCLUDED.source_type,
        endpoint_url           = EXCLUDED.endpoint_url,
        target_resource        = EXCLUDED.target_resource,
        source_pool_id         = EXCLUDED.source_pool_id,
        auth_token             = EXCLUDED.auth_token,
        ph_min                 = EXCLUDED.ph_min,
        ph_max                 = EXCLUDED.ph_max,
        temp_min               = EXCLUDED.temp_min,
        temp_max               = EXCLUDED.temp_max,
        tds_max                = EXCLUDED.tds_max,
        turbidity_max          = EXCLUDED.turbidity_max,
        species                = EXCLUDED.species,
        area_m2                = EXCLUDED.area_m2,
        depth_m                = EXCLUDED.depth_m,
        stocked_date           = EXCLUDED.stocked_date,
        initial_population     = EXCLUDED.initial_population,
        cycle_day              = EXCLUDED.cycle_day,
        cycle_stage            = EXCLUDED.cycle_stage,
        image_url              = EXCLUDED.image_url,
        estimated_biomass_kg   = EXCLUDED.estimated_biomass_kg,
        avg_weight_g           = EXCLUDED.avg_weight_g,
        target_size_range_g    = EXCLUDED.target_size_range_g,
        survival_rate_pct      = EXCLUDED.survival_rate_pct,
        harvest_window_start   = EXCLUDED.harvest_window_start,
        harvest_window_end     = EXCLUDED.harvest_window_end,
        readiness_status       = EXCLUDED.readiness_status,
        ai_confidence_pct      = EXCLUDED.ai_confidence_pct,
        daily_feed_target_kg   = EXCLUDED.daily_feed_target_kg,
        realized_feed_today_kg = EXCLUDED.realized_feed_today_kg,
        bsf_maggot_share_pct   = EXCLUDED.bsf_maggot_share_pct,
        next_feed_time         = EXCLUDED.next_feed_time,
        is_active              = TRUE
      RETURNING id
    `;
    poolIdByName.set(pool.name, row.id);
  }

  const trubus1Id = poolIdByName.get('Trubus Jaya 1');
  const trubus2Id = poolIdByName.get('Trubus Jaya 2');
  const b401Id = poolIdByName.get('Kolam B40 1');
  const ponorogo1Id = poolIdByName.get('Ponorogo 1');

  // 4. Seed IoT Devices (1 node multi-parameter + gateway per pool)
  let devIdx = 1;
  for (const [name, poolId] of poolIdByName.entries()) {
    const devId = `DEV-NODE-${String(devIdx).padStart(2, '0')}`;
    await sql`
      INSERT INTO iot_devices (id, farm_id, pond_id, pond_name, name, device_type, status, battery_pct)
      VALUES (${devId}, ${FARM_ID}, ${poolId}, ${name}, ${`Node Sensor Air ${name}`}, 'Sensor pH', 'Online', ${84 + (devIdx % 15)})
      ON CONFLICT (id) DO UPDATE SET
        pond_id   = EXCLUDED.pond_id,
        pond_name = EXCLUDED.pond_name,
        name      = EXCLUDED.name
    `;
    devIdx += 1;
  }
  await sql`
    INSERT INTO iot_devices (id, farm_id, pond_id, pond_name, name, device_type, status, battery_pct)
    VALUES ('DEV-GW-01', ${FARM_ID}, ${b401Id}, 'Semua Kolam', 'Gateway LoRa Tambak Makmur', 'Gateway LoRa', 'Online', 98)
    ON CONFLICT (id) DO UPDATE SET pond_id = EXCLUDED.pond_id, status = 'Online'
  `;

  // 5. Seed Farm Tasks
  const tasks = [
    { id: 'TSK-01', pondId: b401Id, title: 'Cek sensor kekeruhan & pH Kolam B40 1', scheduledTime: '08:00 WIB', category: 'Kualitas Air', completed: false },
    { id: 'TSK-02', pondId: trubus1Id, title: 'Persiapan panen parsial Trubus Jaya 1 (580 kg Nila)', scheduledTime: '10:30 WIB', category: 'Panen', completed: false },
    { id: 'TSK-03', pondId: trubus2Id, title: 'Tebar pakan sore campuran pelet + maggot BSF', scheduledTime: '16:30 WIB', category: 'Pakan', completed: false },
    { id: 'TSK-04', pondId: ponorogo1Id, title: 'Panen & sortir maggot Batch BSF-04', scheduledTime: '14:00 WIB', category: 'BSF', completed: true },
  ];
  for (const t of tasks) {
    await sql`
      INSERT INTO farm_tasks (id, farm_id, pond_id, title, scheduled_time, category, completed)
      VALUES (${t.id}, ${FARM_ID}, ${t.pondId}, ${t.title}, ${t.scheduledTime}, ${t.category}, ${t.completed})
      ON CONFLICT (id) DO NOTHING
    `;
  }

  // 6. Seed BSF Batches
  const batches = [
    { id: 'BSF-01', name: 'Batch BSF-01', day: 13, status: 'Siap Panen', inputKg: 150, estYield: 38, harvested: 28, alloc: 10, temp: 30.8, hum: 62, harvestDate: addDaysIso(1), sources: ['IN-0043'] },
    { id: 'BSF-02', name: 'Batch BSF-02', day: 10, status: 'Perhatian', inputKg: 120, estYield: 30, harvested: 0, alloc: 0, temp: 31.4, hum: 50, harvestDate: addDaysIso(4), sources: [] },
    { id: 'BSF-03', name: 'Batch BSF-03', day: 4, status: 'Normal', inputKg: 90, estYield: 24, harvested: 0, alloc: 0, temp: 30.1, hum: 66, harvestDate: addDaysIso(10), sources: ['IN-0040'] },
    { id: 'BSF-04', name: 'Batch BSF-04', day: 8, status: 'Normal', inputKg: 100, estYield: 35, harvested: 85, alloc: 60, temp: 32.0, hum: 64, harvestDate: addDaysIso(5), sources: ['IN-0042'] },
  ];
  for (const b of batches) {
    await sql`
      INSERT INTO bsf_batches (
        id, farm_id, name, day_of_cycle, status, organic_input_total_kg,
        estimated_maggot_yield_kg, harvested_maggot_kg, allocated_to_feed_kg,
        media_temp_c, media_humidity_pct, estimated_harvest_date, source_contribution_ids
      )
      VALUES (
        ${b.id}, ${FARM_ID}, ${b.name}, ${b.day}, ${b.status}, ${b.inputKg},
        ${b.estYield}, ${b.harvested}, ${b.alloc}, ${b.temp}, ${b.hum},
        ${b.harvestDate}, ${JSON.stringify(b.sources)}::jsonb
      )
      ON CONFLICT (id) DO NOTHING
    `;
  }

  await sql`
    INSERT INTO bsf_feed_allocations (id, batch_id, pond_id, pond_name, maggot_kg)
    VALUES ('BFA-0001', 'BSF-04', ${b401Id}, 'Kolam B40 1', 60)
    ON CONFLICT (id) DO NOTHING
  `;

  // 7. Seed Wallets & Point Transactions (tied to real B2B & B2C UUIDs!)
  await sql`
    INSERT INTO wallets (id, user_id, owner_name, balance_points, lifetime_earned_points, lifetime_redeemed_points, total_waste_contributed_kg, qr_code_payload)
    VALUES
      ('WAL-0007', ${B2B_USER_ID}, 'ABC Restaurant', 2580, 2580, 0, 258, 'FISCYCLE:WAL-0007'),
      ('WAL-0012', ${B2C_USER_ID}, 'Ibu Sari Wulandari', 450, 450, 0, 45, 'FISCYCLE:WAL-0012')
    ON CONFLICT (id) DO NOTHING
  `;

  const ptxs = [
    { id: 'PTX-0101', walletId: 'WAL-0007', type: 'EARN_WASTE', delta: 1260, rp: 126000, ref: 'IN-0038', desc: 'Setoran Sampah Organik 126 kg (IN-0038)' },
    { id: 'PTX-0102', walletId: 'WAL-0007', type: 'EARN_WASTE', delta: 900, rp: 90000, ref: 'IN-0040', desc: 'Setoran Sampah Organik 90 kg (IN-0040)' },
    { id: 'PTX-0103', walletId: 'WAL-0007', type: 'EARN_WASTE', delta: 420, rp: 42000, ref: 'IN-0036', desc: 'Setoran Sampah Organik 42 kg (IN-0036)' },
    { id: 'PTX-0104', walletId: 'WAL-0012', type: 'EARN_WASTE', delta: 450, rp: 45000, ref: 'IN-0041', desc: 'Jemput Sampah Dapur 45 kg (IN-0041)' },
  ];
  for (const p of ptxs) {
    await sql`
      INSERT INTO point_transactions (id, wallet_id, tx_type, points_delta, rupiah_equivalent, reference_id, description)
      VALUES (${p.id}, ${p.walletId}, ${p.type}, ${p.delta}, ${p.rp}, ${p.ref}, ${p.desc})
      ON CONFLICT (id) DO NOTHING
    `;
  }

  // 8. Seed Waste Contributions
  const contribs = [
    { id: 'IN-0044', userId: B2B_USER_ID, name: 'ABC Restaurant', role: 'b2b', cat: 'campuran_organik', label: 'Campuran Organik', est: 38, act: null, grade: null, date: addDaysIso(1), slot: '10:00 - 12:00 WIB', addr: 'Jl. Raya Darmo No. 88, Surabaya', status: 'Menunggu Verifikasi', pts: 0, batch: null },
    { id: 'IN-0043', userId: B2C_USER_ID, name: 'Ibu Sari Wulandari', role: 'b2c', cat: 'sayur_buah', label: 'Sisa Sayur & Buah', est: 45, act: 45, grade: 'A', date: addDaysIso(-5), slot: '08:00 - 10:00 WIB', addr: 'Jl. Manyar Kertoarjo No. 21, Surabaya', status: 'Diterima', pts: 450, batch: 'BSF-01' },
    { id: 'IN-0040', userId: B2B_USER_ID, name: 'ABC Restaurant', role: 'b2b', cat: 'sisa_dapur', label: 'Sisa Dapur & Restoran', est: 90, act: 90, grade: 'A', date: addDaysIso(-7), slot: '08:00 - 10:00 WIB', addr: 'Jl. Raya Darmo No. 88, Surabaya', status: 'Diterima', pts: 900, batch: 'BSF-03' },
  ];
  for (const c of contribs) {
    await sql`
      INSERT INTO waste_contributions (
        id, contributor_user_id, contributor_name, contributor_role, category, category_label,
        estimated_kg, actual_kg, quality_grade, pickup_date, pickup_slot, pickup_address,
        status, points_awarded, bsf_batch_id
      )
      VALUES (
        ${c.id}, ${c.userId}, ${c.name}, ${c.role}, ${c.cat}, ${c.label},
        ${c.est}, ${c.act}, ${c.grade}, ${c.date}, ${c.slot}, ${c.addr},
        ${c.status}, ${c.pts}, ${c.batch}
      )
      ON CONFLICT (id) DO NOTHING
    `;
  }

  // 9. Seed Retail Catalog
  const products = [
    { id: 'PRD-01', pondId: trubus1Id, name: 'Ikan Nila Segar Sirkular (Isi 3-4 Ekor)', species: 'Nila', farmName: 'Tambak Makmur · Lamongan', dist: 14.2, price: 34000, grade: '300-400g/ekor', stock: 120, label: 'Panen Pagi Ini · Bebas Bau Tanah', img: '/images/pond-4.jpg' },
    { id: 'PRD-02', pondId: poolIdByName.get('Trubus Jaya 3'), name: 'Ikan Bandeng Segar (Isi 2-3 Ekor)', species: 'Bandeng', farmName: 'Tambak Makmur · Lamongan', dist: 14.2, price: 38000, grade: '400-600g/ekor', stock: 80, label: 'Panen Kemarin Sore · Pakan Sirkular', img: '/images/pond-5.jpg' },
    { id: 'PRD-03', pondId: b401Id, name: 'Ikan Lele Segar Organik (Isi 6-8 Ekor)', species: 'Lele', farmName: 'Tambak Makmur · Lamongan', dist: 14.2, price: 24000, grade: '125-170g/ekor', stock: 150, label: 'Panen Pagi Ini · Nutrisi Maggot BSF', img: '/images/pond-1.jpg' },
    { id: 'PRD-04', pondId: ponorogo1Id, name: 'Ikan Nila Merah Fillet-Ready', species: 'Nila', farmName: 'Tambak Makmur · Ponorogo', dist: 24.5, price: 36000, grade: '300-400g/ekor', stock: 95, label: 'Panen Pagi Ini · Terpantau Sensor IoT', img: '/images/pond-3.jpg' },
  ];
  for (const pr of products) {
    await sql`
      INSERT INTO retail_products (id, farm_id, pond_id, name, species, farm_name, distance_km, price_per_kg_idr, size_grade_label, stock_available_kg, harvested_label, image_url)
      VALUES (${pr.id}, ${FARM_ID}, ${pr.pondId}, ${pr.name}, ${pr.species}, ${pr.farmName}, ${pr.dist}, ${pr.price}, ${pr.grade}, ${pr.stock}, ${pr.label}, ${pr.img})
      ON CONFLICT (id) DO NOTHING
    `;
  }

  // 10. Seed Orders & Supply Allocation Offers
  const orders = [
    { id: 'ORD-0244', buyerId: B2B_USER_ID, name: 'ABC Restaurant', ch: 'b2b', species: 'Nila', grade: '300-400g/ekor', qty: 400, price: 32000, freq: 'Sekali', fulf: 'Antar Kurir Fiscycle', delDate: addDaysIso(4), addr: 'Jl. Raya Darmo No. 88, Surabaya', sub: 12800000, ship: 250000, pts: 0, disc: 0, total: 13050000, status: 'Menunggu Alokasi' },
    { id: 'ORD-0242', buyerId: B2B_USER_ID, name: 'ABC Restaurant', ch: 'b2b', species: 'Nila', grade: '300-400g/ekor', qty: 300, price: 32000, freq: 'Mingguan', fulf: 'Antar Kurir Fiscycle', delDate: addDaysIso(3), addr: 'Jl. Raya Darmo No. 88, Surabaya', sub: 9600000, ship: 250000, pts: 0, disc: 0, total: 9850000, status: 'Menunggu Panen' },
    { id: 'ORD-0241', buyerId: B2B_USER_ID, name: 'ABC Restaurant', ch: 'b2b', species: 'Bandeng', grade: '400-600g/ekor', qty: 250, price: 35000, freq: 'Dua Mingguan', fulf: 'Antar Kurir Fiscycle', delDate: addDaysIso(2), addr: 'Jl. Raya Darmo No. 88, Surabaya', sub: 8750000, ship: 250000, pts: 0, disc: 0, total: 9000000, status: 'Dialokasikan' },
    { id: 'ORD-0239', buyerId: B2C_USER_ID, name: 'Ibu Sari Wulandari', ch: 'b2c', species: 'Nila', grade: '300-400g/ekor', qty: 3, price: 34000, freq: 'Sekali', fulf: 'Antar + Jemput Sampah', delDate: addDaysIso(-2), addr: 'Jl. Manyar Kertoarjo No. 21, Surabaya', sub: 102000, ship: 10000, pts: 0, disc: 0, total: 112000, status: 'Selesai' },
  ];
  for (const o of orders) {
    await sql`
      INSERT INTO orders (
        id, buyer_user_id, buyer_name, buyer_channel, species, size_grade_label,
        quantity_kg, price_per_kg_idr, frequency, fulfilment_type, delivery_date,
        delivery_address, subtotal_idr, shipping_idr, points_redeemed, discount_idr, total_idr, status
      )
      VALUES (
        ${o.id}, ${o.buyerId}, ${o.name}, ${o.ch}, ${o.species}, ${o.grade},
        ${o.qty}, ${o.price}, ${o.freq}, ${o.fulf}, ${o.delDate},
        ${o.addr}, ${o.sub}, ${o.ship}, ${o.pts}, ${o.disc}, ${o.total}, ${o.status}
      )
      ON CONFLICT (id) DO NOTHING
    `;
  }

  await sql`
    INSERT INTO supply_allocation_offers (
      id, order_id, buyer_name, buyer_city, species, size_grade_label, allocated_kg,
      price_per_kg_idr, estimated_payout_idr, farm_id, pond_id, pond_name,
      target_harvest_date, ai_match_score_pct, status
    )
    VALUES
      ('ALC-0031', 'ORD-0241', 'ABC Restaurant', 'Surabaya', 'Bandeng', '400-600g/ekor', 250, 35000, 8750000, ${FARM_ID}, ${poolIdByName.get('Trubus Jaya 3')}, 'Trubus Jaya 3', ${addDaysIso(2)}, 96, 'Ditawarkan'),
      ('ALC-0030', 'ORD-0242', 'ABC Restaurant', 'Surabaya', 'Nila', '300-400g/ekor', 300, 32000, 9600000, ${FARM_ID}, ${trubus1Id}, 'Trubus Jaya 1', ${addDaysIso(3)}, 94, 'Diterima')
    ON CONFLICT (id) DO NOTHING
  `;

  // 11. Seed Admin CRM Leads
  const leads = [
    { id: 'LEAD-0117', owner: 'Haji Mahmud', farm: 'Tambak Sumber Rejeki', city: 'Lamongan', prov: 'Jawa Timur', phone: '0812-3456-7890', email: 'mahmud@sumberrejeki.id', area: 1800, ponds: 4, sp: 'Nila', stage: 'lead_baru', pic: 'Andi Pratama', follow: `${addDaysIso(1)} 10:00 WIB`, token: null, notes: ['Mengisi formulir pengajuan mitra'] },
    { id: 'LEAD-0118', owner: 'Agus Widodo', farm: 'Mina Makmur', city: 'Gresik', prov: 'Jawa Timur', phone: '0813-2211-4580', email: 'agus@minamakmur.id', area: 2500, ponds: 5, sp: 'Bandeng', stage: 'qualified', pic: 'Sinta Maharani', follow: `${addDaysIso(2)} 09:00 WIB`, token: null, notes: ['Lolos kualifikasi lahan & akses air'] },
    { id: 'LEAD-0123', owner: 'Wawan Kurniawan', farm: 'Tambak Sentosa', city: 'Malang', prov: 'Jawa Timur', phone: '0819-5566-7788', email: 'wawan@sentosa.id', area: 2000, ponds: 4, sp: 'Nila', stage: 'kontrak', pic: 'Andi Pratama', follow: `${addDaysIso(3)} 10:00 WIB`, token: 'FSC-FARM-0029', notes: ['Draf kontrak disetujui', 'Token mitra FSC-FARM-0029 diterbitkan'] },
    { id: 'LEAD-0124', owner: 'Slamet Raharjo', farm: 'Mina Bahari', city: 'Pasuruan', prov: 'Jawa Timur', phone: '0822-9900-1122', email: 'slamet@minabahari.id', area: 2800, ponds: 6, sp: 'Nila', stage: 'onboarding', pic: 'Andi Pratama', follow: `${addDaysIso(4)} 09:00 WIB`, token: 'FSC-FARM-0027', notes: ['Menunggu jadwal instalasi IoT'] },
  ];
  for (const l of leads) {
    await sql`
      INSERT INTO leads (
        id, owner_name, farm_name, city, province, phone, email,
        area_m2, pond_count, primary_species, stage, pic_name,
        next_follow_up_date, issued_partner_token, notes
      )
      VALUES (
        ${l.id}, ${l.owner}, ${l.farm}, ${l.city}, ${l.prov}, ${l.phone}, ${l.email},
        ${l.area}, ${l.ponds}, ${l.sp}, ${l.stage}, ${l.pic},
        ${l.follow}, ${l.token}, ${JSON.stringify(l.notes)}::jsonb
      )
      ON CONFLICT (id) DO NOTHING
    `;
  }

  // 12. Seed Escalation Tickets
  const tickets = [
    {
      id: 'ESC-409',
      orderId: 'ORD-0242',
      title: 'Selisih Bobot Timbangan ABC Restaurant',
      cat: 'Selisih Bobot',
      prio: 'Tinggi',
      status: 'Terbuka',
      parties: 'ABC Restaurant (B2B) · Tambak Makmur (Mitra)',
      loc: 'Trubus Jaya 1 • Lamongan',
      desc: 'Timbangan penerimaan dapur mencatat selisih susut air es sebesar 4,2 kg dari surat jalan 300 kg. Menunggu konfirmasi penyesuaian invoice atau kredit poin.',
      sla: 'SLA 45 menit tersisa',
    },
    {
      id: 'ESC-410',
      orderId: 'ORD-0241',
      title: 'Sortir Grade Bandeng Kolam Ponorogo',
      cat: 'Kualitas / Ukuran',
      prio: 'Sedang',
      status: 'Dalam Investigasi',
      parties: 'ABC Restaurant (B2B) · Tambak Makmur (Mitra)',
      loc: 'Trubus Jaya 3 • Lamongan',
      desc: 'Pembeli meminta verifikasi foto ukuran rata-rata ikan sebelum armada dingin berangkat.',
      sla: 'SLA 2 jam tersisa',
    },
  ];
  for (const tk of tickets) {
    await sql`
      INSERT INTO escalation_tickets (
        id, order_id, title, category, priority, status, parties, farm_location, description, sla_deadline
      )
      VALUES (${tk.id}, ${tk.orderId}, ${tk.title}, ${tk.cat}, ${tk.prio}, ${tk.status}, ${tk.parties}, ${tk.loc}, ${tk.desc}, ${tk.sla})
      ON CONFLICT (id) DO NOTHING
    `;
  }

  console.log('\n=== Seeder Terpadu Fiscycle Selesai ===');
  console.table(SEED_ACCOUNTS.map((a) => ({ role: a.role, email: a.email, password: a.password, org: a.organizationName })));
  console.log(`Total kolam IoT real tersinkron: ${SEED_POOLS.length}`);
}

main().catch((err) => {
  console.error('Gagal menjalankan seeder:', err);
  process.exit(1);
});
