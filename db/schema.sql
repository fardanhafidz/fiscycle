-- ============================================================================
-- Fiscycle Unified Production Schema (Neon PostgreSQL)
-- Idempotent: aman dijalankan berulang kali tanpa menghapus tabel atau data existing.
-- ============================================================================

-- 1. USERS
CREATE TABLE IF NOT EXISTS users (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email                  TEXT NOT NULL UNIQUE,
  name                   TEXT,
  role                   VARCHAR(20) NOT NULL DEFAULT 'mitra' CHECK (role IN ('mitra', 'b2b', 'b2c', 'admin')),
  password_hash          TEXT,
  phone                  TEXT,
  organization_name      TEXT,
  address                TEXT,
  partner_token_verified BOOLEAN NOT NULL DEFAULT FALSE,
  onboarding_completed   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at             TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'mitra';
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS organization_name TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS partner_token_verified BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_role_check') THEN
    ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('mitra', 'b2b', 'b2c', 'admin'));
  END IF;
END $$;

-- 2. FARMS
CREATE TABLE IF NOT EXISTS farms (
  id             TEXT PRIMARY KEY,
  owner_user_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  partner_token  VARCHAR(40) UNIQUE,
  name           TEXT NOT NULL,
  city           TEXT NOT NULL DEFAULT '',
  province       TEXT NOT NULL DEFAULT '',
  total_area_m2  INT NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- 3. POOLS (Real IoT Registry + Cultivation Metadata)
CREATE TABLE IF NOT EXISTS pools (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  farm_id                TEXT REFERENCES farms(id) ON DELETE SET NULL,
  name                   VARCHAR(100) NOT NULL,
  location_group         VARCHAR(50),
  source_type            VARCHAR(20) NOT NULL CHECK (source_type IN ('supabase', 'firebase', 'manual')),
  endpoint_url           TEXT NOT NULL DEFAULT '',
  target_resource        VARCHAR(150) NOT NULL DEFAULT '',
  source_pool_id         VARCHAR(100),
  auth_token             TEXT,
  ph_min                 NUMERIC(4,2) DEFAULT 6.50,
  ph_max                 NUMERIC(4,2) DEFAULT 8.50,
  temp_min               NUMERIC(4,1) DEFAULT 26.0,
  temp_max               NUMERIC(4,1) DEFAULT 32.0,
  tds_max                INT DEFAULT 500,
  turbidity_max          NUMERIC(4,1) DEFAULT 8.0,
  species                VARCHAR(40) NOT NULL DEFAULT 'Lele',
  area_m2                INT NOT NULL DEFAULT 200,
  depth_m                NUMERIC(4,2) NOT NULL DEFAULT 1.5,
  stocked_date           DATE,
  initial_population     INT NOT NULL DEFAULT 3000,
  cycle_day              INT NOT NULL DEFAULT 1,
  cycle_stage            VARCHAR(40) NOT NULL DEFAULT 'Pertumbuhan',
  image_url              TEXT NOT NULL DEFAULT '/images/pond-1.jpg',
  estimated_biomass_kg   NUMERIC(10,2) NOT NULL DEFAULT 0,
  avg_weight_g           NUMERIC(8,2) NOT NULL DEFAULT 0,
  target_size_range_g    VARCHAR(40) NOT NULL DEFAULT '300-400g',
  survival_rate_pct      NUMERIC(5,2) NOT NULL DEFAULT 92.0,
  harvest_window_start   DATE,
  harvest_window_end     DATE,
  readiness_status       VARCHAR(40) NOT NULL DEFAULT 'Belum Siap',
  ai_confidence_pct      INT NOT NULL DEFAULT 90,
  daily_feed_target_kg   NUMERIC(8,2) NOT NULL DEFAULT 12.0,
  realized_feed_today_kg NUMERIC(8,2) NOT NULL DEFAULT 0,
  bsf_maggot_share_pct   NUMERIC(5,2) NOT NULL DEFAULT 25.0,
  next_feed_time         VARCHAR(20) NOT NULL DEFAULT '16:30 WIB',
  is_active              BOOLEAN DEFAULT TRUE,
  created_at             TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, name)
);

