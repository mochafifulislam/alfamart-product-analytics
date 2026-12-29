-- ============================================================================
-- ALFAMART ENTERPRISE RETAIL DATA PLATFORM
-- TAHAP 1: GOOGLE BIGQUERY OLAP & MEDALLION ARCHITECTURE
-- ============================================================================
-- Tujuan:
-- Mengubah arsitektur dari database transaksional biasa menjadi Cloud Data
-- Warehouse (OLAP) berskala nasional (19.000+ toko, puluhan juta baris/hari)
-- menggunakan pola Medallion Architecture:
--   1. BRONZE LAYER  : Data mentah dari POS / ERP (append-only, belum dibersihkan)
--   2. SILVER LAYER  : Data bersih, tervalidasi, dan sudah diperkaya dimensi
--   3. GOLD LAYER    : Data Marts / OLAP Cubes siap pakai untuk BI Dashboard
-- ============================================================================

-- Membuat dataset untuk masing-masing layer di Google BigQuery
CREATE SCHEMA IF NOT EXISTS `alfamart_dwh.bronze` OPTIONS (location = 'asia-southeast2'); -- Jakarta
CREATE SCHEMA IF NOT EXISTS `alfamart_dwh.silver` OPTIONS (location = 'asia-southeast2');
CREATE SCHEMA IF NOT EXISTS `alfamart_dwh.gold`   OPTIONS (location = 'asia-southeast2');


-- ============================================================================
-- LAYER 1: BRONZE (RAW INGESTION)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `alfamart_dwh.bronze.raw_pos_transactions` (
  event_id        STRING NOT NULL,
  tanggal         DATE NOT NULL,
  kode_toko       STRING,
  klaster_toko    STRING,
  sku_id          STRING,
  promo_id        STRING,
  qty_terjual     INT64,
  stok_akhir_hari INT64,
  ingested_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP()
)
PARTITION BY tanggal
CLUSTER BY klaster_toko, sku_id;


-- ============================================================================
-- LAYER 2: SILVER (CLEANED & ENRICHED FACT TABLE)
-- ============================================================================
CREATE OR REPLACE TABLE `alfamart_dwh.silver.fact_sales_clean`
PARTITION BY tanggal
CLUSTER BY kategori_clean, klaster_toko, sku_id
AS
SELECT
  t.tanggal,
  FORMAT_DATE('%Y-%m', t.tanggal) AS bulan,
  t.kode_toko,
  COALESCE(t.klaster_toko, 'Unknown') AS klaster_toko,
  t.sku_id,
  p.nama_produk,
  INITCAP(TRIM(p.kategori)) AS kategori_clean,
  p.supplier_id,
  COALESCE(s.nama_principal, p.supplier_id) AS nama_principal,
  t.promo_id,
  COALESCE(pr.nama_promo, 'Regular (Non-Promo)') AS nama_promo,
  COALESCE(pr.mekanisme, 'Regular') AS mekanisme,
  (t.promo_id IS NOT NULL) AS is_promo,
  (t.stok_akhir_hari = 0) AS is_oos,
  COALESCE(t.qty_terjual, 0) AS qty_terjual,
  COALESCE(t.stok_akhir_hari, 0) AS stok_akhir_hari,
  p.hpp_satuan,
  p.harga_jual_normal,
  -- Kalkulasi Finansial
  COALESCE(t.qty_terjual, 0) * p.harga_jual_normal AS gross_sales,
  (COALESCE(t.qty_terjual, 0) * p.harga_jual_normal) * (COALESCE(pr.diskon_pct, 0) / 100.0) AS diskon_rp,
  (COALESCE(t.qty_terjual, 0) * p.harga_jual_normal) * (1 - COALESCE(pr.diskon_pct, 0) / 100.0) AS net_sales,
  COALESCE(t.qty_terjual, 0) * p.hpp_satuan AS cogs,
  (COALESCE(t.qty_terjual, 0) * p.harga_jual_normal) * (COALESCE(pr.subsidi_principal_pct, 0) / 100.0) AS subsidi_rp,
  (
    (COALESCE(t.qty_terjual, 0) * p.harga_jual_normal) * (1 - COALESCE(pr.diskon_pct, 0) / 100.0)
    - (COALESCE(t.qty_terjual, 0) * p.hpp_satuan)
    + (COALESCE(t.qty_terjual, 0) * p.harga_jual_normal) * (COALESCE(pr.subsidi_principal_pct, 0) / 100.0)
  ) AS gross_profit
