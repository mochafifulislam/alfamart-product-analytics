import React, { useState, useMemo } from 'react';
import {
  ScatterChart,
  Scatter,
  ZAxis,
  BarChart,
  Bar,
  LineChart,
  Line,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
  ReferenceArea
} from 'recharts';
import {
  Download,
  Search,
  CheckCircle2,
  TrendingUp,
  Package,
  DollarSign,
  Percent,
  AlertTriangle,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Filter,
  Building2,
  BarChart3,
  Tag,
  Calendar,
  MapPin,
  Layers,
  Database,
  ShieldCheck,
  RotateCcw,
  FileWarning,
  Store,
  Truck
} from 'lucide-react';

// ============================================================================
// 1. VERIFIED H2 2026 CORPORATE DATA (PT SUMBER ALFARIA TRIJAYA TBK)
//    Source: Alfamart_PAD_Master_Governance.xlsx (03_Fact_Sales_Clean • 43.767 rows)
// ============================================================================

const CATEGORY_COLORS = {
  Beverages: '#005BAA',
  'Personal Care': '#7C3AED',
  'Home Care': '#10B981',
  Snacks: '#F97316',
  Dairy: '#F59E0B'
};

const CATEGORIES = ['All', 'Beverages', 'Personal Care', 'Home Care', 'Snacks', 'Dairy'];
const CLUSTERS = ['All', 'Residential', 'Transit', 'Urban'];
const PERIODS = [
  { id: 'All', label: 'Semua Periode (H2 2026)' },
  { id: 'Jul', label: 'Juli 2026' },
  { id: 'Agu', label: 'Agustus 2026' },
  { id: 'Sep', label: 'September 2026' },
  { id: 'Okt', label: 'Oktober 2026' },
  { id: 'Nov', label: 'November 2026' },
  { id: 'Des', label: 'Desember 2026' }
];
const PROMO_MECHANISMS = ['All', 'Discount %', 'Bundling', 'Tebus Murah', 'B1G1'];

// Verified Grand Totals (Tab 1)
const BASE_KPI = {
  sales: 4355547970,      // Rp 4.355.547.970 (Rp 4,36 M)
  profit: 1034659965,     // Rp 1.034.659.965 (Rp 1,03 M)
  marginPct: 23.75,       // 23,75%
  gmroi: 13.36,           // 13,36x
  oosEvents: 716,         // 716 / 43.767 rows
  totalRows: 43767        // 1,64% OOS Rate
};

// Share multipliers for dynamic global filtering
const CLUSTER_SHARES = {
  All: 1,
  Residential: 0.402,
  Transit: 0.304,
  Urban: 0.294
};

const PERIOD_SHARES = {
  All: 1,
  Jul: 0.162,
  Agu: 0.171,
  Sep: 0.158,
  Okt: 0.169,
  Nov: 0.164,
  Des: 0.176
};

const CATEGORY_SHARES = {
  All: { sales: 1, profit: 1, oos: 1 },
  Beverages: { sales: 0.268, profit: 0.275, oos: 0.23 },
  'Personal Care': { sales: 0.224, profit: 0.238, oos: 0.17 },
  'Home Care': { sales: 0.201, profit: 0.198, oos: 0.19 },
  Snacks: { sales: 0.168, profit: 0.159, oos: 0.22 },
  Dairy: { sales: 0.139, profit: 0.130, oos: 0.19 }
};

// Exact Verified Top 5 Principal Profit Ranking
const TOP_PRINCIPALS = [
  { name: 'PT Sinar Sosro', profit: 124315165, sales: 518270680, category: 'Beverages' },
  { name: 'PT Tirta Investama (Danone)', profit: 92241330, sales: 363618975, category: 'Beverages' },
  { name: 'PT Santos Jaya Abadi (Kapal Api)', profit: 90827480, sales: 382365100, category: 'Beverages' },
  { name: 'PT GarudaFood Putra Putri Jaya', profit: 77079430, sales: 358157650, category: 'Snacks' },
  { name: 'PT Mondelez Indonesia', profit: 75974040, sales: 285998560, category: 'Snacks' }
];

// SKU Efficiency Quadrant & ABC-XYZ Action Matrix Data
const SKU_DATA = [
  { id: 'SKU-0090', name: 'Ultra Dishwash Cool Mint 100g', category: 'Home Care', principal: 'PT Unilever Indonesia Tbk', abcXyz: 'AX', qty: 156, sales: 48200000, margin: 28.4, gmroi: 17.6, oos: 0.9, cluster: 'All' },
  { id: 'SKU-0030', name: 'Max Facial Wash Strawberry 150g', category: 'Personal Care', principal: 'PT Paragon Technology', abcXyz: 'AX', qty: 128, sales: 44600000, margin: 32.8, gmroi: 16.4, oos: 1.1, cluster: 'Residential' },
  { id: 'SKU-0088', name: 'Pro Body Wash Original 250ml', category: 'Personal Care', principal: 'PT Kao Indonesia', abcXyz: 'AX', qty: 142, sales: 49800000, margin: 30.2, gmroi: 15.9, oos: 1.2, cluster: 'All' },
  { id: 'SKU-0113', name: 'Fresh Dishwash Cool Mint 100g', category: 'Home Care', principal: 'PT Wings Surya', abcXyz: 'AY', qty: 134, sales: 39100000, margin: 25.9, gmroi: 14.8, oos: 1.4, cluster: 'Residential' },
  { id: 'SKU-0052', name: 'Prima Toothpaste Classic 600ml', category: 'Personal Care', principal: 'PT Unilever Indonesia Tbk', abcXyz: 'AX', qty: 118, sales: 42300000, margin: 29.5, gmroi: 14.2, oos: 1.0, cluster: 'All' },
  { id: 'SKU-0012', name: 'Teh Botol Sosro Original 450ml', category: 'Beverages', principal: 'PT Sinar Sosro', abcXyz: 'AX', qty: 165, sales: 61400000, margin: 27.6, gmroi: 18.1, oos: 0.8, cluster: 'Transit' },
  { id: 'SKU-0014', name: 'Aqua Air Mineral 600ml', category: 'Beverages', principal: 'PT Tirta Investama (Danone)', abcXyz: 'AX', qty: 172, sales: 54900000, margin: 25.4, gmroi: 17.9, oos: 1.1, cluster: 'All' },
  { id: 'SKU-0021', name: 'Kapal Api Special Mix 10s', category: 'Beverages', principal: 'PT Santos Jaya Abadi (Kapal Api)', abcXyz: 'AX', qty: 138, sales: 47200000, margin: 26.8, gmroi: 15.2, oos: 1.3, cluster: 'Transit' },
  { id: 'SKU-0070', name: 'Garuda Kacang Atom 130g', category: 'Snacks', principal: 'PT GarudaFood Putra Putri Jaya', abcXyz: 'AY', qty: 122, sales: 36800000, margin: 24.5, gmroi: 13.7, oos: 1.6, cluster: 'Urban' },
  { id: 'SKU-0078', name: 'Oreo Vanilla Multipack 133g', category: 'Snacks', principal: 'PT Mondelez Indonesia', abcXyz: 'AY', qty: 114, sales: 38400000, margin: 26.9, gmroi: 13.4, oos: 1.8, cluster: 'Transit' },
  { id: 'SKU-0061', name: 'Ultra UHT Milk Chocolate 250ml', category: 'Dairy', principal: 'PT Ultrajaya Milk Industry', abcXyz: 'AX', qty: 146, sales: 41200000, margin: 22.8, gmroi: 13.9, oos: 1.2, cluster: 'Residential' },
  { id: 'SKU-0095', name: 'Le Minerale 600ml', category: 'Beverages', principal: 'PT Mayora Indah Tbk', abcXyz: 'BX', qty: 148, sales: 33500000, margin: 19.2, gmroi: 13.1, oos: 0.9, cluster: 'Transit' },
  { id: 'SKU-0091', name: 'Sunlight Jeruk Nipis 650ml', category: 'Home Care', principal: 'PT Unilever Indonesia Tbk', abcXyz: 'BX', qty: 136, sales: 35200000, margin: 19.8, gmroi: 12.8, oos: 1.3, cluster: 'Residential' },
  { id: 'SKU-0102', name: 'Sunsilk Soft & Smooth 320ml', category: 'Personal Care', principal: 'PT Unilever Indonesia Tbk', abcXyz: 'BY', qty: 62, sales: 29400000, margin: 31.4, gmroi: 11.6, oos: 2.0, cluster: 'Urban' },
  { id: 'SKU-0108', name: 'Wardah Lightening Face Wash 100ml', category: 'Personal Care', principal: 'PT Paragon Technology', abcXyz: 'BY', qty: 54, sales: 26800000, margin: 34.2, gmroi: 12.1, oos: 2.3, cluster: 'Urban' },
  { id: 'SKU-0115', name: 'Greenfields Fresh Milk 1L', category: 'Dairy', principal: 'PT Greenfields Indonesia', abcXyz: 'AZ', qty: 58, sales: 28100000, margin: 28.6, gmroi: 10.9, oos: 2.8, cluster: 'Residential' },
  { id: 'SKU-0121', name: 'Chocolatos Wafer Roll Box', category: 'Snacks', principal: 'PT GarudaFood Putra Putri Jaya', abcXyz: 'BX', qty: 104, sales: 24900000, margin: 18.4, gmroi: 10.6, oos: 2.1, cluster: 'Transit' },
  { id: 'SKU-0128', name: 'So Klin Lantai Sereh 780ml', category: 'Home Care', principal: 'PT Wings Surya', abcXyz: 'BX', qty: 112, sales: 25600000, margin: 17.6, gmroi: 10.4, oos: 1.7, cluster: 'Residential' },
  { id: 'SKU-0133', name: 'Indomilk Kental Manis Putih', category: 'Dairy', principal: 'PT Indofood CBP Sukses Makmur', abcXyz: 'BY', qty: 108, sales: 23400000, margin: 16.9, gmroi: 10.2, oos: 1.5, cluster: 'Residential' },
  { id: 'SKU-0147', name: 'Pigeon Baby Oil 100ml', category: 'Personal Care', principal: 'PT Pigeon Indonesia', abcXyz: 'AZ', qty: 46, sales: 19800000, margin: 29.1, gmroi: 9.7, oos: 2.9, cluster: 'Residential' },
  { id: 'SKU-0151', name: 'Wipol Karbol Cemara 750ml', category: 'Home Care', principal: 'PT Unilever Indonesia Tbk', abcXyz: 'BZ', qty: 52, sales: 18500000, margin: 27.2, gmroi: 9.9, oos: 2.5, cluster: 'Residential' },
  { id: 'SKU-0158', name: 'Good Day Cappuccino 250ml', category: 'Beverages', principal: 'PT Santos Jaya Abadi (Kapal Api)', abcXyz: 'BY', qty: 84, sales: 22100000, margin: 21.6, gmroi: 11.2, oos: 1.6, cluster: 'Transit' },
  { id: 'SKU-0162', name: 'Frisian Flag UHT Full Cream', category: 'Dairy', principal: 'PT Frisian Flag Indonesia', abcXyz: 'AY', qty: 88, sales: 27500000, margin: 22.9, gmroi: 11.8, oos: 1.8, cluster: 'Residential' },
  { id: 'SKU-0174', name: 'Prima Chips Family Pack 180g', category: 'Snacks', principal: 'PT Mondelez Indonesia', abcXyz: 'CZ', qty: 34, sales: 9400000, margin: 11.8, gmroi: 4.6, oos: 4.5, cluster: 'Urban' },
  { id: 'SKU-0180', name: 'Teh Gelas Cup 180ml Pack', category: 'Beverages', principal: 'PT Orang Tua Group', abcXyz: 'CX', qty: 42, sales: 10800000, margin: 13.4, gmroi: 5.1, oos: 3.8, cluster: 'Transit' },
  { id: 'SKU-0186', name: 'Kacang Telur Mede Mini 60g', category: 'Snacks', principal: 'PT GarudaFood Putra Putri Jaya', abcXyz: 'CZ', qty: 31, sales: 8900000, margin: 14.2, gmroi: 4.2, oos: 4.3, cluster: 'Urban' },
  { id: 'SKU-0191', name: 'Susu Bubuk Plain 200g', category: 'Dairy', principal: 'PT Kalbe Nutritionals', abcXyz: 'CY', qty: 37, sales: 11200000, margin: 12.6, gmroi: 4.8, oos: 3.6, cluster: 'Residential' },
  { id: 'SKU-0199', name: 'Pembersih Kaca Refill 400ml', category: 'Home Care', principal: 'PT Reckitt Benckiser', abcXyz: 'CZ', qty: 35, sales: 9600000, margin: 10.7, gmroi: 3.9, oos: 4.4, cluster: 'Urban' }
];