ALTER TABLE pools DROP CONSTRAINT IF EXISTS pools_source_type_check;
ALTER TABLE pools ADD CONSTRAINT pools_source_type_check CHECK (source_type IN ('supabase', 'firebase', 'manual'));
ALTER TABLE pools ADD COLUMN IF NOT EXISTS farm_id TEXT REFERENCES farms(id) ON DELETE SET NULL;
ALTER TABLE pools ADD COLUMN IF NOT EXISTS species VARCHAR(40) NOT NULL DEFAULT 'Lele';
ALTER TABLE pools ADD COLUMN IF NOT EXISTS area_m2 INT NOT NULL DEFAULT 200;
ALTER TABLE pools ADD COLUMN IF NOT EXISTS depth_m NUMERIC(4,2) NOT NULL DEFAULT 1.5;
ALTER TABLE pools ADD COLUMN IF NOT EXISTS stocked_date DATE;
ALTER TABLE pools ADD COLUMN IF NOT EXISTS initial_population INT NOT NULL DEFAULT 3000;
ALTER TABLE pools ADD COLUMN IF NOT EXISTS cycle_day INT NOT NULL DEFAULT 1;
ALTER TABLE pools ADD COLUMN IF NOT EXISTS cycle_stage VARCHAR(40) NOT NULL DEFAULT 'Pertumbuhan';
ALTER TABLE pools ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT '/images/pond-1.jpg';
ALTER TABLE pools ADD COLUMN IF NOT EXISTS estimated_biomass_kg NUMERIC(10,2) NOT NULL DEFAULT 0;
ALTER TABLE pools ADD COLUMN IF NOT EXISTS avg_weight_g NUMERIC(8,2) NOT NULL DEFAULT 0;
ALTER TABLE pools ADD COLUMN IF NOT EXISTS target_size_range_g VARCHAR(40) NOT NULL DEFAULT '300-400g';
ALTER TABLE pools ADD COLUMN IF NOT EXISTS survival_rate_pct NUMERIC(5,2) NOT NULL DEFAULT 92.0;
ALTER TABLE pools ADD COLUMN IF NOT EXISTS harvest_window_start DATE;
ALTER TABLE pools ADD COLUMN IF NOT EXISTS harvest_window_end DATE;
ALTER TABLE pools ADD COLUMN IF NOT EXISTS readiness_status VARCHAR(40) NOT NULL DEFAULT 'Belum Siap';
ALTER TABLE pools ADD COLUMN IF NOT EXISTS ai_confidence_pct INT NOT NULL DEFAULT 90;
ALTER TABLE pools ADD COLUMN IF NOT EXISTS daily_feed_target_kg NUMERIC(8,2) NOT NULL DEFAULT 12.0;
ALTER TABLE pools ADD COLUMN IF NOT EXISTS realized_feed_today_kg NUMERIC(8,2) NOT NULL DEFAULT 0;
ALTER TABLE pools ADD COLUMN IF NOT EXISTS bsf_maggot_share_pct NUMERIC(5,2) NOT NULL DEFAULT 25.0;
ALTER TABLE pools ADD COLUMN IF NOT EXISTS next_feed_time VARCHAR(20) NOT NULL DEFAULT '16:30 WIB';

