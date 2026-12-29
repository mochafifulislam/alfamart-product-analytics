"""
===============================================================================
ALFAMART ENTERPRISE RETAIL DATA PLATFORM
TAHAP 3A: REDIS IN-MEMORY CACHING LAYER
===============================================================================
File   : infrastructure/redis_cache.py
Tujuan :
  Menyimpan hasil agregasi dari BigQuery Gold Layer (`mart_sku_performance`,
  `mart_promo_scorecard`) di dalam memori Redis agar waktu muat dashboard BI
  tetap < 50 ms saat ratusan Store Manager & Category Manager mengakses secara
  bersamaan di jam sibuk (misal: 08:00 WIB).
===============================================================================
"""

import json
import logging
import os
from typing import Any, Callable, Optional

import redis

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("alfamart.redis_cache")

# =============================================================================
# 1. KONFIGURASI KONEKSI REDIS
# =============================================================================
REDIS_HOST = os.getenv("REDIS_HOST", "localhost")
REDIS_PORT = int(os.getenv("REDIS_PORT", "6379"))
REDIS_DB = int(os.getenv("REDIS_DB", "0"))
DEFAULT_TTL_SECONDS = 60 * 60 * 24  # 24 jam (di-refresh otomatis jam 02:00 WIB oleh Airflow)


def get_redis_client() -> redis.Redis:
    """Membuat koneksi ke server Redis."""
    return redis.Redis(
        host=REDIS_HOST,
        port=REDIS_PORT,
        db=REDIS_DB,
        decode_responses=True,
        socket_timeout=3,
    )


# =============================================================================
# 2. HELPER CACHE-ASIDE PATTERN (GET / SET)
# =============================================================================
def build_cache_key(prefix: str, category: str = "All", cluster: str = "All", period: str = "All") -> str:
    """
    Membuat key Redis yang terstruktur berdasarkan kombinasi filter global dashboard.
    Contoh: alfamart:kpi:Beverages:Urban:2026-11
    """
    safe_cat = category.strip().replace(" ", "_").lower()
    safe_cluster = cluster.strip().replace(" ", "_").lower()
    safe_period = period.strip().replace(" ", "_").lower()
    return f"alfamart:{prefix}:{safe_cat}:{safe_cluster}:{safe_period}"


def get_or_set_cache(
    key: str,
    fetch_callback: Callable[[], Any],
    ttl_seconds: int = DEFAULT_TTL_SECONDS,
) -> Any:
    """
    Pola Cache-Aside:
      1. Cek apakah data tersedia di Redis (CACHE HIT -> < 5 ms).
      2. Jika tidak ada (CACHE MISS), jalankan query ke BigQuery Gold Layer,
         simpan hasilnya ke Redis dengan TTL, lalu kembalikan ke API/Frontend.
    """
    try:
        client = get_redis_client()
        cached_value: Optional[str] = client.get(key)
        if cached_value is not None:
            logger.info("[REDIS HIT] %s", key)
            return json.loads(cached_value)

        logger.info("[REDIS MISS] %s -> Mengambil dari BigQuery Gold Layer...", key)
        fresh_data = fetch_callback()
        client.setex(key, ttl_seconds, json.dumps(fresh_data))
        return fresh_data
    except redis.RedisError as exc:
        # Graceful degradation: jika Redis sedang down, tetap layani data dari DB
        logger.warning("[REDIS FALLBACK] Gagal akses Redis (%s). Mengambil langsung dari DB.", exc)
        return fetch_callback()


# =============================================================================
# 3. INVALIDASI CACHE (DIPANGGIL OLEH APACHE AIRFLOW DAG)
# =============================================================================
def invalidate_pattern(pattern: str = "alfamart:*") -> int:
    """
    Menghapus semua key cache lama berdasarkan pattern setelah ETL malam selesai.
    """
    try:
        client = get_redis_client()
        keys = list(client.scan_iter(match=pattern))
        if keys:
            deleted = client.delete(*keys)
            logger.info("[REDIS INVALIDATE] Menghapus %d key untuk pattern '%s'.", deleted, pattern)
            return int(deleted)
        logger.info("[REDIS INVALIDATE] Tidak ada key yang cocok dengan pattern '%s'.", pattern)
        return 0
    except redis.RedisError as exc:
        logger.error("[REDIS ERROR] Gagal menghapus cache: %s", exc)
        return 0


if __name__ == "__main__":
    # Contoh simulasi penggunaan
    demo_key = build_cache_key("sku_mart", category="Beverages", cluster="Urban", period="2026-11")
    result = get_or_set_cache(
        demo_key,
        fetch_callback=lambda: {"status": "ok", "source": "bigquery_gold_layer", "top_sku": "SKU-001"},
    )
    print("Hasil:", result)