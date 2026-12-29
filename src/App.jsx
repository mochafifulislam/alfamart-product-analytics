import React, { useState, useEffect, useMemo } from 'react';
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceArea,
  BarChart,
  Bar,
  LineChart,
  Line,
  Legend,
  Cell,
} from 'recharts';
import {
  TrendingUp,
  Layers,
  ShieldCheck,
  Store,
  Search,
  Download,
  AlertTriangle,
  Database,
  FileSpreadsheet,
  Filter,
  ArrowUpDown,
  RefreshCw,
  DollarSign,
  Percent,
  Box,
  Tag,
  Calendar,
  MapPin,
  CheckCircle2,
  Sparkles,
  BarChart3,
} from 'lucide-react';

// ============================================================================
// SAFE ENVIRONMENT VARIABLE LOADER (ES2015 & Vite Compatible)
// ============================================================================
const getEnvVar = (key) => {
  try {
    if (typeof Function !== 'undefined') {
      const viteEnv = new Function('try { return import.meta && import.meta.env; } catch (e) { return null; }')();
      if (viteEnv && viteEnv[key]) return viteEnv[key];
    }
  } catch {
    // Ignore errors in non-Vite / ES2015 preview environments
  }
  try {
    if (typeof process !== 'undefined' && process.env && process.env[key]) {
      return process.env[key];
    }
  } catch {
    // Ignore errors when process is undefined
  }
  return '';
};

const SUPABASE_URL = getEnvVar('VITE_SUPABASE_URL');
const SUPABASE_ANON_KEY = getEnvVar('VITE_SUPABASE_ANON_KEY');
const IS_SUPABASE_CONNECTED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

// ============================================================================
// CATEGORY COLORS (SESUAI DESAIN ASLI SCREENSHOT)
// ============================================================================
const CATEGORY_COLORS = {
  Beverages: '#005BAA',
  'Personal Care': '#7C3AED',
  'Home Care': '#10B981',
  Snacks: '#F97316',
  Dairy: '#F59E0B',
  'Instant Food': '#0EA5E9',
  Uncategorized: '#64748B',
};

const getCategoryColor = (cat) => CATEGORY_COLORS[cat] || '#005BAA';

// ============================================================================
// FORMATTING HELPERS
// ============================================================================
const formatRp = (val) => {
  const num = Number(val) || 0;
  if (Math.abs(num) >= 1_000_000_000) return `Rp ${(num / 1_000_000_000).toFixed(2).replace('.', ',')} M`;
  if (Math.abs(num) >= 1_000_000) return `Rp ${(num / 1_000_000).toFixed(1).replace('.', ',')} Jt`;
  return `Rp ${Math.round(num).toLocaleString('id-ID')}`;
};

const formatRpFull = (val) => `Rp ${Math.round(Number(val) || 0).toLocaleString('id-ID')}`;
const formatNum = (val) => Math.round(Number(val) || 0).toLocaleString('id-ID');
const formatPct = (val) => `${(Number(val) || 0).toFixed(1).replace('.', ',')}%`;
const formatPct2 = (val) => `${(Number(val) || 0).toFixed(2).replace('.', ',')}%`;