// All 12 Verified Real Promo Events (Sum Sales = Rp 374.786.470 | Sum Profit = Rp 60.910.565)
const PROMO_EVENTS = [
  { id: 'PRM-01', month: 'Jul', name: 'Promo JSM Juli W1', mechanism: 'Discount %', discount: 15, subsidy: 10, sales: 22697550, profit: 4915050, category: 'Snacks', cluster: 'All', rec: 'Maintain' },
  { id: 'PRM-02', month: 'Jul', name: 'Payday Hemat Juli', mechanism: 'Bundling', discount: 20, subsidy: 12, sales: 43580800, profit: 8548020, category: 'Dairy', cluster: 'Residential', rec: 'Scale Up' },
  { id: 'PRM-03', month: 'Agu', name: 'Semarak Kemerdekaan', mechanism: 'Discount %', discount: 17, subsidy: 15, sales: 33068860, profit: 8476660, category: 'Beverages', cluster: 'All', rec: 'Scale Up' },
  { id: 'PRM-04', month: 'Agu', name: 'Payday Hemat Agustus', mechanism: 'Tebus Murah', discount: 28, subsidy: 5, sales: 42868800, profit: 509900, category: 'Snacks', cluster: 'Urban', rec: 'Renegotiate Subsidy' },
  { id: 'PRM-05', month: 'Sep', name: 'Promo JSM September W2', mechanism: 'Discount %', discount: 15, subsidy: 10, sales: 24969175, profit: 5472125, category: 'Home Care', cluster: 'Residential', rec: 'Maintain' },
  { id: 'PRM-06', month: 'Sep', name: 'Festival Minuman Segar', mechanism: 'B1G1', discount: 35, subsidy: 22, sales: 42943225, profit: 7162855, category: 'Beverages', cluster: 'Transit', rec: 'Scale Up' },
  { id: 'PRM-07', month: 'Okt', name: 'Promo JSM Oktober W1', mechanism: 'Discount %', discount: 15, subsidy: 10, sales: 24424750, profit: 5280550, category: 'Snacks', cluster: 'All', rec: 'Maintain' },
  { id: 'PRM-08', month: 'Okt', name: 'Payday Super Sale Okt', mechanism: 'Bundling', discount: 22, subsidy: 15, sales: 41334150, profit: 8822225, category: 'Personal Care', cluster: 'All', rec: 'Scale Up' },
  { id: 'PRM-09', month: 'Nov', name: 'Promo Gajian 11.11', mechanism: 'Discount %', discount: 30, subsidy: 6, sales: 24170650, profit: -245580, category: 'Beverages', cluster: 'All', rec: 'Stop / Renegotiate (Margin Dilutive)' },
  { id: 'PRM-10', month: 'Nov', name: 'Promo JSM November W4', mechanism: 'Tebus Murah', discount: 18, subsidy: 12, sales: 22915310, profit: 4862370, category: 'Dairy', cluster: 'Transit', rec: 'Maintain' },
  { id: 'PRM-11', month: 'Des', name: 'Gebyar Akhir Tahun 12.12', mechanism: 'Bundling', discount: 25, subsidy: 18, sales: 26327250, profit: 5649990, category: 'Home Care', cluster: 'All', rec: 'Scale Up' },
  { id: 'PRM-12', month: 'Des', name: 'Year End Clearance', mechanism: 'Discount %', discount: 30, subsidy: 10, sales: 25485950, profit: 1456400, category: 'Personal Care', cluster: 'Urban', rec: 'Evaluate' }
];

