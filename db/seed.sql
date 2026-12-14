-- ============================================================================
-- Fiscycle Database Seeder (Jalankan setelah db/schema.sql)
-- Aman dijalankan ulang (idempotent).
--
-- Akun Seeder (1 akun per role, password semua akun: fiscycle123):
--   - mitra : mitra@fiscycle.com (UUID 00000000-0000-4000-8000-000000000001) -> 9 kolam real
--   - b2b   : b2b@fiscycle.com   (UUID 00000000-0000-4000-8000-000000000002)
--   - b2c   : b2c@fiscycle.com   (UUID 00000000-0000-4000-8000-000000000003)
--   - admin : admin@fiscycle.com (UUID 00000000-0000-4000-8000-000000000004)
--
-- Sumber Dashboard Tim Hardware:
--   1. https://papanpemukasemuakolam.netlify.app (9 kolam: b40, trubus, ponorogo)
--   2. https://kolamponorogo.netlify.app/       (ponorogo_01 & ponorogo_02)
-- ============================================================================

INSERT INTO users (id, email, name, role, password_hash)
VALUES
  (
    '00000000-0000-4000-8000-000000000001',
    'mitra@fiscycle.com',
    'Budi Santoso (Mitra)',
    'mitra',
    'scrypt:f15c1c1e00010001f15c1c1e00010001:fab53d8db64d5f1e5e33b9df755440fd06ea4bfcb5f45cfa79653c838f1c5c76160d3b77d912bf5e526a491a541d0085aed70b1bf1cdcd0c2e6a2ae28d3b698f'
  ),
  (
    '00000000-0000-4000-8000-000000000002',
    'b2b@fiscycle.com',
    'Hendro Wijaya (B2B)',
    'b2b',
    'scrypt:f15c1c1e00020002f15c1c1e00020002:f681c160fd5003a06f41ce86bbb863c0735810bc6d84d6d9990e9eb3b2202aa90dc6865b569c673613d139bfa39b0053ea94d22b24d07b2fe50b7944140c65c3'
  ),
  (
    '00000000-0000-4000-8000-000000000003',
    'b2c@fiscycle.com',
    'Sari Wulandari (B2C)',
    'b2c',
    'scrypt:f15c1c1e00030003f15c1c1e00030003:5e6634f8f8d58dfaac76a9c29f044a10e0c7d58d1f4e148cb699021549a989d02a333b99371aae7cd263c7de01a2bb47158f4b0e2845820d43a0616493af22b8'
  ),
  (
    '00000000-0000-4000-8000-000000000004',
    'admin@fiscycle.com',
    'Andi Pratama (Admin)',
    'admin',
    'scrypt:f15c1c1e00040004f15c1c1e00040004:1d2bef66db653bd0a0f1a5cca90facd41eb6ab9a30e89341be88046e7bc2890aef4225b8e07fe7f6b1324bf1593db98a8fd6176c73aa41a9199810019955da3b'
  )
ON CONFLICT (id) DO UPDATE SET
  email         = EXCLUDED.email,
  name          = EXCLUDED.name,
  role          = EXCLUDED.role,
  password_hash = EXCLUDED.password_hash;