const normalizeCategory = (raw) => {
  if (!raw) return 'Uncategorized';
  return String(raw)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

// ============================================================================
// CSV PARSER
// ============================================================================
const parseCSV = (text) => {
  if (!text) return [];
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  return lines.slice(1).map((line) => {
    const values = line.split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
    const obj = {};
    headers.forEach((h, i) => {
      obj[h] = values[i] ?? '';
    });
    return obj;
  });
};

// ============================================================================
// DETERMINISTIC FALLBACK DATASET (PREVIEW & OFFLINE SAFE)
// ============================================================================
const buildFallbackData = () => {
  const suppliers = [
    { supplier_id: 'SUP-01', nama_principal: 'PT Sinar Sosro', lead_time_hari: 3, moq_pcs: 120, rebate_pct: 4.5 },
    { supplier_id: 'SUP-02', nama_principal: 'PT Santos Jaya Abadi (Kapal Api)', lead_time_hari: 4, moq_pcs: 240, rebate_pct: 5.0 },
    { supplier_id: 'SUP-03', nama_principal: 'PT Tirta Investama (Danone)', lead_time_hari: 2, moq_pcs: 180, rebate_pct: 3.5 },
    { supplier_id: 'SUP-04', nama_principal: 'PT GarudaFood Putra Putri Jaya', lead_time_hari: 3, moq_pcs: 150, rebate_pct: 4.0 },
    { supplier_id: 'SUP-05', nama_principal: 'PT Mondelez Indonesia', lead_time_hari: 4, moq_pcs: 100, rebate_pct: 3.8 },
  ];

  const produk = [
    { sku_id: 'SKU-001', nama_produk: 'Teh Botol Sosro 450ml', kategori: 'Beverages', supplier_id: 'SUP-01', hpp_satuan: 3400, harga_jual_normal: 5000 },
    { sku_id: 'SKU-002', nama_produk: 'Kapal Api Special Mix', kategori: 'Beverages', supplier_id: 'SUP-02', hpp_satuan: 1200, harga_jual_normal: 1800 },
    { sku_id: 'SKU-003', nama_produk: 'Aqua Botol 600ml', kategori: 'Beverages', supplier_id: 'SUP-03', hpp_satuan: 2500, harga_jual_normal: 3500 },
    { sku_id: 'SKU-004', nama_produk: 'Kacang Garuda Rosta', kategori: 'Snacks', supplier_id: 'SUP-04', hpp_satuan: 6200, harga_jual_normal: 8500 },
    { sku_id: 'SKU-005', nama_produk: 'Oreo Original 133g', kategori: 'Snacks', supplier_id: 'SUP-05', hpp_satuan: 7500, harga_jual_normal: 10500 },
    { sku_id: 'SKU-006', nama_produk: 'Sabun Cair 450ml', kategori: 'Personal Care', supplier_id: 'SUP-02', hpp_satuan: 19000, harga_jual_normal: 26500 },
    { sku_id: 'SKU-007', nama_produk: 'Detergen Cair 800ml', kategori: 'Home Care', supplier_id: 'SUP-03', hpp_satuan: 14500, harga_jual_normal: 19900 },
    { sku_id: 'SKU-008', nama_produk: 'Susu UHT 946ml', kategori: 'Dairy', supplier_id: 'SUP-05', hpp_satuan: 13800, harga_jual_normal: 18500 },
  ];

  const promo = [
    { promo_id: 'PRM-01', nama_promo: 'JSM Juli', mekanisme: 'JSM', tanggal_mulai: '2026-07-03', tanggal_selesai: '2026-07-05', diskon_pct: 12, subsidi_principal_pct: 8 },
    { promo_id: 'PRM-02', nama_promo: 'Payday Juli', mekanisme: 'Payday', tanggal_mulai: '2026-07-25', tanggal_selesai: '2026-07-28', diskon_pct: 15, subsidi_principal_pct: 9 },
    { promo_id: 'PRM-09', nama_promo: 'Promo 11.11', mekanisme: '11.11', tanggal_mulai: '2026-11-10', tanggal_selesai: '2026-11-12', diskon_pct: 30, subsidi_principal_pct: 6 },
    { promo_id: 'PRM-12', nama_promo: 'Promo 12.12', mekanisme: '12.12', tanggal_mulai: '2026-12-11', tanggal_selesai: '2026-12-13', diskon_pct: 18, subsidi_principal_pct: 12 },
  ];

  const clusters = ['Urban', 'Residential', 'Transit'];
  const transaksi = [];
  const start = new Date('2026-07-01');
  for (let d = 0; d < 180; d++) {
    const dt = new Date(start);
    dt.setDate(start.getDate() + d);
    const iso = dt.toISOString().slice(0, 10);
    const activePromo = promo.find((p) => iso >= p.tanggal_mulai && iso <= p.tanggal_selesai);
    for (let s = 1; s <= 10; s++) {
      const kode_toko = `TOKO-${String(s).padStart(2, '0')}`;
      const klaster_toko = clusters[s % clusters.length];
      for (let p = 0; p < produk.length; p++) {
        if ((d + s + p) % 3 !== 0) continue;
        const sku = produk[p];
        const seed = (d * 17 + s * 31 + p * 13) % 100;
        const isOos = seed < (p === 0 || p === 2 ? 4 : 2);
        const qty = isOos ? 0 : (activePromo ? 22 : 12) + ((d + s * 3 + p * 5) % 14);
        const stok = isOos ? 0 : 18 + ((d * 5 + s * 7 + p * 11) % 60);
        transaksi.push({
          tanggal: iso,
          kode_toko,
          klaster_toko,
          sku_id: sku.sku_id,
          promo_id: activePromo ? activePromo.promo_id : '',
          qty_terjual: qty,
          stok_akhir_hari: stok,
        });
      }
    }
  }

  return { suppliers, produk, promo, transaksi, source: 'Simulated Fallback' };
};

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================
export default function App() {
  const [activeTab, setActiveTab] = useState('produk');
  const [loading, setLoading] = useState(true);
  const [dataSource, setDataSource] = useState('Local CSV');

  // Raw tables
  const [rawTransaksi, setRawTransaksi] = useState([]);
  const [rawProduk, setRawProduk] = useState([]);
  const [rawPromo, setRawPromo] = useState([]);
  const [rawSupplier, setRawSupplier] = useState([]);

  // Global filters
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCluster, setSelectedCluster] = useState('All');
  const [selectedPeriod, setSelectedPeriod] = useState('All');

  // Table states
  const [skuSearch, setSkuSearch] = useState('');
  const [abcFilter, setAbcFilter] = useState('All');
  const [sortConfig, setSortConfig] = useState({ key: 'netSales', dir: 'desc' });

  // What-If Promo Simulator states
  const [simDiskon, setSimDiskon] = useState(20);
  const [simSubsidi, setSimSubsidi] = useState(8);
  const [simUplift, setSimUplift] = useState(35);

  // Load Data (Supabase REST API -> CSV -> Fallback)
  useEffect(() => {
    let mounted = true;
    const loadAll = async () => {
      setLoading(true);
      try {
        if (IS_SUPABASE_CONNECTED) {
          const headers = {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          };
          const fetchTable = async (table, limit = 50000) => {
            const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=*&limit=${limit}`, { headers });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.json();
          };
          const [t, p, pr, s] = await Promise.all([
            fetchTable('transaksi_harian', 50000),
            fetchTable('master_produk', 5000),
            fetchTable('kalender_promo', 1000),
            fetchTable('master_supplier_principal', 1000),
          ]);
          if (mounted) {
            setRawTransaksi(t);
            setRawProduk(p);
            setRawPromo(pr);
            setRawSupplier(s);
            setDataSource('Live DB (Supabase)');
            setLoading(false);
          }
          return;
        }
      } catch {
        // Fallback to CSV
      }

      try {
        const [tRes, pRes, prRes, sRes] = await Promise.all([
          fetch('/data/transaksi_harian.csv'),
          fetch('/data/master_produk.csv'),
          fetch('/data/kalender_promo.csv'),
          fetch('/data/master_supplier_principal.csv'),
        ]);
        if (tRes.ok && pRes.ok && prRes.ok && sRes.ok) {
          const [tTxt, pTxt, prTxt, sTxt] = await Promise.all([
            tRes.text(),
            pRes.text(),
            prRes.text(),
            sRes.text(),
          ]);
          if (mounted) {
            setRawTransaksi(parseCSV(tTxt));
            setRawProduk(parseCSV(pTxt));
            setRawPromo(parseCSV(prTxt));
            setRawSupplier(parseCSV(sTxt));
            setDataSource('Live CSV');
            setLoading(false);
          }
          return;
        }
      } catch {
        // Fallback to simulated data
      }

      const fb = buildFallbackData();
      if (mounted) {
        setRawTransaksi(fb.transaksi);
        setRawProduk(fb.produk);
        setRawPromo(fb.promo);
        setRawSupplier(fb.suppliers);
        setDataSource(fb.source);
        setLoading(false);
      }
    };

    loadAll();
    return () => {
      mounted = false;
    };
  }, []);

  // ==========================================================================
  // ETL CLEANING & ENRICHMENT
  // ==========================================================================
  const processed = useMemo(() => {
    const supplierMap = new Map();
    rawSupplier.forEach((s) => {
      supplierMap.set(s.supplier_id, {
        ...s,
        lead_time_hari: Number(s.lead_time_hari) || 0,
        moq_pcs: Number(s.moq_pcs) || 0,
        rebate_pct: Number(s.rebate_pct) || 0,
      });
    });

    const promoMap = new Map();
    rawPromo.forEach((pr) => {
      promoMap.set(pr.promo_id, {
        ...pr,
        diskon_pct: Number(pr.diskon_pct) || 0,
        subsidi_principal_pct: Number(pr.subsidi_principal_pct) || 0,
      });
    });

    const productMap = new Map();
    let priceAnomalies = 0;
    rawProduk.forEach((p) => {
      const hpp = Number(p.hpp_satuan) || 0;
      const harga = Number(p.harga_jual_normal) || 0;
      if (harga < hpp) priceAnomalies++;
      productMap.set(p.sku_id, {
        ...p,
        kategori_clean: normalizeCategory(p.kategori),
        hpp_satuan: hpp,
        harga_jual_normal: harga,
        nama_principal: supplierMap.get(p.supplier_id)?.nama_principal || p.supplier_id || 'Unknown',
      });
    });

    let orphanRows = 0;
    const cleanRows = [];
    const categoriesSet = new Set();
    const clustersSet = new Set();
    const periodsSet = new Set();

    rawTransaksi.forEach((t) => {
      const prod = productMap.get(t.sku_id);
      if (!prod) {
        orphanRows++;
        return;
      }
      if (prod.harga_jual_normal < prod.hpp_satuan) return;

      const qty = Math.max(0, Number(t.qty_terjual) || 0);
      const stok = Math.max(0, Number(t.stok_akhir_hari) || 0);
      const pr = t.promo_id ? promoMap.get(t.promo_id) : null;
      const diskonPct = pr ? pr.diskon_pct : 0;
      const subsidiPct = pr ? pr.subsidi_principal_pct : 0;

      const grossSales = qty * prod.harga_jual_normal;
      const netSales = grossSales * (1 - diskonPct / 100);
      const cogs = qty * prod.hpp_satuan;
      const subsidiRp = grossSales * (subsidiPct / 100);
      const grossProfit = netSales - cogs + subsidiRp;
      const bulan = String(t.tanggal || '').slice(0, 7);
      const klaster = t.klaster_toko || 'Unknown';

      categoriesSet.add(prod.kategori_clean);
      clustersSet.add(klaster);
      if (bulan) periodsSet.add(bulan);

      cleanRows.push({
        tanggal: t.tanggal,
        bulan,
        kode_toko: t.kode_toko,
        klaster_toko: klaster,
        sku_id: t.sku_id,
        nama_produk: prod.nama_produk,
        kategori_clean: prod.kategori_clean,
        supplier_id: prod.supplier_id,
        nama_principal: prod.nama_principal,
        promo_id: t.promo_id || null,
        nama_promo: pr ? pr.nama_promo : 'Regular',
        mekanisme: pr ? pr.mekanisme : 'Regular',
        is_promo: Boolean(pr),
        is_oos: stok === 0,
        qty_terjual: qty,
        stok_akhir_hari: stok,
        hpp_satuan: prod.hpp_satuan,
        harga_jual_normal: prod.harga_jual_normal,
        netSales,
        grossProfit,
        invValue: stok * prod.hpp_satuan,
      });
    });

    return {
      cleanRows,
      supplierMap,
      promoMap,
      categories: ['All', ...Array.from(categoriesSet).sort()],
      clusters: ['All', ...Array.from(clustersSet).sort()],
      periods: ['All', ...Array.from(periodsSet).sort()],
      audit: {
        totalRaw: rawTransaksi.length,
        totalClean: cleanRows.length,
        orphanRows,
        priceAnomalies,
        cleanPct: rawTransaksi.length > 0 ? (cleanRows.length / rawTransaksi.length) * 100 : 100,
      },
    };
  }, [rawTransaksi, rawProduk, rawPromo, rawSupplier]);

  // ==========================================================================
  // FILTERED ROWS
  // ==========================================================================
  const filteredRows = useMemo(() => {
    return processed.cleanRows.filter((r) => {
      if (selectedCategory !== 'All' && r.kategori_clean !== selectedCategory) return false;
      if (selectedCluster !== 'All' && r.klaster_toko !== selectedCluster) return false;
      if (selectedPeriod !== 'All' && r.bulan !== selectedPeriod) return false;
      return true;
    });
  }, [processed.cleanRows, selectedCategory, selectedCluster, selectedPeriod]);

  // ==========================================================================
  // ANALYTICAL AGGREGATIONS
  // ==========================================================================
  const analytics = useMemo(() => {
    let totalNetSales = 0;
    let totalGrossProfit = 0;
    let totalInvSum = 0;
    let totalOos = 0;
    let totalQty = 0;

    const skuAgg = new Map();
    const principalAgg = new Map();
    const dailyAgg = new Map();
    const promoAgg = new Map();
    const storeAgg = new Map();
    const clusterAgg = new Map();

    filteredRows.forEach((r) => {
      totalNetSales += r.netSales;
      totalGrossProfit += r.grossProfit;
      totalInvSum += r.invValue;
      totalQty += r.qty_terjual;
      if (r.is_oos) totalOos++;

      const sk = skuAgg.get(r.sku_id) || {
        sku_id: r.sku_id,
        nama_produk: r.nama_produk,
        kategori_clean: r.kategori_clean,
        nama_principal: r.nama_principal,
        harga_jual_normal: r.harga_jual_normal,
        hpp_satuan: r.hpp_satuan,
        qty: 0,
        netSales: 0,
        grossProfit: 0,
        count: 0,
        oosEvents: 0,
        availDays: 0,
      };
      sk.qty += r.qty_terjual;
      sk.netSales += r.netSales;
      sk.grossProfit += r.grossProfit;
      sk.count++;
      if (r.is_oos) sk.oosEvents++;
      else sk.availDays++;
      skuAgg.set(r.sku_id, sk);

      const pr = principalAgg.get(r.nama_principal) || {
        nama_principal: r.nama_principal,
        netSales: 0,
        grossProfit: 0,
      };
      pr.netSales += r.netSales;
      pr.grossProfit += r.grossProfit;
      principalAgg.set(r.nama_principal, pr);

      const da = dailyAgg.get(r.tanggal) || { tanggal: r.tanggal, promoSales: 0, regularSales: 0 };
      if (r.is_promo) da.promoSales += r.netSales;
      else da.regularSales += r.netSales;
      dailyAgg.set(r.tanggal, da);

      if (r.is_promo && r.promo_id) {
        const pm = promoAgg.get(r.promo_id) || {
          promo_id: r.promo_id,
          nama_promo: r.nama_promo,
          diskon_pct: processed.promoMap.get(r.promo_id)?.diskon_pct || 0,
          subsidi_pct: processed.promoMap.get(r.promo_id)?.subsidi_principal_pct || 0,
          netSales: 0,
          grossProfit: 0,
        };
        pm.netSales += r.netSales;
        pm.grossProfit += r.grossProfit;
        promoAgg.set(r.promo_id, pm);
      }

      const st = storeAgg.get(r.kode_toko) || {
        kode_toko: r.kode_toko,
        klaster_toko: r.klaster_toko,
        netSales: 0,
        grossProfit: 0,
        oosEvents: 0,
      };
      st.netSales += r.netSales;
      st.grossProfit += r.grossProfit;
      if (r.is_oos) st.oosEvents++;
      storeAgg.set(r.kode_toko, st);

      const cl = clusterAgg.get(r.klaster_toko) || { klaster: r.klaster_toko, netSales: 0, grossProfit: 0 };
      cl.netSales += r.netSales;
      cl.grossProfit += r.grossProfit;
      clusterAgg.set(r.klaster_toko, cl);
    });

    const avgInv = filteredRows.length > 0 ? totalInvSum / filteredRows.length : 1;
    const grossMarginPct = totalNetSales > 0 ? (totalGrossProfit / totalNetSales) * 100 : 0;
    const gmroi = avgInv > 0 ? (totalGrossProfit * 2) / avgInv : 0;
    const oosRatePct = filteredRows.length > 0 ? (totalOos / filteredRows.length) * 100 : 0;

    const skuList = Array.from(skuAgg.values())
      .map((s) => {
        const marginPct = s.netSales > 0 ? (s.grossProfit / s.netSales) * 100 : 0;
        const avgDailyQty = s.availDays > 0 ? s.qty / s.availDays : 0;
        const estLostQty = s.oosEvents * avgDailyQty;
        return {
          ...s,
          marginPct,
          oosRate: s.count > 0 ? (s.oosEvents / s.count) * 100 : 0,
          estLostSales: estLostQty * s.harga_jual_normal,
          estLostProfit: estLostQty * (s.harga_jual_normal - s.hpp_satuan),
        };
      })
      .sort((a, b) => b.netSales - a.netSales);

    let cumSales = 0;
    const totalSalesForAbc = totalNetSales || 1;
    const skuWithAbc = skuList.map((s) => {
      cumSales += s.netSales;
      const pct = (cumSales / totalSalesForAbc) * 100;
      const abc = pct <= 70 ? 'A' : pct <= 90 ? 'B' : 'C';
      const xyz = s.oosRate <= 1.5 ? 'X' : s.oosRate <= 3.5 ? 'Y' : 'Z';
      const kelas = `${abc}${xyz}`;
      let rekomendasi = 'Maintain';
      if (kelas === 'AX' || kelas === 'AY') rekomendasi = 'Protect Stock (Hero SKU)';
      else if (s.marginPct < 18) rekomendasi = 'Review Margin / Price';
      else if (abc === 'C') rekomendasi = 'Evaluate Assortment';
      return { ...s, kelas, rekomendasi };
    });

    const avgSkuQty = skuWithAbc.length > 0 ? Math.round(totalQty / skuWithAbc.length) : 0;
    const avgSkuMargin = skuWithAbc.length > 0 ? skuWithAbc.reduce((a, b) => a + b.marginPct, 0) / skuWithAbc.length : 0;
    const totalEstLostSales = skuWithAbc.reduce((acc, s) => acc + s.estLostSales, 0);
    const heroOosCount = skuWithAbc.filter((s) => (s.kelas === 'AX' || s.kelas === 'AY') && s.oosEvents > 0).length;

    const principalList = Array.from(principalAgg.values()).sort((a, b) => b.grossProfit - a.grossProfit).slice(0, 5);
    const promoList = Array.from(promoAgg.values())
      .map((p) => {
        const effMargin = p.netSales > 0 ? (p.grossProfit / p.netSales) * 100 : 0;
        let status = 'Maintain';
        if (p.grossProfit < 0) status = 'Margin Dilutive';
        else if (effMargin < 12) status = 'Renegotiate Subsidy';
        else if (effMargin >= 20) status = 'Scale Up';
        return { ...p, effMargin, status };
      })
      .sort((a, b) => b.grossProfit - a.grossProfit);

    const activeCategories = Array.from(new Set(skuWithAbc.map((s) => s.kategori_clean)));

    return {
      totalNetSales,
      totalGrossProfit,
      grossMarginPct,
      gmroi,
      oosRatePct,
      totalOos,
      totalEstLostSales,
      heroOosCount,
      dilutiveCount: promoList.filter((p) => p.grossProfit < 0).length,
      scaleUpCount: promoList.filter((p) => p.status === 'Scale Up').length,
      avgSkuQty,
      avgSkuMargin,
      skuWithAbc,
      activeCategories,
      principalList,
      promoList,
      dailyList: Array.from(dailyAgg.values()).sort((a, b) => a.tanggal.localeCompare(b.tanggal)),
      storeList: Array.from(storeAgg.values()).sort((a, b) => b.netSales - a.netSales),
      clusterList: Array.from(clusterAgg.values()).sort((a, b) => b.netSales - a.netSales),
      oosRiskList: [...skuWithAbc].filter((s) => s.oosEvents > 0).sort((a, b) => b.estLostSales - a.estLostSales),
    };
  }, [filteredRows, processed.promoMap]);

  // Filtered & Sorted SKU table
  const displaySkus = useMemo(() => {
    const q = skuSearch.trim().toLowerCase();
    return analytics.skuWithAbc
      .filter((s) => {
        if (abcFilter !== 'All' && s.kelas !== abcFilter) return false;
        if (q && !s.nama_produk.toLowerCase().includes(q) && !s.sku_id.toLowerCase().includes(q) && !s.nama_principal.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        const av = a[sortConfig.key] ?? 0;
        const bv = b[sortConfig.key] ?? 0;
        if (typeof av === 'string') return sortConfig.dir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
        return sortConfig.dir === 'asc' ? av - bv : bv - av;
      });
  }, [analytics.skuWithAbc, skuSearch, abcFilter, sortConfig]);

  const toggleSort = (key) => {
    setSortConfig((prev) => ({ key, dir: prev.key === key && prev.dir === 'desc' ? 'asc' : 'desc' }));
  };

  const handleExportCSV = () => {
    const headers = ['SKU ID', 'Nama Produk', 'Kategori', 'Principal', 'Qty', 'Net Sales', 'Gross Profit', 'Margin %', 'Kelas', 'Rekomendasi'];
    const rows = displaySkus.map((s) => [
      s.sku_id, `"${s.nama_produk}"`, s.kategori_clean, `"${s.nama_principal}"`,
      s.qty, Math.round(s.netSales), Math.round(s.grossProfit), s.marginPct.toFixed(2), s.kelas, `"${s.rekomendasi}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alfamart_sku_analytics_${selectedPeriod}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // What-If Promo Simulator Calculation
  const simResult = useMemo(() => {
    const baseMargin = (analytics.grossMarginPct || 23.7) / 100;
    const d = simDiskon / 100;
    const s = simSubsidi / 100;
    const u = simUplift / 100;
    const effMargin = (1 - d) > 0 ? (((1 - d) - (1 - baseMargin) + s) / (1 - d)) * 100 : 0;
    const breakEvenSubsidi = Math.max(0, (d - baseMargin) * 100);
    const projectedSalesIdx = (1 + u) * (1 - d) * 100;

    let label = 'Sehat (Scale Up)';
    let tone = 'text-emerald-700 bg-emerald-50 border-emerald-200';
    if (effMargin < 0) {
      label = 'Margin Dilutive (Rugi)';
      tone = 'text-red-700 bg-red-50 border-red-200';
    } else if (effMargin < 10) {
      label = 'Tipis (Waspada)';
      tone = 'text-amber-700 bg-amber-50 border-amber-200';
    }
    return { effMargin, breakEvenSubsidi, projectedSalesIdx, label, tone };
  }, [simDiskon, simSubsidi, simUplift, analytics.grossMarginPct]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F1F5F9] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-[#003E7E] text-sm font-semibold">
          <RefreshCw className="w-5 h-5 animate-spin text-[#ED1C24]" />
          Memuat data analitik Alfamart...
        </div>
      </div>
    );
  }

  const topPrincipal = analytics.principalList[0];

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-slate-800 font-sans">
      {/* ==================================================================== */}
      {/* HEADER MERAH ALFAMART + GARIS KUNING & BIRU                          */}
      {/* ==================================================================== */}
      <header className="bg-[#D91620] text-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">
              Executive Product &amp; Promotion Analytics
            </h1>
            <p className="text-xs text-red-100 flex items-center gap-1.5 mt-0.5">
              <BarChart3 className="w-3.5 h-3.5 text-[#FFCD00]" />
              Product Analyst Specialist — PT Sumber Alfaria Trijaya Tbk (Alfamart)
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/20 border border-white/25 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 text-[#FFCD00]" />
            <span>{dataSource}: {formatNum(processed.audit.totalClean)} Baris Bersih</span>
          </div>
        </div>
        {/* Garis aksen kuning & biru khas Alfamart */}
        <div className="flex h-1.5 w-full">
          <div className="w-1/2 bg-[#FFCD00]" />
          <div className="w-1/2 bg-[#005BAA]" />
        </div>
      </header>

      {/* ==================================================================== */}
      {/* NAVIGATION TABS + EXPORT CSV                                         */}
      {/* ==================================================================== */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <nav className="flex items-center gap-1 overflow-x-auto">
            {[
              { id: 'produk', label: '1. Efisiensi Produk & Principal', icon: BarChart3 },
              { id: 'promo', label: '2. Efektivitas Promosi', icon: Tag },
              { id: 'governance', label: '3. Governance & Master Data', icon: Database },
              { id: 'toko', label: '4. Performa Toko & OOS', icon: Store },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-[3px] whitespace-nowrap transition-colors ${
                    active
                      ? 'border-[#D91620] text-[#D91620]'
                      : 'border-transparent text-slate-600 hover:text-[#005BAA]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <button
            onClick={handleExportCSV}
            className="my-2 sm:my-0 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#D91620] hover:bg-[#b8121b] text-white text-xs font-bold shadow-sm transition-colors self-start sm:self-auto"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* ================================================================== */}
        {/* GLOBAL FILTER BAR                                                  */}
        {/* ================================================================== */}
        <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#003E7E]">
            <Filter className="w-4 h-4 text-[#D91620]" />
            Filter Global:
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 shadow-sm">
              <Layers className="w-4 h-4 text-[#005BAA]" />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="text-xs font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer pr-2"
              >
                <option value="All">Semua Kategori</option>
                {processed.categories.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 shadow-sm">
              <MapPin className="w-4 h-4 text-[#D91620]" />
              <select
                value={selectedCluster}
                onChange={(e) => setSelectedCluster(e.target.value)}
                className="text-xs font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer pr-2"
              >
                <option value="All">Semua Klaster Toko</option>
                {processed.clusters.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 shadow-sm">
              <Calendar className="w-4 h-4 text-[#F59E0B]" />
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="text-xs font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer pr-2"
              >
                <option value="All">Semua Periode (H2 2026)</option>
                {processed.periods.filter((p) => p !== 'All').map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* ================================================================== */}
        {/* TAB 1: EFISIENSI PRODUK & PRINCIPAL                                */}
        {/* ================================================================== */}
        {activeTab === 'produk' && (
          <div className="space-y-5">
            {/* 5 KPI CARDS (BORDER ATAS WARNA-WARNI SESUAI SCREENSHOT) */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 border-t-4 border-t-[#ED1C24]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Net Sales</span>
                  <DollarSign className="w-4 h-4 text-[#ED1C24]" />
                </div>
                <div className="text-2xl font-extrabold text-[#003E7E] mt-2">{formatRp(analytics.totalNetSales)}</div>
                <div className="text-[11px] text-slate-500 mt-1">{formatRpFull(analytics.totalNetSales)}</div>
              </div>

              <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 border-t-4 border-t-[#005BAA]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Gross Profit</span>
                  <TrendingUp className="w-4 h-4 text-[#005BAA]" />
                </div>
                <div className="text-2xl font-extrabold text-[#003E7E] mt-2">{formatRp(analytics.totalGrossProfit)}</div>
                <div className="text-[11px] text-slate-500 mt-1">{formatRpFull(analytics.totalGrossProfit)}</div>
              </div>

              <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 border-t-4 border-t-[#003E7E]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Gross Margin</span>
                  <Percent className="w-4 h-4 text-[#003E7E]" />
                </div>
                <div className="text-2xl font-extrabold text-[#003E7E] mt-2">{formatPct(analytics.grossMarginPct)}</div>
                <div className="text-[11px] font-semibold text-emerald-600 mt-1">Target &gt; 22,0%</div>
              </div>

              <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 border-t-4 border-t-[#FFCD00]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Avg GMROI</span>
                  <Box className="w-4 h-4 text-[#D97706]" />
                </div>
                <div className="text-2xl font-extrabold text-[#003E7E] mt-2">{analytics.gmroi.toFixed(1).replace('.', ',')}x</div>
                <div className="text-[11px] text-slate-500 mt-1">Annualized Inventory Return</div>
              </div>

              <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 border-t-4 border-t-[#10B981]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">OOS Rate</span>
                  <AlertTriangle className="w-4 h-4 text-[#10B981]" />
                </div>
                <div className="text-2xl font-extrabold text-[#003E7E] mt-2">{formatPct2(analytics.oosRatePct)}</div>
                <div className="text-[11px] font-semibold text-emerald-600 mt-1">
                  {formatNum(analytics.totalOos)} / {formatNum(filteredRows.length)} baris
                </div>
              </div>
            </section>

            {/* CHARTS ROW: SKU EFFICIENCY QUADRANT + TOP 5 PRINCIPAL PROFIT */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-white rounded-xl p-5 shadow-sm border border-slate-200">
                <div className="mb-2">
                  <h2 className="text-base font-extrabold text-[#003E7E]">
                    SKU Efficiency Quadrant (Qty Terjual vs Gross Margin %)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Seluruh {analytics.skuWithAbc.length} SKU aktif dari data asli
                  </p>
                </div>

                {/* Legend Kategori */}
                <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-700 mb-3">
                  {analytics.activeCategories.map((cat) => (
                    <span key={cat} className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: getCategoryColor(cat) }} />
                      {cat}
                    </span>
                  ))}
                </div>

                <div className="relative h-80">
                  {/* Label Kuadran di 4 sudut */}
                  <span className="absolute top-1 left-12 z-10 px-2 py-0.5 rounded bg-blue-50 text-[#005BAA] text-[10px] font-bold">
                    Margin Builders
                  </span>
                  <span className="absolute top-1 right-3 z-10 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                    Star Products
                  </span>
                  <span className="absolute bottom-8 left-12 z-10 px-2 py-0.5 rounded bg-red-50 text-[#D91620] text-[10px] font-bold">
                    Low Performers
                  </span>
                  <span className="absolute bottom-8 right-3 z-10 px-2 py-0.5 rounded bg-amber-50 text-amber-700 text-[10px] font-bold">
                    Cash Cows
                  </span>

                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 18, right: 18, bottom: 10, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis type="number" dataKey="qty" name="Qty" tick={{ fontSize: 11, fill: '#64748B' }} />
                      <YAxis type="number" dataKey="marginPct" name="Margin %" unit="%" domain={[0, 36]} tick={{ fontSize: 11, fill: '#64748B' }} />
                      <ZAxis type="number" dataKey="netSales" range={[45, 180]} name="Net Sales" />
                      <ReferenceLine
                        x={analytics.avgSkuQty}
                        stroke="#475569"
                        strokeDasharray="4 4"
                        label={{ value: `Avg ${analytics.avgSkuQty}`, position: 'top', fill: '#475569', fontSize: 10 }}
                      />
                      <ReferenceLine
                        y={analytics.avgSkuMargin}
                        stroke="#475569"
                        strokeDasharray="4 4"
                        label={{ value: 'Avg', position: 'right', fill: '#475569', fontSize: 10 }}
                      />
                      <Tooltip
                        formatter={(val, name) => {
                          if (name === 'Net Sales') return formatRp(val);
                          if (name === 'Margin %') return formatPct(val);
                          return formatNum(val);
                        }}
                        contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#CBD5E1' }}
                      />
                      <Scatter data={analytics.skuWithAbc}>
                        {analytics.skuWithAbc.map((entry) => (
                          <Cell key={entry.sku_id} fill={getCategoryColor(entry.kategori_clean)} fillOpacity={0.85} />
                        ))}
                      </Scatter>
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 bg-white rounded-xl p-5 shadow-sm border border-slate-200">
                <div className="mb-3">
                  <h2 className="text-base font-extrabold text-[#003E7E]">Top 5 Principal Profit Ranking</h2>
                  <p className="text-xs text-slate-500">Kontributor Gross Profit terbesar sesuai filter aktif</p>
                </div>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.principalList} layout="vertical" margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                      <XAxis type="number" tickFormatter={(v) => `${Math.round(v / 1_000_000)} Jt`} tick={{ fontSize: 11, fill: '#64748B' }} />
                      <YAxis type="category" dataKey="nama_principal" width={135} tick={{ fontSize: 11, fill: '#1E293B', fontWeight: 500 }} />
                      <Tooltip formatter={(val) => formatRpFull(val)} contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#CBD5E1' }} />
                      <Bar dataKey="grossProfit" name="Gross Profit" fill="#ED1C24" radius={[0, 6, 6, 0]} barSize={26} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>

            {/* EXECUTIVE AUTO-INSIGHT SUMMARY */}
            <section className="bg-blue-50/70 border border-blue-200 border-l-4 border-l-[#005BAA] rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#003E7E] uppercase tracking-wider mb-2">
                <Sparkles className="w-4 h-4 text-[#005BAA]" />
                Executive Auto-Insight Summary
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-700 leading-relaxed">
                <div>
                  <span className="font-bold text-[#003E7E]">Top Profit Driver: </span>
                  {topPrincipal
                    ? `${topPrincipal.nama_principal} menyumbang ${formatRp(topPrincipal.grossProfit)} (${formatPct((topPrincipal.grossProfit / (analytics.totalGrossProfit || 1)) * 100)} dari total profit).`
                    : 'Belum ada data.'}
                </div>
                <div>
                  <span className="font-bold text-[#D91620]">Stockout Risk: </span>
                  {analytics.heroOosCount} Hero SKU (AX/AY) mengalami OOS dengan estimasi potensi kehilangan omzet{' '}
                  <span className="font-bold text-[#D91620]">{formatRp(analytics.totalEstLostSales)}</span>.
                </div>
                <div>
                  <span className="font-bold text-[#003E7E]">Promo Health: </span>
                  Terdapat {analytics.scaleUpCount} event Scale Up dan{' '}
                  <span className="font-bold text-[#D91620]">{analytics.dilutiveCount} event Margin Dilutive</span> yang perlu evaluasi subsidi.
                </div>
              </div>
            </section>

            {/* ABC-XYZ ACTION MATRIX TABLE */}
            <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-[#003E7E]">ABC-XYZ Action Matrix</h2>
                  <p className="text-xs text-slate-500">{displaySkus.length} SKU ditampilkan</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Cari SKU / Principal..."
                      value={skuSearch}
                      onChange={(e) => setSkuSearch(e.target.value)}
                      className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#005BAA]/30"
                    />
                  </div>
                  <select
                    value={abcFilter}
                    onChange={(e) => setAbcFilter(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white"
                  >
                    <option value="All">Semua Kelas</option>
                    {['AX', 'AY', 'AZ', 'BX', 'BY', 'BZ', 'CX', 'CY', 'CZ'].map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-[#003E7E] border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 font-bold">SKU</th>
                      <th className="px-4 py-3 font-bold">Kategori</th>
                      <th className="px-4 py-3 font-bold">Principal</th>
                      <th className="px-4 py-3 font-bold text-right cursor-pointer" onClick={() => toggleSort('qty')}>
                        <span className="inline-flex items-center gap-1">Qty <ArrowUpDown className="w-3 h-3" /></span>
                      </th>
                      <th className="px-4 py-3 font-bold text-right cursor-pointer" onClick={() => toggleSort('netSales')}>
                        <span className="inline-flex items-center gap-1">Net Sales <ArrowUpDown className="w-3 h-3" /></span>
                      </th>
                      <th className="px-4 py-3 font-bold text-right cursor-pointer" onClick={() => toggleSort('marginPct')}>
                        <span className="inline-flex items-center gap-1">Margin % <ArrowUpDown className="w-3 h-3" /></span>
                      </th>
                      <th className="px-4 py-3 font-bold text-center">Kelas</th>
                      <th className="px-4 py-3 font-bold">Rekomendasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {displaySkus.slice(0, 50).map((s) => (
                      <tr key={s.sku_id} className="hover:bg-blue-50/40">
                        <td className="px-4 py-2.5">
                          <div className="font-bold text-slate-900">{s.nama_produk}</div>
                          <div className="text-[11px] text-slate-500">{s.sku_id}</div>
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: getCategoryColor(s.kategori_clean) }} />
                            {s.kategori_clean}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">{s.nama_principal}</td>
                        <td className="px-4 py-2.5 text-right text-slate-800">{formatNum(s.qty)}</td>
                        <td className="px-4 py-2.5 text-right font-bold text-[#003E7E]">{formatRp(s.netSales)}</td>
                        <td className="px-4 py-2.5 text-right text-slate-800">{formatPct(s.marginPct)}</td>
                        <td className="px-4 py-2.5 text-center">
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-[#005BAA] font-bold text-[11px] border border-blue-200">
                            {s.kelas}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-slate-700 font-medium">{s.rekomendasi}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 2: EFEKTIVITAS PROMOSI                                         */}
        {/* ================================================================== */}
        {activeTab === 'promo' && (
          <div className="space-y-5">
            <section className="bg-white rounded-xl p-5 shadow-sm border border-slate-200">
              <div className="mb-3">
                <h2 className="text-base font-extrabold text-[#003E7E]">Daily Net Sales Trend: Promo vs Regular</h2>
                <p className="text-xs text-slate-500">Perbandingan omzet harian sepanjang periode H2 2026</p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.dailyList} margin={{ top: 10, right: 16, bottom: 5, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="tanggal" tick={{ fontSize: 10, fill: '#64748B' }} minTickGap={30} />
                    <YAxis tickFormatter={(v) => `${Math.round(v / 1_000_000)}Jt`} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <ReferenceArea x1="2026-11-10" x2="2026-11-12" fill="#FEE2E2" fillOpacity={0.6} />
                    <Tooltip formatter={(val) => formatRpFull(val)} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Line type="monotone" dataKey="regularSales" name="Regular Sales" stroke="#005BAA" dot={false} strokeWidth={2} />
                    <Line type="monotone" dataKey="promoSales" name="Promo Sales" stroke="#ED1C24" dot={false} strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* WHAT-IF PROMO SIMULATOR */}
            <section className="bg-white rounded-xl p-5 shadow-sm border border-slate-200 border-t-4 border-t-[#FFCD00]">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-extrabold text-[#003E7E]">What-If Promo Margin Simulator</h2>
                  <p className="text-xs text-slate-500">
                    Simulasi cepat negosiasi subsidi Principal berdasarkan margin dasar ({formatPct(analytics.grossMarginPct)})
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold border ${simResult.tone}`}>
                  {simResult.label}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 items-center">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600 font-semibold">Diskon Konsumen</span>
                    <span className="font-bold text-[#D91620]">{simDiskon}%</span>
                  </div>
                  <input type="range" min="5" max="50" value={simDiskon} onChange={(e) => setSimDiskon(Number(e.target.value))} className="w-full accent-[#D91620]" />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600 font-semibold">Subsidi Principal</span>
                    <span className="font-bold text-[#005BAA]">{simSubsidi}%</span>
                  </div>
                  <input type="range" min="0" max="35" value={simSubsidi} onChange={(e) => setSimSubsidi(Number(e.target.value))} className="w-full accent-[#005BAA]" />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600 font-semibold">Target Sales Uplift</span>
                    <span className="font-bold text-emerald-700">+{simUplift}%</span>
                  </div>
                  <input type="range" min="0" max="100" value={simUplift} onChange={(e) => setSimUplift(Number(e.target.value))} className="w-full accent-[#10B981]" />
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Effective Margin:</span>
                    <span className="font-bold text-[#003E7E]">{formatPct(simResult.effMargin)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Min. Subsidi Break-Even:</span>
                    <span className="font-bold text-[#D91620]">{formatPct(simResult.breakEvenSubsidi)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Indeks Revenue:</span>
                    <span className="font-bold text-slate-900">{simResult.projectedSalesIdx.toFixed(1)}</span>
                  </div>
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200">
                <h2 className="text-base font-extrabold text-[#003E7E] mb-3">Promo Sales vs Gross Profit</h2>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.promoList} margin={{ top: 10, right: 10, bottom: 10, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="nama_promo" tick={{ fontSize: 10, fill: '#64748B' }} />
                      <YAxis tickFormatter={(v) => `${Math.round(v / 1_000_000)}Jt`} tick={{ fontSize: 11, fill: '#64748B' }} />
                      <Tooltip formatter={(val) => formatRpFull(val)} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="netSales" name="Promo Sales" fill="#005BAA" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="grossProfit" name="Gross Profit" radius={[4, 4, 0, 0]}>
                        {analytics.promoList.map((entry) => (
                          <Cell key={entry.promo_id} fill={entry.grossProfit < 0 ? '#ED1C24' : '#10B981'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-200">
                  <h2 className="text-base font-extrabold text-[#003E7E]">Promo Action Scorecard</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-[#003E7E] border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3 font-bold">Event</th>
                        <th className="px-4 py-3 font-bold text-right">Diskon</th>
                        <th className="px-4 py-3 font-bold text-right">Subsidi</th>
                        <th className="px-4 py-3 font-bold text-right">Profit</th>
                        <th className="px-4 py-3 font-bold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {analytics.promoList.map((p) => (
                        <tr key={p.promo_id} className="hover:bg-blue-50/40">
                          <td className="px-4 py-2.5 font-bold text-slate-900">{p.nama_promo}</td>
                          <td className="px-4 py-2.5 text-right text-slate-600">{p.diskon_pct}%</td>
                          <td className="px-4 py-2.5 text-right text-slate-600">{p.subsidi_pct}%</td>
                          <td className={`px-4 py-2.5 text-right font-bold ${p.grossProfit < 0 ? 'text-[#D91620]' : 'text-[#003E7E]'}`}>
                            {formatRp(p.grossProfit)}
                          </td>
                          <td className="px-4 py-2.5">
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                              p.grossProfit < 0
                                ? 'bg-red-50 text-[#D91620] border-red-200'
                                : p.status === 'Scale Up'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-blue-50 text-[#005BAA] border-blue-200'
                            }`}>
                              {p.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 3: GOVERNANCE & MASTER DATA                                    */}
        {/* ================================================================== */}
        {activeTab === 'governance' && (
          <div className="space-y-5">
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 border-t-4 border-t-[#005BAA]">
                <div className="text-[11px] font-bold uppercase text-slate-500">Total Baris Mentah</div>
                <div className="text-2xl font-extrabold text-[#003E7E] mt-1">{formatNum(processed.audit.totalRaw)}</div>
              </div>
              <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 border-t-4 border-t-[#10B981]">
                <div className="text-[11px] font-bold uppercase text-slate-500">Baris Valid (Clean)</div>
                <div className="text-2xl font-extrabold text-emerald-700 mt-1">{formatPct(processed.audit.cleanPct)}</div>
              </div>
              <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 border-t-4 border-t-[#FFCD00]">
                <div className="text-[11px] font-bold uppercase text-slate-500">Orphan SKU Terdeteksi</div>
                <div className="text-2xl font-extrabold text-[#003E7E] mt-1">{formatNum(processed.audit.orphanRows)}</div>
              </div>
              <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 border-t-4 border-t-[#ED1C24]">
                <div className="text-[11px] font-bold uppercase text-slate-500">Anomali Price &lt; HPP</div>
                <div className="text-2xl font-extrabold text-[#D91620] mt-1">{formatNum(processed.audit.priceAnomalies)}</div>
              </div>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200">
                <h2 className="text-base font-extrabold text-[#003E7E] mb-3">Distribusi Net Sales per Klaster Toko</h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.clusterList}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="klaster" tick={{ fontSize: 11, fill: '#475569' }} />
                      <YAxis tickFormatter={(v) => `${Math.round(v / 1_000_000)}Jt`} tick={{ fontSize: 11, fill: '#64748B' }} />
                      <Tooltip formatter={(val) => formatRpFull(val)} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                      <Bar dataKey="netSales" name="Net Sales" fill="#005BAA" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="grossProfit" name="Gross Profit" fill="#ED1C24" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-200">
                  <h2 className="text-base font-extrabold text-[#003E7E]">Master Principal &amp; Supplier</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-[#003E7E] border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3 font-bold">Principal</th>
                        <th className="px-4 py-3 font-bold text-right">Lead Time</th>
                        <th className="px-4 py-3 font-bold text-right">MOQ</th>
                        <th className="px-4 py-3 font-bold text-right">Rebate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {Array.from(processed.supplierMap.values()).map((s) => (
                        <tr key={s.supplier_id} className="hover:bg-blue-50/40">
                          <td className="px-4 py-2.5 font-bold text-slate-900">{s.nama_principal}</td>
                          <td className="px-4 py-2.5 text-right text-slate-600">{s.lead_time_hari} hari</td>
                          <td className="px-4 py-2.5 text-right text-slate-600">{formatNum(s.moq_pcs)} pcs</td>
                          <td className="px-4 py-2.5 text-right font-bold text-[#005BAA]">{s.rebate_pct}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 4: PERFORMA TOKO & OOS                                         */}
        {/* ================================================================== */}
        {activeTab === 'toko' && (
          <div className="space-y-5">
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 border-t-4 border-t-[#ED1C24]">
                <div className="text-[11px] font-bold uppercase text-slate-500">Est. Lost Sales (OOS)</div>
                <div className="text-2xl font-extrabold text-[#D91620] mt-1">{formatRp(analytics.totalEstLostSales)}</div>
                <div className="text-[11px] text-slate-500 mt-1">Berdasarkan rata-rata penjualan harian normal</div>
              </div>
              <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 border-t-4 border-t-[#FFCD00]">
                <div className="text-[11px] font-bold uppercase text-slate-500">Hero SKU Terdampak OOS</div>
                <div className="text-2xl font-extrabold text-[#003E7E] mt-1">{analytics.heroOosCount} SKU</div>
                <div className="text-[11px] text-slate-500 mt-1">Prioritas replenishment kelas AX / AY</div>
              </div>
              <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 border-t-4 border-t-[#10B981]">
                <div className="text-[11px] font-bold uppercase text-slate-500">Rata-rata OOS Rate</div>
                <div className="text-2xl font-extrabold text-[#003E7E] mt-1">{formatPct2(analytics.oosRatePct)}</div>
                <div className="text-[11px] text-slate-500 mt-1">Target internal ritel &lt; 1,5%</div>
              </div>
            </section>

            <section className="bg-white rounded-xl p-5 shadow-sm border border-slate-200">
              <h2 className="text-base font-extrabold text-[#003E7E] mb-3">Store Performance Ranking</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.storeList}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="kode_toko" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis tickFormatter={(v) => `${Math.round(v / 1_000_000)}Jt`} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip formatter={(val) => formatRpFull(val)} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="netSales" name="Net Sales" fill="#005BAA" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="grossProfit" name="Gross Profit" fill="#ED1C24" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#D91620]" />
                <h2 className="text-base font-extrabold text-[#003E7E]">OOS Risk Monitor (Diurutkan dari Kerugian Terbesar)</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-[#003E7E] border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 font-bold">SKU</th>
                      <th className="px-4 py-3 font-bold text-center">Kelas</th>
                      <th className="px-4 py-3 font-bold text-right">Kejadian OOS</th>
                      <th className="px-4 py-3 font-bold text-right">Est. Lost Sales</th>
                      <th className="px-4 py-3 font-bold text-right">Est. Lost Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {analytics.oosRiskList.slice(0, 20).map((s) => (
                      <tr key={s.sku_id} className="hover:bg-red-50/40">
                        <td className="px-4 py-2.5">
                          <div className="font-bold text-slate-900">{s.nama_produk}</div>
                          <div className="text-[11px] text-slate-500">{s.sku_id} · {s.kategori_clean}</div>
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-[#005BAA] font-bold text-[11px] border border-blue-200">
                            {s.kelas}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-slate-800">{s.oosEvents}x</td>
                        <td className="px-4 py-2.5 text-right font-bold text-[#D91620]">{formatRp(s.estLostSales)}</td>
                        <td className="px-4 py-2.5 text-right text-slate-700">{formatRp(s.estLostProfit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}