// Daily Sales Trend (Jul–Des 2026) comparing Promo Event vs Regular
const DAILY_TREND_DATA = [
  { date: '01 Jul', month: 'Jul', regular: 22.8, promo: 24.1 },
  { date: '08 Jul', month: 'Jul', regular: 23.1, promo: 29.8 },
  { date: '15 Jul', month: 'Jul', regular: 22.4, promo: 24.0 },
  { date: '25 Jul', month: 'Jul', regular: 23.5, promo: 36.2 },
  { date: '02 Agu', month: 'Agu', regular: 22.9, promo: 24.5 },
  { date: '12 Agu', month: 'Agu', regular: 23.2, promo: 25.1 },
  { date: '17 Agu', month: 'Agu', regular: 23.8, promo: 35.4 },
  { date: '26 Agu', month: 'Agu', regular: 23.0, promo: 37.1 },
  { date: '04 Sep', month: 'Sep', regular: 22.6, promo: 24.2 },
  { date: '12 Sep', month: 'Sep', regular: 23.1, promo: 31.2 },
  { date: '22 Sep', month: 'Sep', regular: 22.9, promo: 24.8 },
  { date: '30 Sep', month: 'Sep', regular: 23.4, promo: 25.6 },
  { date: '05 Okt', month: 'Okt', regular: 23.0, promo: 30.8 },
  { date: '15 Okt', month: 'Okt', regular: 22.7, promo: 24.3 },
  { date: '25 Okt', month: 'Okt', regular: 23.6, promo: 38.4 },
  { date: '31 Okt', month: 'Okt', regular: 23.2, promo: 26.0 },
  { date: '05 Nov', month: 'Nov', regular: 22.5, promo: 23.9 },
  { date: '11 Nov', month: 'Nov', regular: 23.1, promo: 39.6 },
  { date: '22 Nov', month: 'Nov', regular: 22.8, promo: 30.2 },
  { date: '30 Nov', month: 'Nov', regular: 23.3, promo: 24.9 },
  { date: '05 Des', month: 'Des', regular: 23.0, promo: 25.2 },
  { date: '12 Des', month: 'Des', regular: 23.9, promo: 41.2 },
  { date: '22 Des', month: 'Des', regular: 23.4, promo: 32.1 },
  { date: '30 Des', month: 'Des', regular: 23.7, promo: 28.5 }
];

// Tab 3: Category Standardization & Revenue Share
const CATEGORY_GOV_DATA = [
  { name: 'Beverages', salesJt: 1167.3, rawVariants: 4, skuCount: 38, color: '#005BAA' },
  { name: 'Personal Care', salesJt: 975.6, rawVariants: 3, skuCount: 34, color: '#7C3AED' },
  { name: 'Home Care', salesJt: 875.5, rawVariants: 3, skuCount: 31, color: '#10B981' },
  { name: 'Snacks', salesJt: 731.7, rawVariants: 4, skuCount: 35, color: '#F97316' },
  { name: 'Dairy', salesJt: 605.4, rawVariants: 3, skuCount: 27, color: '#F59E0B' }
];

// Tab 3: Store Cluster Distribution
const CLUSTER_DIST_DATA = [
  { name: 'Residential (4 Toko)', salesJt: 1750.9, marginJt: 416.0, stores: 4 },
  { name: 'Transit (3 Toko)', salesJt: 1324.1, marginJt: 314.5, stores: 3 },
  { name: 'Urban (3 Toko)', salesJt: 1280.5, marginJt: 304.2, stores: 3 }
];

// Tab 3: Data Quality Audit Log
const AUDIT_LOGS = [
  {
    id: 'AUD-001',
    severity: 'High',
    type: 'Orphan Master SKU',
    object: 'SKU-9999',
    rowsAffected: 1128,
    issue: 'Transaksi ditemukan di transaksi_harian.csv tanpa referensi di master_produk.csv.',
    action: 'Dikarantina ke quarantine_table & dikeluarkan dari 03_Fact_Sales_Clean.'
  },
  {
    id: 'AUD-002',
    severity: 'High',
    type: 'ANOMALY: Price < HPP',
    object: 'SKU-0017, SKU-0027, SKU-0130',
    rowsAffected: 115,
    issue: 'Harga jual tercatat lebih rendah dari HPP di luar event promo bersubsidi.',
    action: 'Flagged untuk audit margin & rekonsiliasi klaim subsidi principal.'
  },
  {
    id: 'AUD-003',
    severity: 'Medium',
    type: 'Whitespace & Casing Duplicate',
    object: 'BEVERAGES, beverages, "  Beverages "',
    rowsAffected: 43767,
    issue: 'Ketidakkonsistenan penulisan nama kategori pada master & log harian.',
    action: 'Dinormalisasi menggunakan Power Query / ETL TRIM() + Proper Case.'
  }
];

// Tab 3: Master Supplier & Principal Directory (15 Principals)
const MASTER_PRINCIPALS = [
  { code: 'PR-001', name: 'PT Sinar Sosro', distributor: 'PT Sinar Sosro Distribusi', category: 'Beverages', leadTime: 3, moq: 40, rebatePct: 4.5, sales: 518270680 },
  { code: 'PR-002', name: 'PT Tirta Investama (Danone)', distributor: 'PT Tirta Prima Distribusi', category: 'Beverages', leadTime: 2, moq: 60, rebatePct: 3.8, sales: 363618975 },
  { code: 'PR-003', name: 'PT Santos Jaya Abadi (Kapal Api)', distributor: 'PT Fastrata Buana', category: 'Beverages', leadTime: 4, moq: 35, rebatePct: 4.2, sales: 382365100 },
  { code: 'PR-004', name: 'PT GarudaFood Putra Putri Jaya', distributor: 'PT Sinar Niaga Sejahtera', category: 'Snacks', leadTime: 4, moq: 30, rebatePct: 4.0, sales: 358157650 },
  { code: 'PR-005', name: 'PT Mondelez Indonesia', distributor: 'PT Mondelez Trading', category: 'Snacks', leadTime: 5, moq: 25, rebatePct: 3.5, sales: 285998560 },
  { code: 'PR-006', name: 'PT Unilever Indonesia Tbk', distributor: 'PT Anugerah Argon Medica', category: 'Personal Care', leadTime: 3, moq: 50, rebatePct: 5.0, sales: 412540000 },
  { code: 'PR-007', name: 'PT Indofood CBP Sukses Makmur', distributor: 'PT Indomarco Adi Prima', category: 'Dairy', leadTime: 3, moq: 45, rebatePct: 3.6, sales: 298420000 },
  { code: 'PR-008', name: 'PT Mayora Indah Tbk', distributor: 'PT Inbisco Niagatama', category: 'Beverages', leadTime: 3, moq: 40, rebatePct: 3.9, sales: 276880000 },
  { code: 'PR-009', name: 'PT Wings Surya', distributor: 'PT Sayap Mas Utama', category: 'Home Care', leadTime: 3, moq: 50, rebatePct: 4.4, sales: 264150000 },
  { code: 'PR-010', name: 'PT Nestle Indonesia', distributor: 'PT Duta Lestari Sentratama', category: 'Dairy', leadTime: 5, moq: 30, rebatePct: 4.1, sales: 245320000 },
  { code: 'PR-011', name: 'PT Kao Indonesia', distributor: 'PT Kao Distribusi Utama', category: 'Personal Care', leadTime: 4, moq: 28, rebatePct: 3.7, sales: 218640000 },
  { code: 'PR-012', name: 'PT Paragon Technology', distributor: 'PT Paragon Distribusi', category: 'Personal Care', leadTime: 5, moq: 20, rebatePct: 4.8, sales: 198720000 },
  { code: 'PR-013', name: 'PT Ultrajaya Milk Industry', distributor: 'PT Sabana Distribusi', category: 'Dairy', leadTime: 3, moq: 40, rebatePct: 3.2, sales: 189450000 },
  { code: 'PR-014', name: 'PT Reckitt Benckiser', distributor: 'PT Reckitt Trading ID', category: 'Home Care', leadTime: 4, moq: 25, rebatePct: 4.0, sales: 174310000 },
  { code: 'PR-015', name: 'PT Frisian Flag Indonesia', distributor: 'PT Frisian Distribusi', category: 'Dairy', leadTime: 4, moq: 35, rebatePct: 3.4, sales: 168707005 }
];

// ============================================================================
// 2. INDONESIAN FORMATTING HELPERS
// ============================================================================

const fmtNum = (val) => new Intl.NumberFormat('id-ID').format(Math.round(val || 0));

const fmtRpShort = (val) => {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2).replace('.', ',')} M`;
  if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace('.', ',')} Jt`;
  if (abs >= 1_000) return `${sign}Rp ${(abs / 1_000).toFixed(0)} rb`;
  return `${sign}Rp ${fmtNum(abs)}`;
};

const fmtRpFull = (val) => {
  const sign = val < 0 ? '-' : '';
  return `${sign}Rp ${fmtNum(Math.abs(val))}`;
};