-- 9 Kolam Real untuk Akun Mitra (00000000-0000-4000-8000-000000000001)
INSERT INTO pools (
  user_id,
  name,
  location_group,
  source_type,
  endpoint_url,
  target_resource,
  source_pool_id,
  auth_token,
  ph_min,
  ph_max,
  temp_min,
  temp_max,
  tds_max,
  turbidity_max,
  is_active
)
VALUES
  -- Grup B40 (Supabase)
  (
    '00000000-0000-4000-8000-000000000001',
    'Kolam B40 1',
    'b40',
    'supabase',
    'https://yxnqqcnqibxncezhrbnl.supabase.co',
    'automatic_pool',
    'catfish_auto',
    'sb_publishable_QWmfgE6fx333FuSobZLmcw_r-JlIwlm',
    6.50, 8.50, 26.0, 32.0, 500, 8.0, TRUE
  ),
  (
    '00000000-0000-4000-8000-000000000001',
    'Kolam B40 2',
    'b40',
    'supabase',
    'https://yxnqqcnqibxncezhrbnl.supabase.co',
    'control_pool',
    'catfish_control',
    'sb_publishable_QWmfgE6fx333FuSobZLmcw_r-JlIwlm',
    6.50, 8.50, 26.0, 32.0, 500, 8.0, TRUE
  ),
  -- Grup Trubus Jaya (Firebase)
  (
    '00000000-0000-4000-8000-000000000001',
    'Trubus Jaya 1',
    'trubus',
    'firebase',
    'https://monitoring-aquaculture-default-rtdb.firebaseio.com',
    'smart_aquaculture/kolam_01',
    NULL,
    NULL,
    6.50, 8.50, 26.0, 32.0, 500, 8.0, TRUE
  ),
  (
    '00000000-0000-4000-8000-000000000001',
    'Trubus Jaya 2',
    'trubus',
    'firebase',
    'https://monitoring-aquaculture-default-rtdb.firebaseio.com',
    'smart_aquaculture/kolam_02',
    NULL,
    NULL,
    6.50, 8.50, 26.0, 32.0, 500, 8.0, TRUE
  ),
  (
    '00000000-0000-4000-8000-000000000001',
    'Trubus Jaya 3',
    'trubus',
    'firebase',
    'https://monitoring-aquaculture-default-rtdb.firebaseio.com',
    'smart_aquaculture/kolam_03',
    NULL,
    NULL,
    6.50, 8.50, 26.0, 32.0, 500, 8.0, TRUE
  ),
  -- Grup Ponorogo (Firebase + Supabase)
  (
    '00000000-0000-4000-8000-000000000001',
    'Ponorogo 1',
    'ponorogo',
    'firebase',
    'https://ponorogo-aquaculture-default-rtdb.asia-southeast1.firebasedatabase.app',
    'smart_aquaculture/ponorogo_01',
    NULL,
    NULL,
    6.50, 8.50, 26.0, 32.0, 500, 8.0, TRUE
  ),
  (
    '00000000-0000-4000-8000-000000000001',
    'Ponorogo 2',
    'ponorogo',
    'firebase',
    'https://ponorogo-aquaculture-default-rtdb.asia-southeast1.firebasedatabase.app',
    'smart_aquaculture/ponorogo_02',
    NULL,
    NULL,
    6.50, 8.50, 26.0, 32.0, 500, 8.0, TRUE
  ),
  (
    '00000000-0000-4000-8000-000000000001',
    'Kolam Ponorogo 3',
    'ponorogo',
    'supabase',
    'https://yxnqqcnqibxncezhrbnl.supabase.co',
    'ponorogo_3',
    'ponorogo_3',
    'sb_publishable_QWmfgE6fx333FuSobZLmcw_r-JlIwlm',
    6.50, 8.50, 26.0, 32.0, 500, 8.0, TRUE
  ),
  (
    '00000000-0000-4000-8000-000000000001',
    'Kolam Ponorogo 4',
    'ponorogo',
    'supabase',
    'https://yxnqqcnqibxncezhrbnl.supabase.co',
    'ponorogo_4',
    'ponorogo_4',
    'sb_publishable_QWmfgE6fx333FuSobZLmcw_r-JlIwlm',
    6.50, 8.50, 26.0, 32.0, 500, 8.0, TRUE
  )
ON CONFLICT (user_id, name) DO UPDATE SET
  location_group  = EXCLUDED.location_group,
  source_type     = EXCLUDED.source_type,
  endpoint_url    = EXCLUDED.endpoint_url,
  target_resource = EXCLUDED.target_resource,
  source_pool_id  = EXCLUDED.source_pool_id,
  auth_token      = EXCLUDED.auth_token,
  ph_min          = EXCLUDED.ph_min,
  ph_max          = EXCLUDED.ph_max,
  temp_min        = EXCLUDED.temp_min,
  temp_max        = EXCLUDED.temp_max,
  tds_max         = EXCLUDED.tds_max,
  turbidity_max   = EXCLUDED.turbidity_max,
  is_active       = EXCLUDED.is_active;
