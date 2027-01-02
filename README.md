# 🛒 Nusantara Mart � Retail Analytics Dashboard

![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-005BAA?style=for-the-badge&logo=vercel&logoColor=white) ![React](https://img.shields.io/badge/React-Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black) ![BigQuery](https://img.shields.io/badge/Google_BigQuery-OLAP-4285F4?style=for-the-badge&logo=googlecloud&logoColor=white) ![Airflow](https://img.shields.io/badge/Apache_Airflow-ETL-017CEE?style=for-the-badge&logo=apacheairflow&logoColor=white) ![Redis](https://img.shields.io/badge/Redis-Caching-DC382D?style=for-the-badge&logo=redis&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)

Dashboard analitik ritel *end-to-end* yang dibangun untuk studi kasus posisi **Product Analyst Specialist — Case Study: FMCG Minimarket Nasional**. Proyek ini menggabungkan **Dashboard BI Interaktif (Live di Vercel + Supabase PostgreSQL)** dengan rancangan referensi **Enterprise Retail Data Platform** (*Full Real Condition*: BigQuery OLAP Medallion, Apache Airflow, Redis Cache, dan SSO/RBAC).

🔗 **Live Demo:** [Nusantara Mart-product-analytics.vercel.app](https://Nusantara Mart-product-analytics.vercel.app)

---

## 🏗️ Arsitektur Sistem (Full Enterprise Real Condition)

```text
[19.000+ Mesin Kasir POS / ERP]
               │
               ▼ (Nightly Batch — 02:00 WIB)
  [Apache Airflow (Orchestrator)] ──► dags/Nusantara Mart_etl_dag.py
               │
               ▼
  [Google BigQuery (Cloud OLAP)]  ──► database/bigquery_olap_mart.sql
   ┌───────────┼───────────┐
   ▼           ▼           ▼
[Bronze]   [Silver]     [Gold / Data Marts]
raw_pos    fact_sales   mart_sku_performance (GMROI, Est. Lost Sales OOS)
           (Cleaned)    mart_promo_scorecard (Margin Dilutive Alert)
                           │
                           ▼
               [Redis In-Memory Cache]  ──► infrastructure/redis_cache.py
               (Sub-50ms Response)
                           │
                           ▼
            [SSO (OIDC) & RBAC Security] ──► database/auth_rbac_policy.sql
            (Executive / Category Mgr / Principal)
                           │
                           ▼
           [React BI Dashboard (Vercel)] ──► Live: Supabase PostgreSQL / CSV
```

---

## ✨ Fitur Utama Dashboard (4 Tab Terintegrasi)

### 1. Efisiensi Produk & Principal

* **5 KPI Utama Real-Time:** Total Net Sales, Gross Profit, Gross Margin (%), GMROI (*Annualized Inventory Return*), dan OOS Rate (%).
* **SKU Efficiency Quadrant:** Scatter plot interaktif (Qty Terjual vs Gross Margin %) dengan garis rata-rata dan 4 kuadran (*Star Products, Margin Builders, Cash Cows, Low Performers*).
* **Top 5 Principal Profit Ranking:** Bar chart kontributor Gross Profit terbesar.
* **ABC-XYZ Action Matrix:** Tabel lengkap seluruh SKU aktif dengan pencarian, *sorting*, filter kelas `ABC-XYZ`, dan rekomendasi bisnis otomatis.

### 2. Efektivitas Promosi

* **Daily Net Sales Trend (Jul – Des 2026):** Perbandingan omzet harian **Promo Event vs Regular** lengkap dengan *reference band* periode promo besar (**JSM, Payday, 11.11, 12.12**).
* **Promo Sales vs Gross Profit per Event:** Visualisasi 12 event promosi untuk mengidentifikasi event profitabel vs *margin dilutive*.
* **Promo Action Scorecard:** Evaluasi diskon %, subsidi principal %, dan rekomendasi (*Scale Up, Maintain, Evaluate, Renegotiate Subsidy*).

### 3. Governance & Master Data

* **Audit ETL Otomatis:** Deteksi baris *orphan SKU*, anomali harga di bawah HPP (`Price < HPP`), dan persentase baris data bersih.
* **Normalisasi Kategori:** Pembersihan variasi spasi & kapitalisasi (`TRIM` + *Proper Case*).
* **Distribusi Klaster Toko:** Perbandingan Net Sales & Gross Profit antar klaster (*Residential, Transit, Urban*).
* **Master Principal & Supplier:** Tabel interaktif *Lead Time*, MOQ, Rebate %, dan kontribusi pendapatan.

### 4. Performa Toko & OOS (Stockout Alert)

* **Store Performance Ranking:** Perbandingan Net Sales vs Gross Profit per kode toko (`TOKO-01` s/d `TOKO-10`).
* **OOS Risk Monitor:** Daftar SKU yang paling sering mengalami `stok = 0`, diurutkan dari jumlah kejadian terbanyak beserta penanda prioritas *Hero SKU* (`AX`/`AY`).

---

## 📂 Struktur Repository

```text
Nusantara Mart-product-analytics/
├── dags/
│   └── Nusantara Mart_etl_dag.py             # Tahap 2: Apache Airflow nightly ETL DAG
├── database/
│   ├── bigquery_olap_mart.sql          # Tahap 1: BigQuery Medallion (Bronze/Silver/Gold)
│   └── auth_rbac_policy.sql            # Tahap 3B: Kebijakan SSO (OIDC) & RBAC (RLS)
├── infrastructure/
│   └── redis_cache.py                  # Tahap 3A: Redis caching layer (Cache-Aside)
├── public/
│   └── data/                           # 4 file CSV sumber (fallback lokal)
│       ├── transaksi_harian.csv
│       ├── master_produk.csv
│       ├── kalender_promo.csv
│       └── master_supplier_principal.csv
├── src/
│   ├── App.jsx                         # Frontend React (Supabase REST API + CSV fallback)
│   └── index.css
├── package.json
└── README.md
```

---

## 🚀 Cara Menjalankan Secara Lokal

1. **Clone repository:**

   ```bash
   git clone https://github.com/mochafifulislam/Nusantara Mart-product-analytics.git
   cd Nusantara Mart-product-analytics
   ```
2. **Install dependencies:**

   ```bash
   npm install
   ```
3. **Jalankan development server:**

   ```bash
   npm run dev
   ```
4. Buka browser di `http://localhost:5173`.

---

## 💡 Key Business Insight (H2 2026)

* **Promo 11.11 (`PRM-09`):** Berhasil mendongkrak *Net Sales* harian secara signifikan, namun tercatat **Margin Dilutive (rugi pada Gross Profit)** karena diskon terlalu tinggi (`30%`) tidak diimbangi subsidi principal yang memadai (`6%`).
* **Standarisasi Data:** Proses ETL otomatis memisahkan anomali *orphan SKU* dan *Price < HPP* sehingga metrik KPI tetap akurat untuk pengambilan keputusan manajemen.

---

## 👤 Author

**Moch Afiful Islam**

* GitHub: [@mochafifulislam](https://github.com/mochafifulislam)
* Live App: [Nusantara Mart-product-analytics.vercel.app](https://Nusantara Mart-product-analytics.vercel.app)