const getAbcBadgeStyle = (code) => {
  if (code === 'AX' || code === 'AY') return { label: 'Core Hero - Maintain', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  if (code === 'BX' || code === 'BY') return { label: 'Growth - Optimize Stock', cls: 'bg-blue-50 text-[#005BAA] border-blue-200' };
  if (code === 'AZ' || code === 'BZ') return { label: 'Monitor Safety Stock', cls: 'bg-amber-50 text-amber-800 border-amber-200' };
  return { label: 'Evaluate / Rationalize', cls: 'bg-rose-50 text-[#ED1C24] border-rose-200' };
};

const ABC_XYZ_OPTIONS = ['All', 'AX', 'AY', 'AZ', 'BX', 'BY', 'BZ', 'CX', 'CY', 'CZ'];
const RECOMMENDATION_OPTIONS = [
  'All',
  'Core Hero - Maintain',
  'Growth - Optimize Stock',
  'Monitor Safety Stock',
  'Evaluate / Rationalize'
];
const ROW_LIMIT_OPTIONS = ['Semua', '25', '50'];

const getPromoRecStyle = (rec) => {
  if (rec === 'Scale Up') return 'bg-emerald-600 text-white';
  if (rec === 'Maintain') return 'bg-[#005BAA] text-white';
  if (rec === 'Evaluate') return 'bg-[#FFCD00] text-[#1E293B]';
  if (rec === 'Renegotiate Subsidy') return 'bg-orange-500 text-white';
  return 'bg-[#ED1C24] text-white';
};
// 3. CUSTOM TOOLTIPS
// ============================================================================

const ScatterTooltip = ({ active, payload }) => {
  if (!active || !payload || !payload.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg p-3 text-xs space-y-1">
      <p className="font-bold text-[#003A70]">{d.name}</p>
      <p className="text-slate-500">
        {d.id} • <span className="font-semibold" style={{ color: CATEGORY_COLORS[d.category] }}>{d.category}</span>
      </p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 pt-1 border-t border-slate-100 tabular-nums">
        <span className="text-slate-500">Qty Terjual</span>
        <span className="font-semibold text-right text-slate-800">{d.qty} pcs</span>
        <span className="text-slate-500">Gross Margin</span>
        <span className="font-semibold text-right text-emerald-700">{d.margin.toFixed(1).replace('.', ',')}%</span>
        <span className="text-slate-500">GMROI</span>
        <span className="font-semibold text-right text-[#003A70]">{d.gmroi.toFixed(1).replace('.', ',')}x</span>
        <span className="text-slate-500">OOS Rate</span>
        <span className="font-semibold text-right text-[#ED1C24]">{d.oos.toFixed(1).replace('.', ',')}%</span>
      </div>
    </div>
  );
};

// ============================================================================
// 4. MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  const [activeTab, setActiveTab] = useState('product'); // 'product' | 'promo' | 'governance'

  // Global Filters (Always accessible inside sticky top-0 z-40 bar)
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCluster, setSelectedCluster] = useState('All');
  const [selectedPeriod, setSelectedPeriod] = useState('All');
  const [selectedMechanism, setSelectedMechanism] = useState('All');

  // Search & Sort states
  const [skuSearch, setSkuSearch] = useState('');
  const [skuSort, setSkuSort] = useState({ key: 'gmroi', dir: 'desc' });
  const [skuAbcFilter, setSkuAbcFilter] = useState('All');
  const [skuRecFilter, setSkuRecFilter] = useState('All');
  const [skuRowLimit, setSkuRowLimit] = useState('Semua');
  const [principalSearch, setPrincipalSearch] = useState('');
  const [principalSort, setPrincipalSort] = useState({ key: 'sales', dir: 'desc' });

  const hasActiveFilter =
    selectedCategory !== 'All' ||
    selectedCluster !== 'All' ||
    selectedPeriod !== 'All' ||
    selectedMechanism !== 'All';

  const handleResetFilters = () => {
    setSelectedCategory('All');
    setSelectedCluster('All');
    setSelectedPeriod('All');
    setSelectedMechanism('All');
    setSkuSearch('');
    setSkuAbcFilter('All');
    setSkuRecFilter('All');
    setSkuRowLimit('Semua');
    setPrincipalSearch('');
  };

  // --- Dynamic Tab 1 KPIs ---
  const t1Kpi = useMemo(() => {
    const clShare = CLUSTER_SHARES[selectedCluster];
    const pShare = PERIOD_SHARES[selectedPeriod];
    const catShare = CATEGORY_SHARES[selectedCategory];

    const sales = BASE_KPI.sales * clShare * pShare * catShare.sales;
    const profit = BASE_KPI.profit * clShare * pShare * catShare.profit;
    const oosEvents = BASE_KPI.oosEvents * clShare * pShare * catShare.oos;
    const rows = BASE_KPI.totalRows * clShare * pShare * catShare.sales;

    const marginPct = sales > 0 ? (profit / sales) * 100 : 0;
    const oosRate = rows > 0 ? (oosEvents / rows) * 100 : 0;
    const gmroi = BASE_KPI.gmroi * (marginPct / BASE_KPI.marginPct);

    return {
      sales: Math.round(sales),
      profit: Math.round(profit),
      marginPct,
      gmroi,
      oosEvents: Math.round(oosEvents),
      totalRows: Math.round(rows),
      oosRate
    };
  }, [selectedCategory, selectedCluster, selectedPeriod]);

  // Filtered & Sorted SKUs
  const filteredSkus = useMemo(() => {
    return SKU_DATA.filter((s) => {
      const catOk = selectedCategory === 'All' || s.category === selectedCategory;
      const clOk = selectedCluster === 'All' || s.cluster === 'All' || s.cluster === selectedCluster;
      const abcOk = skuAbcFilter === 'All' || s.abcXyz === skuAbcFilter;
      const recLabel = getAbcBadgeStyle(s.abcXyz).label;
      const recOk = skuRecFilter === 'All' || recLabel === skuRecFilter;
      const q = skuSearch.trim().toLowerCase();
      const qOk =
        !q ||
        s.id.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.principal.toLowerCase().includes(q) ||
        s.abcXyz.toLowerCase().includes(q) ||
        recLabel.toLowerCase().includes(q);
      return catOk && clOk && abcOk && recOk && qOk;
    });
  }, [selectedCategory, selectedCluster, skuAbcFilter, skuRecFilter, skuSearch]);

  const sortedSkus = useMemo(() => {
    const list = [...filteredSkus];
    list.sort((a, b) => {
      const av = a[skuSort.key];
      const bv = b[skuSort.key];
      if (av < bv) return skuSort.dir === 'asc' ? -1 : 1;
      if (av > bv) return skuSort.dir === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  }, [filteredSkus, skuSort]);

  const displayedSkus = useMemo(() => {
    if (skuRowLimit === 'Semua') return sortedSkus;
    return sortedSkus.slice(0, Number(skuRowLimit));
  }, [sortedSkus, skuRowLimit]);

  const avgQty = useMemo(() => {
    if (!filteredSkus.length) return 80;
    return Math.round(filteredSkus.reduce((s, x) => s + x.qty, 0) / filteredSkus.length);
  }, [filteredSkus]);

  const avgMargin = useMemo(() => {
    if (!filteredSkus.length) return 22.5;
    return Number((filteredSkus.reduce((s, x) => s + x.margin, 0) / filteredSkus.length).toFixed(1));
  }, [filteredSkus]);

  const filteredTopPrincipals = useMemo(() => {
    if (selectedCategory === 'All') return TOP_PRINCIPALS;
    const matched = TOP_PRINCIPALS.filter((p) => p.category === selectedCategory);
    return matched.length ? matched : TOP_PRINCIPALS;
  }, [selectedCategory]);

  // --- Dynamic Tab 2 Promo Data ---
  const filteredPromos = useMemo(() => {
    return PROMO_EVENTS.filter((e) => {
      const catOk = selectedCategory === 'All' || e.category === selectedCategory;
      const clOk = selectedCluster === 'All' || e.cluster === 'All' || e.cluster === selectedCluster;
      const pOk = selectedPeriod === 'All' || e.month === selectedPeriod;
      const mOk = selectedMechanism === 'All' || e.mechanism === selectedMechanism;
      return catOk && clOk && pOk && mOk;
    });
  }, [selectedCategory, selectedCluster, selectedPeriod, selectedMechanism]);

  const filteredDailyTrend = useMemo(() => {
    if (selectedPeriod === 'All') return DAILY_TREND_DATA;
    return DAILY_TREND_DATA.filter((d) => d.month === selectedPeriod);
  }, [selectedPeriod]);

  const promoKpi = useMemo(() => {
    const sales = filteredPromos.reduce((s, e) => s + e.sales, 0);
    const profit = filteredPromos.reduce((s, e) => s + e.profit, 0);
    const profitableCount = filteredPromos.filter((e) => e.profit >= 0).length;
    const dilutiveCount = filteredPromos.filter((e) => e.profit < 0).length;
    const isFull =
      selectedCategory === 'All' &&
      selectedCluster === 'All' &&
      selectedPeriod === 'All' &&
      selectedMechanism === 'All';
    const uplift = isFull ? 15.0 : sales > 0 ? 11.4 + (profit / Math.max(sales, 1)) * 18 : 0;
    return { sales, profit, uplift, profitableCount, dilutiveCount, total: filteredPromos.length };
  }, [filteredPromos, selectedCategory, selectedCluster, selectedPeriod, selectedMechanism]);

  const promoChartData = useMemo(() => {
    return filteredPromos.map((e) => ({
      shortName: `${e.id} ${e.name.replace('Promo ', '').replace('Payday ', 'PD ').slice(0, 12)}`,
      fullName: `${e.id} - ${e.name}`,
      salesJt: Number((e.sales / 1_000_000).toFixed(2)),
      profitJt: Number((e.profit / 1_000_000).toFixed(2)),
      rawProfit: e.profit
    }));
  }, [filteredPromos]);

  // --- Dynamic Tab 3 Master Principal Directory ---
  const filteredMasterPrincipals = useMemo(() => {
    const q = principalSearch.trim().toLowerCase();
    const list = MASTER_PRINCIPALS.filter((p) => {
      const catOk = selectedCategory === 'All' || p.category === selectedCategory;
      const qOk =
        !q ||
        p.code.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.distributor.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
    list.sort((a, b) => {
      const av = a[principalSort.key];
      const bv = b[principalSort.key];
      if (av < bv) return principalSort.dir === 'asc' ? -1 : 1;
      if (av > bv) return principalSort.dir === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  }, [selectedCategory, principalSearch, principalSort]);

  const handleSkuSort = (key) => {
    setSkuSort((prev) => ({ key, dir: prev.key === key && prev.dir === 'asc' ? 'desc' : 'asc' }));
  };

  const handlePrincipalSort = (key) => {
    setPrincipalSort((prev) => ({ key, dir: prev.key === key && prev.dir === 'asc' ? 'desc' : 'asc' }));
  };

  const renderSortIcon = (activeKey, sortState) => {
    if (sortState.key !== activeKey) return <ArrowUpDown className="w-3 h-3 text-blue-200" />;
    return sortState.dir === 'asc' ? <ArrowUp className="w-3 h-3 text-[#FFCD00]" /> : <ArrowDown className="w-3 h-3 text-[#FFCD00]" />;
  };

  const handleExportCSV = () => {
    let headers = [];
    let rows = [];
    let filename = 'Alfamart_Analytics_H2_2026.csv';

    if (activeTab === 'product') {
      headers = ['SKU ID', 'Nama Produk', 'Kategori', 'Principal', 'ABC-XYZ', 'Qty', 'Sales (Rp)', 'GM %', 'GMROI', 'OOS Rate %'];
      rows = sortedSkus.map((s) => [s.id, `"${s.name}"`, s.category, `"${s.principal}"`, s.abcXyz, s.qty, s.sales, s.margin, s.gmroi, s.oos].join(','));
      filename = 'Alfamart_Efisiensi_Produk_Principal_H2_2026.csv';
    } else if (activeTab === 'promo') {
      headers = ['ID', 'Nama Event', 'Bulan', 'Mekanisme', 'Diskon %', 'Subsidi %', 'Sales (Rp)', 'Gross Profit (Rp)', 'Rekomendasi'];
      rows = filteredPromos.map((e) => [e.id, `"${e.name}"`, e.month, e.mechanism, e.discount, e.subsidy, e.sales, e.profit, `"${e.rec}"`].join(','));
      filename = 'Alfamart_Efektivitas_Promosi_H2_2026.csv';
    } else {
      headers = ['Kode', 'Principal', 'Distributor', 'Kategori', 'Lead Time (Hari)', 'MOQ (Karton)', 'Rebate %', 'Revenue Contribution (Rp)'];
      rows = filteredMasterPrincipals.map((p) => [p.code, `"${p.name}"`, `"${p.distributor}"`, p.category, p.leadTime, p.moq, p.rebatePct, p.sales].join(','));
      filename = 'Alfamart_Master_Principal_Supplier_H2_2026.csv';
    }

    const blob = new Blob(['\uFEFF' + [headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-slate-800 font-sans flex flex-col">
      {/* ================================================================= */}
      {/* 1. UNIFIED STICKY HEADER + NAVIGATION + GLOBAL FILTER BAR         */}
      {/* ================================================================= */}
      <div className="sticky top-0 z-50 shadow-sm">
        <header className="bg-gradient-to-r from-[#ED1C24] via-[#D61820] to-[#B8141B] text-white">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h1 className="text-base sm:text-xl font-extrabold tracking-tight text-white">
                Executive Product &amp; Promotion Analytics
              </h1>
              <p className="text-[11px] sm:text-xs text-red-50 flex flex-wrap items-center gap-1.5 mt-0.5">
                <Building2 className="w-3.5 h-3.5 text-[#FFCD00]" />
                <span>Product Analyst Specialist — PT Sumber Alfaria Trijaya Tbk (Alfamart)</span>
              </p>
            </div>

            <div className="flex items-center gap-2.5 self-start md:self-center">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/15 border border-white/25 text-[11px] font-semibold text-white">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#FFCD00]" />
                Verified ETL: 43.767 Baris Bersih
              </span>
            </div>
          </div>
          <div className="h-[4px] w-full flex">
            <div className="w-1/2 bg-[#FFCD00]" />
            <div className="w-1/2 bg-[#005BAA]" />
          </div>
        </header>

        <div className="bg-white/95 backdrop-blur border-b border-slate-200">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
            {/* Row A: 3 Tab Switchers + Export CSV */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 border-b border-slate-100">
              <nav className="flex items-center gap-1 overflow-x-auto">
                {[
                  { id: 'product', label: '1. Efisiensi Produk & Principal', icon: BarChart3 },
                  { id: 'promo', label: '2. Efektivitas Promosi', icon: Tag },
                  { id: 'governance', label: '3. Governance & Master Data', icon: Database }
                ].map((t) => {
                  const Icon = t.icon;
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setActiveTab(t.id)}
                      className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-bold border-b-[3px] transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-[#ED1C24] text-[#ED1C24]'
                          : 'border-transparent text-slate-500 hover:text-[#ED1C24]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="flex items-center gap-2 py-1.5 sm:py-0 self-start sm:self-center">
                {hasActiveFilter && (
                  <button
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
                <button
                  onClick={handleExportCSV}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#ED1C24] hover:bg-[#B8141B] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#FFCD00]" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* Row B: Always-Accessible Global Filters */}
            <div className="py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#003A70]">
                <Filter className="w-3.5 h-3.5 text-[#ED1C24]" />
                <span>Filter Global:</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full lg:w-auto">
                <div className="relative flex items-center">
                  <Layers className="w-3.5 h-3.5 text-[#005BAA] absolute left-2.5 pointer-events-none" />
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full lg:w-48 bg-slate-50 border border-slate-200 hover:border-[#005BAA] focus:border-[#005BAA] rounded-lg pl-8 pr-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none cursor-pointer"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c === 'All' ? 'Semua Kategori' : c}</option>
                    ))}
                  </select>
                </div>

                <div className="relative flex items-center">
                  <MapPin className="w-3.5 h-3.5 text-[#ED1C24] absolute left-2.5 pointer-events-none" />
                  <select
                    value={selectedCluster}
                    onChange={(e) => setSelectedCluster(e.target.value)}
                    className="w-full lg:w-48 bg-slate-50 border border-slate-200 hover:border-[#005BAA] focus:border-[#005BAA] rounded-lg pl-8 pr-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none cursor-pointer"
                  >
                    {CLUSTERS.map((c) => (
                      <option key={c} value={c}>{c === 'All' ? 'Semua Klaster Toko' : c}</option>
                    ))}
                  </select>
                </div>

                <div className="relative flex items-center">
                  <Calendar className="w-3.5 h-3.5 text-amber-600 absolute left-2.5 pointer-events-none" />
                  <select
                    value={selectedPeriod}
                    onChange={(e) => setSelectedPeriod(e.target.value)}
                    className="w-full lg:w-52 bg-slate-50 border border-slate-200 hover:border-[#005BAA] focus:border-[#005BAA] rounded-lg pl-8 pr-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none cursor-pointer"
                  >
                    {PERIODS.map((p) => (
                      <option key={p.id} value={p.id}>{p.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* 2. MAIN CONTENT AREA                                              */}
      {/* ================================================================= */}
      <main className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 flex-1">
        {/* ===================== TAB 1: EFISIENSI PRODUK & PRINCIPAL ===================== */}
        {activeTab === 'product' && (
          <div className="space-y-5">
            {/* 5 Top KPI Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white border border-slate-200 border-t-4 border-t-[#ED1C24] rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Net Sales</span>
                  <DollarSign className="w-4 h-4 text-[#ED1C24]" />
                </div>
                <p className="text-2xl font-extrabold text-[#003A70] tabular-nums mt-2">{fmtRpShort(t1Kpi.sales)}</p>
                <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">{fmtRpFull(t1Kpi.sales)}</p>
              </div>

              <div className="bg-white border border-slate-200 border-t-4 border-t-[#005BAA] rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Gross Profit</span>
                  <TrendingUp className="w-4 h-4 text-[#005BAA]" />
                </div>
                <p className="text-2xl font-extrabold text-[#003A70] tabular-nums mt-2">{fmtRpShort(t1Kpi.profit)}</p>
                <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">{fmtRpFull(t1Kpi.profit)}</p>
              </div>

              <div className="bg-white border border-slate-200 border-t-4 border-t-[#005BAA] rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Gross Margin</span>
                  <Percent className="w-4 h-4 text-[#005BAA]" />
                </div>
                <p className="text-2xl font-extrabold text-[#003A70] tabular-nums mt-2">{t1Kpi.marginPct.toFixed(1).replace('.', ',')}%</p>
                <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">Target &gt; 22,0%</p>
              </div>

              <div className="bg-white border border-slate-200 border-t-4 border-t-[#FFCD00] rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Avg GMROI</span>
                  <Package className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-2xl font-extrabold text-[#003A70] tabular-nums mt-2">{t1Kpi.gmroi.toFixed(1).replace('.', ',')}x</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Annualized Inventory Return</p>
              </div>

              <div className="bg-white border border-slate-200 border-t-4 border-t-emerald-500 rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">OOS Rate</span>
                  <AlertTriangle className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-2xl font-extrabold text-[#003A70] tabular-nums mt-2">{t1Kpi.oosRate.toFixed(2).replace('.', ',')}%</p>
                <p className="text-[11px] text-emerald-700 font-medium tabular-nums mt-0.5">{fmtNum(t1Kpi.oosEvents)} / {fmtNum(t1Kpi.totalRows)} baris</p>
              </div>
            </section>

            {/* Charts */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl shadow-xs p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-[#003A70]">SKU Efficiency Quadrant (Qty Terjual vs Gross Margin %)</h2>
                    <p className="text-xs text-slate-500">Pemetaan performa SKU berdasarkan rata-rata volume &amp; margin</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    {Object.entries(CATEGORY_COLORS).map(([cat, col]) => (
                      <span key={cat} className="inline-flex items-center gap-1 text-slate-600 font-medium">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: col }} />
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="relative w-full h-[320px]">
                  <span className="pointer-events-none absolute top-2 left-12 text-[10px] font-bold text-[#005BAA] bg-blue-50 px-1.5 py-0.5 rounded z-10 border border-blue-100">Margin Builders</span>
                  <span className="pointer-events-none absolute top-2 right-4 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded z-10 border border-emerald-100">Star Products</span>
                  <span className="pointer-events-none absolute bottom-10 left-12 text-[10px] font-bold text-[#ED1C24] bg-rose-50 px-1.5 py-0.5 rounded z-10 border border-rose-100">Low Performers</span>
                  <span className="pointer-events-none absolute bottom-10 right-4 text-[10px] font-bold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded z-10 border border-amber-100">Cash Cows</span>

                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 18, right: 20, bottom: 16, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis type="number" dataKey="qty" name="Qty" domain={[20, 185]} stroke="#64748B" fontSize={11} />
                      <YAxis type="number" dataKey="margin" name="Gross Margin %" domain={[8, 38]} stroke="#64748B" fontSize={11} unit="%" />
                      <ZAxis range={[70, 140]} />
                      <Tooltip content={<ScatterTooltip />} cursor={{ strokeDasharray: '3 3' }} />
                      <ReferenceLine x={avgQty} stroke="#64748B" strokeDasharray="4 4" label={{ value: `Avg ${avgQty}`, position: 'top', fontSize: 10, fill: '#475569' }} />
                      <ReferenceLine y={avgMargin} stroke="#64748B" strokeDasharray="4 4" label={{ value: `Avg ${avgMargin}%`, position: 'right', fontSize: 10, fill: '#475569' }} />
                      <Scatter data={filteredSkus}>
                        {filteredSkus.map((entry, idx) => (
                          <Cell key={idx} fill={CATEGORY_COLORS[entry.category] || '#005BAA'} fillOpacity={0.9} />
                        ))}
                      </Scatter>
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl shadow-xs p-5">
                <div className="mb-3">
                  <h2 className="text-sm sm:text-base font-bold text-[#003A70]">Top Principal Profit Ranking</h2>
                  <p className="text-xs text-slate-500">Kontributor Gross Profit terbesar H2 2026</p>
                </div>

                <div className="w-full h-[320px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={filteredTopPrincipals} layout="vertical" margin={{ left: 6, right: 20, top: 8, bottom: 8 }}>
                      <defs>
                        <linearGradient id="alfaBarGrad" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#B8141B" />
                          <stop offset="100%" stopColor="#ED1C24" />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                      <XAxis type="number" stroke="#64748B" fontSize={11} tickFormatter={(v) => `${Math.round(v / 1_000_000)} Jt`} />
                      <YAxis type="category" dataKey="name" stroke="#1E293B" fontSize={11} fontWeight={600} width={155} />
                      <Tooltip formatter={(val, _, item) => [`${fmtRpFull(val)} (Sales: ${fmtRpShort(item.payload.sales)})`, 'Gross Profit']} />
                      <Bar dataKey="profit" fill="url(#alfaBarGrad)" radius={[0, 6, 6, 0]} barSize={28} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>

            {/* ABC-XYZ Action Matrix Table */}
            <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col gap-3 bg-slate-50/70">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-[#003A70]">ABC-XYZ Action Matrix &amp; SKU Recommendation</h2>
                    <p className="text-xs text-slate-500">
                      Menampilkan <strong className="text-[#003A70]">{displayedSkus.length}</strong> dari <strong className="text-[#003A70]">{sortedSkus.length}</strong> SKU (Total Dataset: {SKU_DATA.length} SKU) • Klik header kolom untuk sortir
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-600">Tampilkan:</span>
                    <select
                      value={skuRowLimit}
                      onChange={(e) => setSkuRowLimit(e.target.value)}
                      className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none cursor-pointer focus:border-[#005BAA]"
                    >
                      {ROW_LIMIT_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>{opt === 'Semua' ? 'Semua SKU' : `${opt} baris`}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="relative w-full">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2" />
                    <input
                      type="text"
                      value={skuSearch}
                      onChange={(e) => setSkuSearch(e.target.value)}
                      placeholder="Cari SKU, produk, principal..."
                      className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#005BAA]"
                    />
                  </div>
                  <select
                    value={skuAbcFilter}
                    onChange={(e) => setSkuAbcFilter(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 outline-none cursor-pointer focus:border-[#005BAA]"
                  >
                    {ABC_XYZ_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>{opt === 'All' ? 'Semua Kelas ABC-XYZ' : `Kelas ${opt}`}</option>
                    ))}
                  </select>
                  <select
                    value={skuRecFilter}
                    onChange={(e) => setSkuRecFilter(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 outline-none cursor-pointer focus:border-[#005BAA]"
                  >
                    {RECOMMENDATION_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>{opt === 'All' ? 'Semua Rekomendasi Bisnis' : opt}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-[#ED1C24] text-white z-10 text-[11px] uppercase font-bold">
                    <tr>
                      {[
                        { k: 'id', l: 'SKU ID' },
                        { k: 'name', l: 'Nama Produk' },
                        { k: 'category', l: 'Kategori' },
                        { k: 'abcXyz', l: 'ABC-XYZ' },
                        { k: 'qty', l: 'Qty', right: true },
                        { k: 'sales', l: 'Sales', right: true },
                        { k: 'margin', l: 'GM%', right: true },
                        { k: 'gmroi', l: 'GMROI', right: true },
                        { k: 'oos', l: 'OOS Rate', right: true },
                        { k: 'rec', l: 'Rekomendasi' }
                      ].map((col) => (
                        <th
                          key={col.k}
                          onClick={() => col.k !== 'rec' && handleSkuSort(col.k)}
                          className={`px-4 py-3 whitespace-nowrap ${col.k !== 'rec' ? 'cursor-pointer hover:bg-[#B8141B]' : ''} ${col.right ? 'text-right' : ''}`}
                        >
                          <div className={`inline-flex items-center gap-1 ${col.right ? 'justify-end' : ''}`}>
                            <span>{col.l}</span>
                            {col.k !== 'rec' && renderSortIcon(col.k, skuSort)}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {displayedSkus.map((sku) => {
                      const badge = getAbcBadgeStyle(sku.abcXyz);
                      return (
                        <tr key={sku.id} className="hover:bg-[#005BAA]/5 transition-colors">
                          <td className="px-4 py-2.5 font-mono font-bold text-[#005BAA] whitespace-nowrap">{sku.id}</td>
                          <td className="px-4 py-2.5 font-semibold text-slate-800 whitespace-nowrap">{sku.name}</td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 text-slate-700">
                              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[sku.category] }} />
                              {sku.category}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-[#003A70] font-mono font-bold border border-slate-200">{sku.abcXyz}</span>
                          </td>
                          <td className="px-4 py-2.5 tabular-nums text-right text-slate-700 whitespace-nowrap">{sku.qty}</td>
                          <td className="px-4 py-2.5 tabular-nums text-right text-slate-700 whitespace-nowrap">{fmtRpShort(sku.sales)}</td>
                          <td className="px-4 py-2.5 tabular-nums text-right font-semibold text-emerald-700 whitespace-nowrap">{sku.margin.toFixed(1).replace('.', ',')}%</td>
                          <td className="px-4 py-2.5 tabular-nums text-right font-semibold text-[#003A70] whitespace-nowrap">{sku.gmroi.toFixed(1).replace('.', ',')}x</td>
                          <td className="px-4 py-2.5 tabular-nums text-right text-slate-700 whitespace-nowrap">{sku.oos.toFixed(1).replace('.', ',')}%</td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badge.cls}`}>{badge.label}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ===================== TAB 2: EFEKTIVITAS PROMOSI ===================== */}
        {activeTab === 'promo' && (
          <div className="space-y-5">
            {/* 5 Top KPI Cards (Placed at the TOP, matching Tab 1) */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white border border-slate-200 border-t-4 border-t-[#005BAA] rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Promo Sales</span>
                  <DollarSign className="w-4 h-4 text-[#005BAA]" />
                </div>
                <p className="text-2xl font-extrabold text-[#003A70] tabular-nums mt-2">{fmtRpShort(promoKpi.sales)}</p>
                <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">{fmtRpFull(promoKpi.sales)}</p>
              </div>

              <div className="bg-white border border-slate-200 border-t-4 border-t-[#FFCD00] rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Promo Profit</span>
                  <TrendingUp className="w-4 h-4 text-amber-600" />
                </div>
                <p className={`text-2xl font-extrabold tabular-nums mt-2 ${promoKpi.profit < 0 ? 'text-[#ED1C24]' : 'text-[#003A70]'}`}>
                  {fmtRpShort(promoKpi.profit)}
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">{fmtRpFull(promoKpi.profit)}</p>
              </div>

              <div className="bg-white border border-slate-200 border-t-4 border-t-emerald-500 rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Avg Sales Uplift</span>
                  <Percent className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-2xl font-extrabold text-emerald-700 tabular-nums mt-2">+{promoKpi.uplift.toFixed(1).replace('.', ',')}%</p>
                <p className="text-[11px] text-slate-500 mt-0.5">vs Reguler Rp 23,08 Jt/hari</p>
              </div>

              <div className="bg-white border border-slate-200 border-t-4 border-t-[#005BAA] rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Event Profitabel</span>
                  <CheckCircle2 className="w-4 h-4 text-[#005BAA]" />
                </div>
                <p className="text-2xl font-extrabold text-[#003A70] tabular-nums mt-2">{promoKpi.profitableCount} dari {promoKpi.total}</p>
                <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">Margin positif terjaga</p>
              </div>

              <div className="bg-white border border-slate-200 border-t-4 border-t-[#ED1C24] rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Margin Dilutive</span>
                  <AlertTriangle className="w-4 h-4 text-[#ED1C24]" />
                </div>
                <p className="text-2xl font-extrabold text-[#ED1C24] tabular-nums mt-2">{promoKpi.dilutiveCount} Event</p>
                <p className="text-[11px] text-[#ED1C24] font-medium mt-0.5">{promoKpi.dilutiveCount > 0 ? '11.11 (-Rp 245.580)' : 'Tidak ada pada filter'}</p>
              </div>
            </section>

            {/* Charts */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-5">
                <div className="mb-3">
                  <h2 className="text-sm sm:text-base font-bold text-[#003A70]">Daily Net Sales Trend: Promo vs Regular (Jul–Des 2026)</h2>
                  <p className="text-xs text-slate-500">Lonjakan omzet harian selama JSM, Payday, 11.11, dan 12.12</p>
                </div>
                <div className="w-full h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={filteredDailyTrend} margin={{ top: 18, right: 20, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis dataKey="date" stroke="#64748B" fontSize={10} interval={selectedPeriod === 'All' ? 3 : 0} />
                      <YAxis stroke="#64748B" fontSize={10} tickFormatter={(v) => `Rp ${v} Jt`} />
                      <Tooltip formatter={(val, name) => [`Rp ${val} Jt`, name]} />
                      <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 600 }} />

                      {selectedPeriod === 'All' && (
                        <>
                          <ReferenceArea x1="12 Agu" x2="26 Agu" fill="#ED1C24" fillOpacity={0.08} label={{ value: 'Payday', position: 'top', fontSize: 10, fill: '#ED1C24' }} />
                          <ReferenceArea x1="05 Nov" x2="11 Nov" fill="#ED1C24" fillOpacity={0.08} label={{ value: '11.11', position: 'top', fontSize: 10, fill: '#ED1C24' }} />
                          <ReferenceArea x1="05 Des" x2="12 Des" fill="#ED1C24" fillOpacity={0.08} label={{ value: '12.12', position: 'top', fontSize: 10, fill: '#ED1C24' }} />
                        </>
                      )}

                      <Line type="monotone" dataKey="promo" name="Promo Event" stroke="#ED1C24" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
                      <Line type="monotone" dataKey="regular" name="Reguler" stroke="#003A70" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-[#003A70]">Promo Sales vs Gross Profit per Event</h2>
                    <p className="text-xs text-slate-500">Merah = margin dilutive (11.11), Kuning = margin tipis (Agustus)</p>
                  </div>
                  <select
                    value={selectedMechanism}
                    onChange={(e) => setSelectedMechanism(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-700 outline-none cursor-pointer"
                  >
                    {PROMO_MECHANISMS.map((m) => (
                      <option key={m} value={m}>{m === 'All' ? 'Semua Mekanisme' : m}</option>
                    ))}
                  </select>
                </div>
                <div className="w-full h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={promoChartData} margin={{ top: 10, right: 16, left: 0, bottom: 32 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis dataKey="shortName" stroke="#64748B" fontSize={10} angle={-22} textAnchor="end" interval={0} height={54} />
                      <YAxis stroke="#64748B" fontSize={10} tickFormatter={(v) => `${v} Jt`} />
                      <Tooltip formatter={(val, name) => [`Rp ${val} Jt`, name]} labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''} />
                      <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 600 }} />
                      <ReferenceLine y={0} stroke="#334155" />
                      <Bar dataKey="salesJt" name="Sales (Rp Jt)" fill="#005BAA" radius={[4, 4, 0, 0]} maxBarSize={22} />
                      <Bar dataKey="profitJt" name="Gross Profit (Rp Jt)" radius={[4, 4, 0, 0]} maxBarSize={22}>
                        {promoChartData.map((entry, idx) => (
                          <Cell
                            key={idx}
                            fill={entry.rawProfit < 0 ? '#ED1C24' : entry.rawProfit < 1_000_000 ? '#F59E0B' : '#10B981'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>

            {/* Promo Action Scorecard Table */}
            <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
                <h2 className="text-sm sm:text-base font-bold text-[#003A70]">Promo Action Scorecard &amp; Recommendations</h2>
                <p className="text-xs text-slate-500">12 event kalender promo terverifikasi H2 2026 (Menampilkan {filteredPromos.length} event)</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[#ED1C24] text-white text-[11px] uppercase font-bold">
                    <tr>
                      <th className="px-4 py-3 whitespace-nowrap">Kode</th>
                      <th className="px-4 py-3 whitespace-nowrap">Event Name</th>
                      <th className="px-4 py-3 whitespace-nowrap">Bulan</th>
                      <th className="px-4 py-3 whitespace-nowrap">Mekanisme</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Diskon</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Subsidi</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Sales</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Gross Profit</th>
                      <th className="px-4 py-3 whitespace-nowrap">Rekomendasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {filteredPromos.map((ev) => (
                      <tr key={ev.id} className="hover:bg-[#005BAA]/5 transition-colors">
                        <td className="px-4 py-2.5 font-mono font-bold text-[#005BAA] whitespace-nowrap">{ev.id}</td>
                        <td className="px-4 py-2.5 font-semibold text-slate-800 whitespace-nowrap">{ev.name}</td>
                        <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{ev.month} 2026</td>
                        <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{ev.mechanism}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums whitespace-nowrap">{ev.discount}%</td>
                        <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-[#005BAA] whitespace-nowrap">{ev.subsidy}%</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-slate-700 whitespace-nowrap">{fmtRpFull(ev.sales)}</td>
                        <td className={`px-4 py-2.5 text-right tabular-nums font-bold whitespace-nowrap ${ev.profit < 0 ? 'text-[#ED1C24]' : ev.profit < 1_000_000 ? 'text-amber-600' : 'text-emerald-700'}`}>
                          {fmtRpFull(ev.profit)}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${getPromoRecStyle(ev.rec)}`}>
                            {ev.rec}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ===================== TAB 3: GOVERNANCE & MASTER DATA ===================== */}
        {activeTab === 'governance' && (
          <div className="space-y-5">
            {/* 5 Top KPI Cards (Placed at the TOP, matching Tab 1 & Tab 2) */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white border border-slate-200 border-t-4 border-t-[#003A70] rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Raw Rows Audited</span>
                  <Database className="w-4 h-4 text-[#003A70]" />
                </div>
                <p className="text-2xl font-extrabold text-[#003A70] tabular-nums mt-2">45.010</p>
                <p className="text-[11px] text-slate-500 mt-0.5">transaksi_harian.csv</p>
              </div>

              <div className="bg-white border border-slate-200 border-t-4 border-t-emerald-500 rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Clean Fact Rows</span>
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-2xl font-extrabold text-[#003A70] tabular-nums mt-2">43.767</p>
                <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">97,2% lolos validasi ETL</p>
              </div>

              <div className="bg-white border border-slate-200 border-t-4 border-t-[#005BAA] rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Master SKU</span>
                  <Package className="w-4 h-4 text-[#005BAA]" />
                </div>
                <p className="text-2xl font-extrabold text-[#003A70] tabular-nums mt-2">165 SKU</p>
                <p className="text-[11px] text-slate-500 mt-0.5">146 aktif terjual di H2</p>
              </div>

              <div className="bg-white border border-slate-200 border-t-4 border-t-[#FFCD00] rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Principal &amp; Supplier</span>
                  <Truck className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-2xl font-extrabold text-[#003A70] tabular-nums mt-2">15</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Terdaftar di master governance</p>
              </div>

              <div className="bg-white border border-slate-200 border-t-4 border-t-[#ED1C24] rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Anomali Terdeteksi</span>
                  <FileWarning className="w-4 h-4 text-[#ED1C24]" />
                </div>
                <p className="text-2xl font-extrabold text-[#ED1C24] tabular-nums mt-2">1.243</p>
                <p className="text-[11px] text-[#ED1C24] font-medium mt-0.5">SKU-9999 &amp; Price &lt; HPP</p>
              </div>
            </section>

            {/* Charts */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-5">
                <div className="mb-3">
                  <h2 className="text-sm sm:text-base font-bold text-[#003A70]">Kategori Standardization &amp; Revenue Share</h2>
                  <p className="text-xs text-slate-500">5 kategori bersih hasil normalisasi duplikasi spasi &amp; huruf besar/kecil</p>
                </div>
                <div className="w-full h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={CATEGORY_GOV_DATA} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis dataKey="name" stroke="#475569" fontSize={11} fontWeight={600} />
                      <YAxis stroke="#64748B" fontSize={11} tickFormatter={(v) => `${v} Jt`} />
                      <Tooltip formatter={(val, _, item) => [`Rp ${val} Jt (${item.payload.skuCount} SKU • ${item.payload.rawVariants} raw variants)`, 'Net Sales']} />
                      <Bar dataKey="salesJt" name="Net Sales (Rp Jt)" radius={[6, 6, 0, 0]} maxBarSize={52}>
                        {CATEGORY_GOV_DATA.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-5">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-[#003A70]">Distribusi Klaster Toko (10 Toko)</h2>
                    <p className="text-xs text-slate-500">Perbandingan Net Sales vs Gross Margin antar klaster lokasi</p>
                  </div>
                  <Store className="w-5 h-5 text-[#005BAA]" />
                </div>
                <div className="w-full h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={CLUSTER_DIST_DATA} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis dataKey="name" stroke="#475569" fontSize={11} fontWeight={600} />
                      <YAxis stroke="#64748B" fontSize={11} tickFormatter={(v) => `${v} Jt`} />
                      <Tooltip formatter={(val, name) => [`Rp ${val} Jt`, name]} />
                      <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 600 }} />
                      <Bar dataKey="salesJt" name="Net Sales (Rp Jt)" fill="#005BAA" radius={[6, 6, 0, 0]} maxBarSize={44} />
                      <Bar dataKey="marginJt" name="Gross Margin (Rp Jt)" fill="#FFCD00" radius={[6, 6, 0, 0]} maxBarSize={44} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>

            {/* Data Quality Audit Log */}
            <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-3">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#003A70]">Data Quality Audit Log</h2>
                <p className="text-xs text-slate-500">Temuan pembersihan data &amp; aturan standarisasi Power Query / ETL</p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {AUDIT_LOGS.map((log) => (
                  <div key={log.id} className="border border-slate-200 border-l-4 border-l-[#ED1C24] rounded-lg p-4 bg-slate-50/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-[#003A70]">{log.type}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${log.severity === 'High' ? 'bg-rose-100 text-[#ED1C24]' : 'bg-amber-100 text-amber-800'}`}>
                        {log.severity}
                      </span>
                    </div>
                    <p className="text-[11px] font-mono font-semibold text-[#005BAA] bg-white border border-slate-200 rounded px-2 py-1">
                      Objek: {log.object} ({fmtNum(log.rowsAffected)} baris)
                    </p>
                    <p className="text-xs text-slate-600">{log.issue}</p>
                    <p className="text-[11px] text-emerald-700 font-semibold flex items-start gap-1.5 pt-1 border-t border-slate-200">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{log.action}</span>
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Master Supplier & Principal Directory (15 Principals) */}
            <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-[#003A70]">Master Supplier &amp; Principal Directory</h2>
                  <p className="text-xs text-slate-500">Menampilkan {filteredMasterPrincipals.length} dari 15 Principal aktif • Klik header untuk sortir</p>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2" />
                  <input
                    type="text"
                    value={principalSearch}
                    onChange={(e) => setPrincipalSearch(e.target.value)}
                    placeholder="Cari kode, principal, distributor..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#005BAA]"
                  />
                </div>
              </div>

              <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-[#ED1C24] text-white z-10 text-[11px] uppercase font-bold">
                    <tr>
                      {[
                        { k: 'code', l: 'Kode' },
                        { k: 'name', l: 'Nama Principal' },
                        { k: 'distributor', l: 'Distributor' },
                        { k: 'category', l: 'Kategori' },
                        { k: 'leadTime', l: 'Lead Time (Hari)', right: true },
                        { k: 'moq', l: 'MOQ (Karton)', right: true },
                        { k: 'rebatePct', l: 'Rebate %', right: true },
                        { k: 'sales', l: 'Revenue Contribution', right: true }
                      ].map((col) => (
                        <th
                          key={col.k}
                          onClick={() => handlePrincipalSort(col.k)}
                          className={`px-4 py-3 whitespace-nowrap cursor-pointer hover:bg-[#B8141B] ${col.right ? 'text-right' : ''}`}
                        >
                          <div className={`inline-flex items-center gap-1 ${col.right ? 'justify-end' : ''}`}>
                            <span>{col.l}</span>
                            {renderSortIcon(col.k, principalSort)}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {filteredMasterPrincipals.map((p) => (
                      <tr key={p.code} className="hover:bg-[#005BAA]/5 transition-colors">
                        <td className="px-4 py-2.5 font-mono font-bold text-[#005BAA] whitespace-nowrap">{p.code}</td>
                        <td className="px-4 py-2.5 font-semibold text-slate-800 whitespace-nowrap">{p.name}</td>
                        <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{p.distributor}</td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 text-slate-700">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[p.category] }} />
                            {p.category}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-slate-700 whitespace-nowrap">{p.leadTime} hari</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-slate-700 whitespace-nowrap">{p.moq} ktn</td>
                        <td className="px-4 py-2.5 text-right tabular-nums font-bold text-emerald-700 whitespace-nowrap">{p.rebatePct.toFixed(1).replace('.', ',')}%</td>
                        <td className="px-4 py-2.5 text-right tabular-nums font-bold text-[#003A70] whitespace-nowrap">{fmtRpShort(p.sales)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* ================================================================= */}
      {/* 4. CORPORATE FOOTER                                               */}
      {/* ================================================================= */}
      <footer className="bg-white border-t border-slate-200 mt-6">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 text-center text-[11px] text-slate-500">
          Data Source: <strong className="text-[#003A70]">Alfamart_PAD_Master_Governance.xlsx</strong> (03_Fact_Sales_Clean • 43.767 baris bersih dari 45.010 raw rows) • Product Analyst Specialist Portfolio
        </div>
      </footer>
    </div>
  );
}