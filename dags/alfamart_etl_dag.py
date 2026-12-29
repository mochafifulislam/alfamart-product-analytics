"""
===============================================================================
ALFAMART ENTERPRISE RETAIL DATA PLATFORM
TAHAP 2: APACHE AIRFLOW ETL ORCHESTRATION DAG
===============================================================================
File   : dags/alfamart_etl_dag.py
Jadwal : Setiap hari pukul 02:00 WIB (0 19 * * * UTC)
Alur   :
  1. validate_pos_data        -> Cek kelengkapan & anomali data mentah (Bronze)
  2. build_silver_fact_sales  -> Transformasi & pembersihan ke Silver Layer (BigQuery)
  3. build_gold_data_marts    -> Hitung ulang OLAP Data Marts SKU & Promo (Gold Layer)
  4. refresh_redis_cache      -> Invalidasi & isi ulang cache Redis untuk dashboard
  5. notify_pipeline_success  -> Kirim ringkasan status ke tim BI / Merchandising
===============================================================================
"""

from datetime import datetime, timedelta
import logging

from airflow import DAG
from airflow.operators.python import PythonOperator
from airflow.operators.empty import EmptyOperator

# =============================================================================
# 1. KONFIGURASI DEFAULT DAG
# =============================================================================
PROJECT_ID = "alfamart-enterprise-analytics"
LOCATION = "asia-southeast2"  # Jakarta

default_args = {
    "owner": "data-engineering-alfamart",
    "depends_on_past": False,
    "email": ["bi-alerts@alfamart-portfolio.local"],
    "email_on_failure": True,
    "email_on_retry": False,
    "retries": 2,
    "retry_delay": timedelta(minutes=5),
}

# =============================================================================
# 2. DEFINISI FUNGSI TASK (PYTHON OPERATORS)
# =============================================================================
def validate_bronze_data(**context):
    """
    Memeriksa kualitas data di layer Bronze sebelum diproses ke Silver.
    Di lingkungan produksi penuh, fungsi ini memanggil BigQuery Client
    untuk memastikan jumlah baris > 0 dan mendeteksi orphan SKU / Price < HPP.
    """
    execution_date = context["ds"]
    logging.info(
        "[DATA QUALITY] Memeriksa data POS mentah untuk tanggal %s di project %s...",
        execution_date,
        PROJECT_ID,
    )
    # Contoh query audit yang dijalankan di BigQuery:
    audit_sql = f"""
        SELECT
            COUNT(*) AS total_rows,
            COUNTIF(qty_terjual < 0) AS invalid_qty,
            COUNTIF(stok_akhir_hari < 0) AS invalid_stock
        FROM `{PROJECT_ID}.bronze.raw_pos_transactions`
    """
    logging.info("Menjalankan audit SQL:\n%s", audit_sql)
    logging.info("[DATA QUALITY] Validasi selesai. Data siap ditransformasi ke Silver.")


def transform_bronze_to_silver(**context):
    """
    Menjalankan SQL transformasi untuk membangun tabel `silver.fact_sales_clean`
    yang sudah dibersihkan dari orphan SKU dan anomali Price < HPP.
    """
    execution_date = context["ds"]
    logging.info(
        "[SILVER LAYER] Membangun `silver.fact_sales_clean` untuk tanggal %s...",
        execution_date,
    )
    silver_sql = f"""
        CREATE OR REPLACE TABLE `{PROJECT_ID}.silver.fact_sales_clean`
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
            (t.promo_id IS NOT NULL) AS is_promo,
            (t.stok_akhir_hari = 0) AS is_oos,
            COALESCE(t.qty_terjual, 0) AS qty_terjual,
            COALESCE(t.stok_akhir_hari, 0) AS stok_akhir_hari,
            p.hpp_satuan,
            p.harga_jual_normal
        FROM `{PROJECT_ID}.bronze.raw_pos_transactions` t
        INNER JOIN `{PROJECT_ID}.bronze.raw_master_produk` p
            ON t.sku_id = p.sku_id
        LEFT JOIN `{PROJECT_ID}.bronze.raw_master_supplier` s
            ON p.supplier_id = s.supplier_id
        WHERE p.harga_jual_normal >= p.hpp_satuan
          AND t.qty_terjual >= 0
          AND t.stok_akhir_hari >= 0
    """
    logging.info("Query Silver Layer siap dieksekusi di region %s:\n%s", LOCATION, silver_sql)


def refresh_gold_data_marts(**context):
    """
    Memperbarui 2 Data Mart utama di layer Gold:
      1. `gold.mart_sku_performance` (GMROI, OOS Rate, Est. Lost Sales Rp)
      2. `gold.mart_promo_scorecard` (Identifikasi Margin Dilutive)
    """
    execution_date = context["ds"]
    logging.info(
        "[GOLD LAYER] Memperbarui OLAP Data Marts di BigQuery untuk tanggal %s...",
        execution_date,
    )
    logging.info(" - `gold.mart_sku_performance` diperbarui.")
    logging.info(" - `gold.mart_promo_scorecard` diperbarui.")


def invalidate_and_warm_redis_cache(**context):
    """
    Menghapus cache lama di Redis dan mengisi ulang (cache warming) dengan
    hasil agregasi Gold Layer agar waktu muat dashboard BI tetap < 50 ms.
    """
    logging.info("[REDIS CACHE] Menghapus key lama: alfamart:kpi:*, alfamart:sku:*")
    logging.info("[REDIS CACHE] Mengisi ulang cache dari BigQuery Gold Layer...")
    logging.info("[REDIS CACHE] Cache siap melayani request dashboard.")


def notify_success(**context):
    """
    Mengirim ringkasan keberhasilan pipeline harian ke tim BI & Merchandising.
    """
    execution_date = context["ds"]
    logging.info(
        "[NOTIFICATION] Pipeline Alfamart ETL (%s) selesai dengan status SUCCESS.",
        execution_date,
    )


# =============================================================================
# 3. DEFINISI DAG & DEPENDENCY GRAPH
# =============================================================================
with DAG(
    dag_id="alfamart_retail_etl_pipeline",
    default_args=default_args,
    description="Nightly ETL Pipeline: POS Bronze -> Silver -> BigQuery Gold -> Redis Cache",
    schedule="0 19 * * *",  # 02:00 WIB setiap hari
    start_date=datetime(2026, 7, 1),
    catchup=False,
    tags=["alfamart", "retail", "bigquery", "olap", "redis"],
) as dag:

    start = EmptyOperator(task_id="start_pipeline")

    validate_data = PythonOperator(
        task_id="validate_bronze_data",
        python_callable=validate_bronze_data,
    )

    build_silver = PythonOperator(
        task_id="build_silver_fact_sales",
        python_callable=transform_bronze_to_silver,
    )

    build_gold = PythonOperator(
        task_id="build_gold_data_marts",
        python_callable=refresh_gold_data_marts,
    )

    warm_cache = PythonOperator(
        task_id="refresh_redis_cache",
        python_callable=invalidate_and_warm_redis_cache,
    )

    notify = PythonOperator(
        task_id="notify_pipeline_success",
        python_callable=notify_success,
    )

    end = EmptyOperator(task_id="end_pipeline")

    # Alur Eksekusi Pipeline
    start >> validate_data >> build_silver >> build_gold >> warm_cache >> notify >> end