-- 4. FARM TASKS & FEED LOGS
CREATE TABLE IF NOT EXISTS farm_tasks (
  id             TEXT PRIMARY KEY,
  farm_id        TEXT REFERENCES farms(id) ON DELETE CASCADE,
  pond_id        UUID REFERENCES pools(id) ON DELETE CASCADE,
  title          TEXT NOT NULL,
  scheduled_time VARCHAR(30) NOT NULL DEFAULT '08:00 WIB',
  category       VARCHAR(30) NOT NULL DEFAULT 'Pakan',
  completed      BOOLEAN NOT NULL DEFAULT FALSE,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS feed_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pond_id     UUID NOT NULL REFERENCES pools(id) ON DELETE CASCADE,
  user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
  feed_kg     NUMERIC(8,2) NOT NULL,
  feed_type   VARCHAR(40) NOT NULL DEFAULT 'Campuran Pelet + BSF',
  notes       TEXT,
  recorded_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. IOT DEVICES & AI INSIGHTS
CREATE TABLE IF NOT EXISTS iot_devices (
  id                 TEXT PRIMARY KEY,
  farm_id            TEXT REFERENCES farms(id) ON DELETE CASCADE,
  pond_id            UUID REFERENCES pools(id) ON DELETE CASCADE,
  pond_name          TEXT NOT NULL,
  name               TEXT NOT NULL,
  device_type        VARCHAR(40) NOT NULL,
  status             VARCHAR(30) NOT NULL DEFAULT 'Online',
  battery_pct        INT NOT NULL DEFAULT 100,
  last_calibrated_at TIMESTAMPTZ,
  last_ping_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_insights (
  id                  TEXT PRIMARY KEY,
  pond_id             UUID REFERENCES pools(id) ON DELETE CASCADE,
  severity            VARCHAR(20) NOT NULL DEFAULT 'Perhatian',
  parameter_label     TEXT NOT NULL,
  current_value_text  TEXT NOT NULL,
  safe_threshold_text TEXT NOT NULL,
  title               TEXT NOT NULL,
  summary             TEXT NOT NULL,
  recommended_actions JSONB NOT NULL DEFAULT '[]'::jsonb,
  resolved            BOOLEAN NOT NULL DEFAULT FALSE,
  resolved_at         TIMESTAMPTZ,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- 6. BSF BATCHES, ALLOCATIONS & PHOTO SAMPLES
CREATE TABLE IF NOT EXISTS bsf_batches (
  id                       TEXT PRIMARY KEY,
  farm_id                  TEXT REFERENCES farms(id) ON DELETE CASCADE,
  name                     TEXT NOT NULL,
  day_of_cycle             INT NOT NULL DEFAULT 1,
  status                   VARCHAR(30) NOT NULL DEFAULT 'Normal',
  organic_input_total_kg   NUMERIC(10,2) NOT NULL DEFAULT 0,
  estimated_maggot_yield_kg NUMERIC(10,2) NOT NULL DEFAULT 0,
  harvested_maggot_kg      NUMERIC(10,2) NOT NULL DEFAULT 0,
  allocated_to_feed_kg     NUMERIC(10,2) NOT NULL DEFAULT 0,
  media_temp_c             NUMERIC(5,2) NOT NULL DEFAULT 30.0,
  media_humidity_pct       NUMERIC(5,2) NOT NULL DEFAULT 65.0,
  estimated_harvest_date   DATE,
  source_contribution_ids  JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at               TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bsf_feed_allocations (
  id           TEXT PRIMARY KEY,
  batch_id     TEXT NOT NULL REFERENCES bsf_batches(id) ON DELETE CASCADE,
  pond_id      UUID NOT NULL REFERENCES pools(id) ON DELETE CASCADE,
  pond_name    TEXT NOT NULL,
  maggot_kg    NUMERIC(10,2) NOT NULL,
  allocated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bsf_photo_samples (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id             TEXT REFERENCES bsf_batches(id) ON DELETE SET NULL,
  user_id              UUID REFERENCES users(id) ON DELETE SET NULL,
  detected_count       INT NOT NULL DEFAULT 0,
  analyzed_count       INT NOT NULL DEFAULT 0,
  mean_weight_mg       NUMERIC(8,2) NOT NULL DEFAULT 0,
  estimated_biomass_kg NUMERIC(10,2) NOT NULL DEFAULT 0,
  mode                 VARCHAR(40) NOT NULL DEFAULT 'DETERMINISTIC_FALLBACK',
  recommendations      JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at           TIMESTAMPTZ DEFAULT NOW()
);

-- 7. WALLETS, POINT TRANSACTIONS & WASTE CONTRIBUTIONS
CREATE TABLE IF NOT EXISTS wallets (
  id                         TEXT PRIMARY KEY,
  user_id                    UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  owner_name                 TEXT NOT NULL,
  balance_points             INT NOT NULL DEFAULT 0,
  lifetime_earned_points     INT NOT NULL DEFAULT 0,
  lifetime_redeemed_points   INT NOT NULL DEFAULT 0,
  total_waste_contributed_kg NUMERIC(10,2) NOT NULL DEFAULT 0,
  qr_code_payload            TEXT NOT NULL,
  updated_at                 TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS point_transactions (
  id                TEXT PRIMARY KEY,
  wallet_id         TEXT NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,
  tx_type           VARCHAR(30) NOT NULL CHECK (tx_type IN ('EARN_WASTE', 'REDEEM_ORDER')),
  points_delta      INT NOT NULL,
  rupiah_equivalent INT NOT NULL,
  reference_id      TEXT NOT NULL,
  description       TEXT NOT NULL,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS waste_contributions (
  id                  TEXT PRIMARY KEY,
  contributor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  contributor_name    TEXT NOT NULL,
  contributor_role    VARCHAR(10) NOT NULL CHECK (contributor_role IN ('b2b', 'b2c', 'mitra')),
  category            VARCHAR(40) NOT NULL,
  category_label      TEXT NOT NULL,
  estimated_kg        NUMERIC(10,2) NOT NULL,
  actual_kg           NUMERIC(10,2),
  quality_grade       VARCHAR(5),
  pickup_date         DATE NOT NULL,
  pickup_slot         VARCHAR(60) NOT NULL DEFAULT '08:00 - 10:00 WIB',
  pickup_address      TEXT NOT NULL,
  photo_url           TEXT,
  status              VARCHAR(40) NOT NULL DEFAULT 'Menunggu Verifikasi',
  points_awarded      INT NOT NULL DEFAULT 0,
  bsf_batch_id        TEXT REFERENCES bsf_batches(id) ON DELETE SET NULL,
  rejection_reason    TEXT,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  verified_at         TIMESTAMPTZ
);

-- 8. RETAIL PRODUCTS, ORDERS & SUPPLY ALLOCATIONS
CREATE TABLE IF NOT EXISTS retail_products (
  id                 TEXT PRIMARY KEY,
  farm_id            TEXT REFERENCES farms(id) ON DELETE SET NULL,
  pond_id            UUID REFERENCES pools(id) ON DELETE SET NULL,
  name               TEXT NOT NULL,
  species            VARCHAR(40) NOT NULL,
  farm_name          TEXT NOT NULL,
  distance_km        NUMERIC(6,2) NOT NULL DEFAULT 12.0,
  price_per_kg_idr   INT NOT NULL,
  size_grade_label   VARCHAR(60) NOT NULL,
  stock_available_kg NUMERIC(10,2) NOT NULL DEFAULT 0,
  harvested_label    TEXT NOT NULL DEFAULT 'Panen Pagi Ini',
  image_url          TEXT NOT NULL DEFAULT '/images/pond-4.jpg',
  is_active          BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS orders (
  id               TEXT PRIMARY KEY,
  buyer_user_id    UUID REFERENCES users(id) ON DELETE SET NULL,
  buyer_name       TEXT NOT NULL,
  buyer_channel    VARCHAR(10) NOT NULL CHECK (buyer_channel IN ('b2b', 'b2c')),
  species          VARCHAR(40) NOT NULL,
  size_grade_label TEXT NOT NULL,
  quantity_kg      NUMERIC(10,2) NOT NULL,
  price_per_kg_idr INT NOT NULL,
  frequency        VARCHAR(30) NOT NULL DEFAULT 'Sekali',
  fulfilment_type  VARCHAR(60) NOT NULL DEFAULT 'Antar Kurir Fiscycle',
  delivery_date    DATE NOT NULL,
  delivery_address TEXT NOT NULL,
  subtotal_idr     INT NOT NULL,
  shipping_idr     INT NOT NULL DEFAULT 0,
  points_redeemed  INT NOT NULL DEFAULT 0,
  discount_idr     INT NOT NULL DEFAULT 0,
  total_idr        INT NOT NULL,
  status           VARCHAR(40) NOT NULL DEFAULT 'Menunggu Alokasi',
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS supply_allocation_offers (
  id                  TEXT PRIMARY KEY,
  order_id            TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  buyer_name          TEXT NOT NULL,
  buyer_city          TEXT NOT NULL DEFAULT 'Surabaya',
  species             VARCHAR(40) NOT NULL,
  size_grade_label    TEXT NOT NULL,
  allocated_kg        NUMERIC(10,2) NOT NULL,
  price_per_kg_idr    INT NOT NULL,
  estimated_payout_idr INT NOT NULL,
  farm_id             TEXT REFERENCES farms(id) ON DELETE SET NULL,
  pond_id             UUID REFERENCES pools(id) ON DELETE SET NULL,
  pond_name           TEXT NOT NULL,
  target_harvest_date DATE NOT NULL,
  ai_match_score_pct  INT NOT NULL DEFAULT 90,
  status              VARCHAR(30) NOT NULL DEFAULT 'Ditawarkan',
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- 9. ADMIN CRM LEADS, MITRA OTP & ONBOARDING, ESCALATION & AI LOGS
CREATE TABLE IF NOT EXISTS leads (
  id                   TEXT PRIMARY KEY,
  owner_name           TEXT NOT NULL,
  farm_name            TEXT NOT NULL,
  city                 TEXT NOT NULL DEFAULT '',
  province             TEXT NOT NULL DEFAULT '',
  phone                TEXT NOT NULL DEFAULT '',
  email                TEXT NOT NULL DEFAULT '',
  area_m2              INT NOT NULL DEFAULT 0,
  pond_count           INT NOT NULL DEFAULT 1,
  primary_species      VARCHAR(40) NOT NULL DEFAULT 'Nila',
  stage                VARCHAR(40) NOT NULL DEFAULT 'lead_baru',
  pic_name             TEXT NOT NULL DEFAULT 'Belum Ditentukan',
  next_follow_up_date  TEXT NOT NULL DEFAULT '',
  issued_partner_token VARCHAR(40),
  notes                JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at           TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mitra_otp_codes (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token      VARCHAR(40) NOT NULL,
  contact    TEXT NOT NULL,
  code       VARCHAR(10) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mitra_onboarding_state (
  user_id               UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  business_data         JSONB NOT NULL DEFAULT '{}'::jsonb,
  installation_schedule JSONB NOT NULL DEFAULT '{}'::jsonb,
  installation_stage    VARCHAR(40) NOT NULL DEFAULT 'scheduled',
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS escalation_tickets (
  id              TEXT PRIMARY KEY,
  order_id        TEXT,
  title           TEXT NOT NULL,
  category        VARCHAR(40) NOT NULL,
  priority        VARCHAR(20) NOT NULL DEFAULT 'Sedang',
  status          VARCHAR(30) NOT NULL DEFAULT 'Terbuka',
  parties         TEXT NOT NULL,
  farm_location   TEXT NOT NULL,
  description     TEXT NOT NULL,
  sla_deadline    TEXT NOT NULL,
  resolution_note TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  resolved_at     TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS ai_inference_logs (
  id               SERIAL PRIMARY KEY,
  domain           TEXT NOT NULL,
  execution_mode   TEXT NOT NULL,
  request_payload  JSONB NOT NULL,
  response_payload JSONB NOT NULL,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);