FROM `alfamart_dwh.bronze.raw_pos_transactions` t
INNER JOIN `alfamart_dwh.bronze.raw_master_produk` p
  ON t.sku_id = p.sku_id
LEFT JOIN `alfamart_dwh.bronze.raw_master_supplier` s
  ON p.supplier_id = s.supplier_id
LEFT JOIN `alfamart_dwh.bronze.raw_kalender_promo` pr
  ON t.promo_id = pr.promo_id
WHERE
  p.harga_jual_normal >= p.hpp_satuan -- Filter anomali Price < HPP
  AND t.qty_terjual >= 0
  AND t.stok_akhir_hari >= 0;


-- ============================================================================
-- LAYER 3: GOLD (OLAP DATA MARTS — SIAP PAKAI UNTUK DASHBOARD & REDIS CACHE)
-- ============================================================================
-- 3A. Data Mart Performa SKU & Estimasi Lost Sales (OOS)
CREATE OR REPLACE TABLE `alfamart_dwh.gold.mart_sku_performance`
CLUSTER BY kategori_clean, nama_principal
AS
WITH sku_agg AS (
  SELECT
    sku_id,
    nama_produk,
    kategori_clean,
    nama_principal,
    harga_jual_normal,
    hpp_satuan,
    SUM(qty_terjual) AS total_qty,
    SUM(net_sales) AS total_net_sales,
    SUM(gross_profit) AS total_gross_profit,
    COUNTIF(is_oos) AS oos_events,
    COUNTIF(NOT is_oos) AS available_days,
    COUNT(*) AS total_rows,
    AVG(stok_akhir_hari * hpp_satuan) AS avg_inventory_value
  FROM `alfamart_dwh.silver.fact_sales_clean`
  GROUP BY 1, 2, 3, 4, 5, 6
)
SELECT
  sku_id,
  nama_produk,
  kategori_clean,
  nama_principal,
  total_qty,
  ROUND(total_net_sales, 2) AS total_net_sales,
  ROUND(total_gross_profit, 2) AS total_gross_profit,
  SAFE_DIVIDE(total_gross_profit, total_net_sales) * 100 AS gross_margin_pct,
  SAFE_DIVIDE(total_gross_profit * 2, avg_inventory_value) AS gmroi,
  oos_events,
  SAFE_DIVIDE(oos_events, total_rows) * 100 AS oos_rate_pct,
  ROUND(
    oos_events * SAFE_DIVIDE(total_qty, NULLIF(available_days, 0)) * harga_jual_normal,
    0
  ) AS est_lost_sales_rp,
  ROUND(
    oos_events * SAFE_DIVIDE(total_qty, NULLIF(available_days, 0)) * (harga_jual_normal - hpp_satuan),
    0
  ) AS est_lost_profit_rp
FROM sku_agg;


-- 3B. Data Mart Promo Scorecard (Identifikasi Margin Dilutive)
CREATE OR REPLACE TABLE `alfamart_dwh.gold.mart_promo_scorecard` AS
SELECT
  promo_id,
  nama_promo,
  mekanisme,
  SUM(net_sales) AS promo_sales,
  SUM(gross_profit) AS promo_profit,
  SAFE_DIVIDE(SUM(gross_profit), SUM(net_sales)) * 100 AS effective_margin_pct,
  CASE
    WHEN SUM(gross_profit) < 0 THEN 'Stop / Renegotiate (Margin Dilutive)'
    WHEN SUM(gross_profit) < 1000000 THEN 'Renegotiate Subsidy'
    WHEN SUM(gross_profit) >= 5500000 THEN 'Scale Up'
    ELSE 'Maintain'
  END AS rekomendasi_bisnis
FROM `alfamart_dwh.silver.fact_sales_clean`
WHERE is_promo = TRUE
GROUP BY 1, 2, 3
ORDER BY promo_profit DESC;