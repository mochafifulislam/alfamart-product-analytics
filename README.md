# 🛒 Alfamart Executive Product & Promotion Analytics Dashboard

![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-005BAA?style=for-the-badge&logo=vercel&logoColor=white) ![React](https://img.shields.io/badge/React-Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white) ![Recharts](https://img.shields.io/badge/Charts-Recharts-ED1C24?style=for-the-badge)

Dashboard analitik ritel interaktif yang dibangun untuk studi kasus posisi **Product Analyst Specialist — PT Sumber Alfaria Trijaya Tbk (Alfamart)**. Dashboard ini membaca dan memproses **4 file CSV asli secara *real-time* di browser** (tanpa data *hardcoded*) untuk memantau efisiensi produk, efektivitas promosi, tata kelola data (*data governance*), serta performa toko dan risiko *Out-of-Stock* (OOS).

🔗 **Live Demo:** [alfamart-product-analytics.vercel.app](https://alfamart-product-analytics.vercel.app)

---

## ✨ Fitur Utama (4 Tab Terintegrasi)

### 1. Efisiensi Produk & Principal

* **5 KPI Utama Real-Time:** Total Net Sales, Gross Profit, Gross Margin (%), GMROI (*Annualized Inventory Return*), dan OOS Rate (%).
* **SKU Efficiency Quadrant:** Scatter plot interaktif (Qty Terjual vs Gross Margin %) dengan garis rata-rata dan label 4 kuadran (*Star Products, Margin Builders, Cash Cows, Low Performers*).
* **Top 5 Principal Profit Ranking:** Bar chart kontributor Gross Profit terbesar.
* **ABC-XYZ Action Matrix:** Tabel lengkap seluruh SKU aktif dengan pencarian, pengurutan (*sorting*), filter kelas `ABC-XYZ`, dan rekomendasi bisnis otomatis.

### 2. Efektivitas Promosi

* **Daily Net Sales Trend (Jul – Des 2026):** Grafik perbandingan omzet harian **Promo Event vs Regular** lengkap dengan *reference band* periode promo besar (**JSM, Payday, 11.11, 12.12**).
* **Promo Sales vs Gross Profit per Event:** Visualisasi 12 event promosi untuk mengidentifikasi event profitabel vs *margin dilutive*.
* **Promo Action Scorecard:** Evaluasi diskon %, subsidi principal %, dan rekomendasi (*Scale Up, Maintain, Evaluate, Renegotiate Subsidy*).

### 3. Governance & Master Data

* **Audit ETL Otomatis:** Deteksi baris *orphan SKU* (`SKU-9999`), anomali harga di bawah HPP (`Price < HPP`), dan persentase baris data bersih.
* **Normalisasi Kategori:** Pembersihan variasi spasi & kapitalisasi (`TRIM` + *Proper Case*) dari `master_produk.csv`.
* **Distribusi Klaster Toko:** Perbandingan Net Sales & Gross Profit antar klaster (*Residential, Transit, Urban*).
* **Master Principal & Supplier:** Tabel interaktif 15 principal beserta *Lead Time*, MOQ, Rebate %, dan kontribusi pendapatan.

### 4. Performa Toko & OOS (Stockout Alert)

* **Store Performance Ranking:** Perbandingan Net Sales vs Gross Profit per kode toko (`TOKO-01` s/d `TOKO-10`).
* **OOS Risk Monitor:** Daftar SKU yang paling sering mengalami `stok = 0`, diurutkan dari jumlah kejadian terbanyak beserta penanda prioritas untuk *Hero SKU* (`AX`/`AY`).

### Fitur Pendukung

* **Global Filters:** Sinkronisasi otomatis lintas tab untuk **Kategori**, **Klaster Toko**, dan **Periode (H2 2026)**.
* **Export CSV:** Ekspor tabel aktif (sesuai filter) langsung ke format CSV siap buka di Excel.
* **Responsive Design:** Tampilan ramah *mobile* (HP) dan desktop.

---

## 🛠️ Tech Stack

* **Frontend:** React.js (Vite)
* **Styling:** Tailwind CSS
* **Data Visualization:** Recharts
* **Icons:** Lucide React
* **Data Processing:** Custom lightweight CSV Parser (`fetch()` langsung dari `public/data/*.csv`)
* **Deployment:** Vercel

---

## 📂 Struktur Folder Data (`public/data/`)

Pastikan 4 file CSV berikut berada di dalam folder `public/data/`:

```text
alfamart-dashboard/
├── public/
│   └── data/
│       ├── transaksi_harian.csv
│       ├── master_produk.csv
│       ├── kalender_promo.csv
│       └── master_supplier_principal.csv
├── src/
│   ├── App.jsx
│   └── index.css
├── index.html
├── package.json
└── README.md
```

---

## 🚀 Cara Menjalankan Secara Lokal

1. **Clone repository:**

   ```bash
   git clone https://github.com/mochafifulislam/alfamart-product-analytics.git
   cd alfamart-product-analytics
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

## 💡 Key Business Insight (Contoh Temuan H2 2026)

* **Promo 11.11 (`PRM-09`):** Berhasil mendongkrak *Net Sales* harian secara signifikan di atas hari reguler, namun tercatat **Margin Dilutive (rugi pada Gross Profit)** karena diskon terlalu tinggi (`30%`) tidak diimbangi subsidi principal yang memadai (`6%`).
* **Standarisasi Data:** Proses ETL otomatis memisahkan anomali *orphan SKU* dan *Price < HPP* sehingga metrik KPI tetap akurat untuk pengambilan keputusan manajemen.

---

## 👤 Author

**Moch Afiful Islam**

* GitHub: [@mochafifulislam](https://github.com/mochafifulislam)
* Live App: [alfamart-product-analytics.vercel.app](https://alfamart-product-analytics.vercel.app)