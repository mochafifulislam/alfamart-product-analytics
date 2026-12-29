-- ============================================================================
-- ALFAMART ENTERPRISE RETAIL DATA PLATFORM
-- TAHAP 3B: KEBIJAKAN KEAMANAN SSO (OIDC) & RBAC (ROW-LEVEL SECURITY)
-- ============================================================================
-- Tujuan:
-- Mengatur hak akses data secara granular di level database (Zero-Trust)
-- berdasarkan peran (role) user yang login melalui SSO perusahaan
-- (Azure AD / Okta / Google Workspace):
--   1. VP / Executive        : Akses penuh seluruh kategori & principal
--   2. Category Manager      : Hanya melihat kategori yang dikelolanya
--   3. Principal / Brand Mgr : Hanya melihat performa SKU miliknya sendiri
-- ============================================================================

-- ============================================================================
-- 1. TABEL MAPPING AKSES USER (TERHUBUNG DENGAN EMAIL SSO)
-- ============================================================================
CREATE TABLE IF NOT EXISTS user_access_control (
    user_email        TEXT PRIMARY KEY,          -- contoh: budi.santoso@alfamart.co.id
    role_name         TEXT NOT NULL CHECK (
        role_name IN ('executive', 'category_manager', 'principal_partner')
    ),
    allowed_category  TEXT,                      -- wajib diisi jika category_manager
    allowed_principal TEXT,                      -- wajib diisi jika principal_partner
    is_active         BOOLEAN DEFAULT TRUE,
    created_at        TIMESTAMPTZ DEFAULT NOW()
);

-- Contoh data mapping peran (RBAC)
INSERT INTO user_access_control (user_email, role_name, allowed_category, allowed_principal)
VALUES
    ('vp.merchandising@alfamart.co.id', 'executive', NULL, NULL),
    ('cm.beverages@alfamart.co.id', 'category_manager', 'Beverages', NULL),
    ('brand.sosro@partner.co.id', 'principal_partner', NULL, 'PT Sinar Sosro')
ON CONFLICT (user_email) DO NOTHING;


-- ============================================================================
-- 2. AKTIFKAN ROW-LEVEL SECURITY (RLS) PADA TABEL & DATA MART
-- ============================================================================
ALTER TABLE transaksi_harian ENABLE ROW LEVEL SECURITY;
ALTER TABLE master_produk ENABLE ROW LEVEL SECURITY;


-- ============================================================================
-- 3. POLICY READ-ONLY UNTUK PUBLIK / ANON (PORTFOLIO DEMO)
-- ============================================================================
-- Memastikan anon key di browser HANYA bisa membaca data (SELECT),
-- tidak bisa melakukan INSERT, UPDATE, atau DELETE.
CREATE POLICY "anon_read_only_transaksi"
ON transaksi_harian
FOR SELECT
TO anon
USING (true);

CREATE POLICY "anon_read_only_master_produk"
ON master_produk
FOR SELECT
TO anon
USING (true);


-- ============================================================================
-- 4. POLICY ENTERPRISE RBAC UNTUK USER TERAUTENTIKASI (SSO)
-- ============================================================================
-- Contoh Row-Level Policy pada `master_produk` (berbasis JWT email dari SSO):
CREATE POLICY "rbac_select_master_produk"
ON master_produk
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM user_access_control uac
        WHERE uac.user_email = (auth.jwt() ->> 'email')
          AND uac.is_active = TRUE
          AND (
              uac.role_name = 'executive'
              OR (uac.role_name = 'category_manager' AND INITCAP(TRIM(master_produk.kategori)) = uac.allowed_category)
              OR (uac.role_name = 'principal_partner' AND master_produk.supplier_id IN (
                  SELECT s.supplier_id
                  FROM master_supplier_principal s
                  WHERE s.nama_principal = uac.allowed_principal
              ))
          )
    )
);