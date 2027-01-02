import React, { useState, useMemo, useEffect } from 'react';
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
  Truck,
  Loader2,
  Sparkles,
  SlidersHorizontal
} from 'lucide-react';

// ============================================================================
// 1. KONFIGURASI WARNA & KONSTANTA
// ============================================================================

const CATEGORY_COLORS = {
  Beverages: '#005BAA',
  'Personal Care': '#7C3AED',
  'Home Care': '#10B981',
  Snacks: '#F97316',
  Dairy: '#F59E0B'
};

const MONTH_LABELS = {
  '07': { id: 'Jul', label: 'Juli 2026' },
  '08': { id: 'Agu', label: 'Agustus 2026' },
  '09': { id: 'Sep', label: 'September 2026' },
  '10': { id: 'Okt', label: 'Oktober 2026' },
  '11': { id: 'Nov', label: 'November 2026' },
  '12': { id: 'Des', label: 'Desember 2026' }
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

// ============================================================================
// 2. HELPER FORMAT INDONESIA & BADGE
// ============================================================================

const fmtNum = (val) => new Intl.NumberFormat('id-ID').format(Math.round(val || 0));

const fmtRpShort = (val) => {
  const abs = Math.abs(val || 0);
  const sign = (val || 0) < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2).replace('.', ',')} M`;
  if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace('.', ',')} Jt`;
  if (abs >= 1_000) return `${sign}Rp ${(abs / 1_000).toFixed(0)} rb`;
  return `${sign}Rp ${fmtNum(abs)}`;
};

const fmtRpFull = (val) => {
  const sign = (val || 0) < 0 ? '-' : '';
  return `${sign}Rp ${fmtNum(Math.abs(val || 0))}`;
};

const cleanCategory = (raw) => {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return 'Lainnya';
  return s
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
};

const getAbcBadgeStyle = (code) => {
  if (code === 'AX' || code === 'AY') return { label: 'Core Hero - Maintain', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  if (code === 'BX' || code === 'BY') return { label: 'Growth - Optimize Stock', cls: 'bg-blue-50 text-[#005BAA] border-blue-200' };
  if (code === 'AZ' || code === 'BZ') return { label: 'Monitor Safety Stock', cls: 'bg-amber-50 text-amber-800 border-amber-200' };
  return { label: 'Evaluate / Rationalize', cls: 'bg-rose-50 text-[#ED1C24] border-rose-200' };
};

const getPromoRecStyle = (rec) => {
  if (rec === 'Scale Up') return 'bg-emerald-600 text-white';
  if (rec === 'Maintain') return 'bg-[#005BAA] text-white';
  if (rec === 'Evaluate') return 'bg-[#FFCD00] text-[#1E293B]';
  if (rec === 'Renegotiate Subsidy') return 'bg-orange-500 text-white';
  return 'bg-[#ED1C24] text-white';
};

// Custom Tooltip for SKU Efficiency Quadrant Scatter Chart
const ScatterTooltip = ({ active, payload }) => {
  if (!active || !payload || !payload.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg p-3 text-xs space-y-1">
      <p className="font-bold text-[#003A70]">{d.name}</p>
      <p className="text-slate-500">
        {d.id} •{' '}
        <span style={{ color: CATEGORY_COLORS[d.category] || '#005BAA' }} className="font-semibold">
          {d.category}
        </span>
      </p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 pt-1 border-t border-slate-100">
        <span className="text-slate-500">Qty Terjual:</span>
        <span className="font-mono font-semibold text-right">{fmtNum(d.qty)} pcs</span>
        <span className="text-slate-500">Gross Margin:</span>
        <span className="font-mono font-semibold text-right">{d.margin.toFixed(1).replace('.', ',')}%</span>
        <span className="text-slate-500">GMROI:</span>
        <span className="font-mono font-semibold text-right">{d.gmroi.toFixed(1).replace('.', ',')}x</span>
        <span className="text-slate-500">OOS Rate:</span>
        <span className="font-mono font-semibold text-right">{d.oos.toFixed(1).replace('.', ',')}%</span>
      </div>
    </div>
  );
};

// Lightweight built-in CSV parser (no external papaparse dependency needed)
const parseCsvText = (text) => {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim() !== '');
  if (!lines.length) return [];

  const splitLine = (line) => {
    const result = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        result.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    result.push(cur);
    return result;
  };

  const headers = splitLine(lines[0]).map((h) => h.trim());
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const values = splitLine(lines[i]);
    const obj = {};
    for (let j = 0; j < headers.length; j++) {
      const raw = (values[j] ?? '').trim();
      const num = raw !== '' && !Number.isNaN(Number(raw)) ? Number(raw) : raw;
      obj[headers[j]] = raw === '' ? null : num;
    }
    rows.push(obj);
  }
  return rows;
};

// Supabase REST API loader (publishable key support, safe env lookup)
const getEnvVar = (key) => {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
      return import.meta.env[key];
    }
  } catch {
    // ignore
  }
  try {
    if (typeof process !== 'undefined' && process.env && process.env[key]) {
      return process.env[key];
    }
  } catch {
    // ignore
  }
  return '';
};

const SUPABASE_URL = getEnvVar('VITE_SUPABASE_URL');
const SUPABASE_ANON_KEY = getEnvVar('VITE_SUPABASE_ANON_KEY');

const fetchSupabaseTable = async (table) => {
  const pageSize = 1000;
  let offset = 0;
  let allRows = [];

  const headers = { apikey: SUPABASE_ANON_KEY };
  if (SUPABASE_ANON_KEY && !SUPABASE_ANON_KEY.startsWith('sb_publishable_')) {
    headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
  }

  while (true) {
    const res = await fetch(
      `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/${table}?select=*&limit=${pageSize}&offset=${offset}`,
      { headers }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${table}`);
    const batch = await res.json();
    allRows = allRows.concat(batch);
    if (batch.length < pageSize) break;
    offset += pageSize;
  }
  return allRows;
};
const loadCsv = async (path) => {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`HTTP ${res.status} loading ${path}`);
  const text = await res.text();
  return parseCsvText(text);
};
const IS_SUPABASE_CONNECTED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

// ============================================================================
// 4. MAIN APPLICATION COMPONENT (LIVE SUPABASE / CSV LOADER)
// ============================================================================

export default function App() {
  const [activeTab, setActiveTab] = useState('product');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Raw loaded data
  const [rawData, setRawData] = useState({
    facts: [],
    rawRowsCount: 0,
    orphanRowsCount: 0,
    priceBelowHppCount: 0,
    priceBelowHppSkus: [],
    masterSkuCount: 0,
    masterPrincipals: [],
    categoryVariants: {}
  });

  // Global Filters
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCluster, setSelectedCluster] = useState('All');
  const [selectedPeriod, setSelectedPeriod] = useState('All');
  const [selectedMechanism, setSelectedMechanism] = useState('All');

  // What-If Promo Simulator States (Tab 2)
  const [simDiscount, setSimDiscount] = useState(25);
  const [simSubsidy, setSimSubsidy] = useState(10);
  const [simUplift, setSimUplift] = useState(35);

  // Table Filters & Sort
  const [skuSearch, setSkuSearch] = useState('');
  const [skuAbcFilter, setSkuAbcFilter] = useState('All');
  const [skuRecFilter, setSkuRecFilter] = useState('All');
  const [skuRowLimit, setSkuRowLimit] = useState('Semua');
  const [skuSort, setSkuSort] = useState({ key: 'sales', dir: 'desc' });
  const [principalSearch, setPrincipalSearch] = useState('');
  const [principalSort, setPrincipalSort] = useState({ key: 'sales', dir: 'desc' });
  const [oosSearch, setOosSearch] = useState('');

  // Live Data Loader (Supabase REST API with automatic local CSV fallback)
  useEffect(() => {
    let mounted = true;
    async function fetchAll() {
      try {
        setLoading(true);
        let trx, prod, promo, supp;
        if (SUPABASE_URL && SUPABASE_ANON_KEY) {
          try {
            [trx, prod, promo, supp] = await Promise.all([
              fetchSupabaseTable('transaksi_harian'),
              fetchSupabaseTable('master_produk'),
              fetchSupabaseTable('kalender_promo'),
              fetchSupabaseTable('master_supplier_principal')
            ]);
          } catch (sbErr) {
            console.warn('Supabase gagal, fallback ke CSV lokal:', sbErr);
            [trx, prod, promo, supp] = await Promise.all([
              loadCsv('/data/transaksi_harian.csv'),
              loadCsv('/data/master_produk.csv'),
              loadCsv('/data/kalender_promo.csv'),
              loadCsv('/data/master_supplier_principal.csv')
            ]);
          }
        } else {
          [trx, prod, promo, supp] = await Promise.all([
            loadCsv('/data/transaksi_harian.csv'),
            loadCsv('/data/master_produk.csv'),
            loadCsv('/data/kalender_promo.csv'),
            loadCsv('/data/master_supplier_principal.csv')
          ]);
        }

        if (!mounted) return;

        // Build lookup maps
        const suppMap = {};
        supp.forEach((s) => {
          if (s.supplier_id) suppMap[s.supplier_id] = s;
        });

        const promoMap = {};
        promo.forEach((p) => {
          if (p.promo_id) promoMap[p.promo_id] = p;
        });

        const prodMap = {};
        const catVariants = {};
        const priceAnomalySkus = new Set();

        prod.forEach((p) => {
          if (!p.sku_id) return;
          const rawCat = String(p.kategori || '');
          const cleanCat = cleanCategory(rawCat);
          if (!catVariants[cleanCat]) catVariants[cleanCat] = new Set();
          catVariants[cleanCat].add(rawCat);

          const hpp = Number(p.hpp_satuan) || 0;
          const price = Number(p.harga_jual_normal) || 0;
          if (price < hpp && hpp > 0) priceAnomalySkus.add(p.sku_id);

          prodMap[p.sku_id] = {
            ...p,
            kategori_clean: cleanCat,
            hpp_satuan: hpp,
            harga_jual_normal: price
          };
        });

        // Clean & enrich transactions
        let orphanRows = 0;
        let priceBelowHppRows = 0;
        const facts = [];

        trx.forEach((r) => {
          const p = prodMap[r.sku_id];
          if (!p) {
            orphanRows += 1;
            return;
          }
          if (priceAnomalySkus.has(r.sku_id)) {
            priceBelowHppRows += 1;
            return;
          }

          const pr = r.promo_id ? promoMap[r.promo_id] : null;
          const sup = suppMap[p.supplier_id] || null;
          const qty = Number(r.qty_terjual) || 0;
          const stok = Number(r.stok_akhir_hari) || 0;
          const diskonPct = pr ? Number(pr.diskon_pct) || 0 : 0;
          const subsidiPct = pr ? Number(pr.subsidi_principal_pct) || 0 : 0;

          const grossSales = qty * p.harga_jual_normal;
          const diskonRp = grossSales * (diskonPct / 100);
          const netSales = grossSales - diskonRp;
          const cogs = qty * p.hpp_satuan;
          const subsidiRp = grossSales * (subsidiPct / 100);
          const profit = netSales - cogs + subsidiRp;

          const tgl = String(r.tanggal || '');
          const mm = tgl.slice(5, 7);
          const mInfo = MONTH_LABELS[mm] || { id: mm, label: tgl.slice(0, 7) };

          facts.push({
            tanggal: tgl,
            monthId: mInfo.id,
            cluster: r.klaster_toko || 'Unknown',
            store: r.kode_toko || '',
            skuId: r.sku_id,
            skuName: p.nama_produk || r.sku_id,
            category: p.kategori_clean,
            principal: sup?.nama_principal || p.supplier_id || 'Unknown',
            supplierId: p.supplier_id || '',
            promoId: pr ? pr.promo_id : null,
            promoName: pr ? pr.nama_promo : 'Regular (Non-Promo)',
            mechanism: pr ? pr.mekanisme : 'Regular',
            diskonPct,
            subsidiPct,
            qty,
            stok,
            hpp: p.hpp_satuan,
            price: p.harga_jual_normal,
            netSales,
            cogs,
            profit,
            isPromo: Boolean(pr),
            isOos: stok === 0
          });
        });

        const variantCounts = {};
        Object.keys(catVariants).forEach((k) => {
          variantCounts[k] = catVariants[k].size;
        });

        setRawData({
          facts,
          rawRowsCount: trx.length,
          orphanRowsCount: orphanRows,
          priceBelowHppCount: priceBelowHppRows,
          priceBelowHppSkus: Array.from(priceAnomalySkus),
          masterSkuCount: prod.length,
          masterPrincipals: supp,
          categoryVariants: variantCounts
        });
      } catch (err) {
        if (mounted) {
          setError(
            'Gagal memuat file CSV dari /data/*.csv. Pastikan 4 file CSV (transaksi_harian.csv, kalender_promo.csv, master_produk.csv, master_supplier_principal.csv) sudah ada di folder public/data/.'
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    fetchAll();
    return () => {
      mounted = false;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set(rawData.facts.map((f) => f.category));
    return ['All', ...Array.from(set).sort()];
  }, [rawData.facts]);

  const clusters = useMemo(() => {
    const set = new Set(rawData.facts.map((f) => f.cluster));
    return ['All', ...Array.from(set).sort()];
  }, [rawData.facts]);

  const mechanisms = useMemo(() => {
    const set = new Set(rawData.facts.filter((f) => f.isPromo).map((f) => f.mechanism));
    return ['All', ...Array.from(set).sort()];
  }, [rawData.facts]);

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

  // Apply Global Filters
  const filteredFacts = useMemo(() => {
    return rawData.facts.filter((f) => {
      if (selectedCategory !== 'All' && f.category !== selectedCategory) return false;
      if (selectedCluster !== 'All' && f.cluster !== selectedCluster) return false;
      if (selectedPeriod !== 'All' && f.monthId !== selectedPeriod) return false;
      return true;
    });
  }, [rawData.facts, selectedCategory, selectedCluster, selectedPeriod]);

  // Tab 1 KPIs calculated live
  const t1Kpi = useMemo(() => {
    let sales = 0;
    let profit = 0;
    let oosEvents = 0;
    const invByDay = {};

    filteredFacts.forEach((f) => {
      sales += f.netSales;
      profit += f.profit;
      if (f.isOos) oosEvents += 1;
      invByDay[f.tanggal] = (invByDay[f.tanggal] || 0) + f.stok * f.hpp;
    });

    const days = Object.values(invByDay);
    const avgDailyInv = days.length ? days.reduce((s, v) => s + v, 0) / days.length : 0;
    const marginPct = sales > 0 ? (profit / sales) * 100 : 0;
    const oosRate = filteredFacts.length > 0 ? (oosEvents / filteredFacts.length) * 100 : 0;
    const gmroi = avgDailyInv > 0 ? (profit * 2) / avgDailyInv : 0;

    return {
      sales,
      profit,
      marginPct,
      gmroi,
      oosEvents,
      totalRows: filteredFacts.length,
      oosRate
    };
  }, [filteredFacts]);

  // Live SKU Aggregation (ALL Active SKUs with ABC-XYZ + Est. Lost Sales OOS)
  const skuList = useMemo(() => {
    const map = {};
    const dailyBySku = {};

    filteredFacts.forEach((f) => {
      if (!map[f.skuId]) {
        map[f.skuId] = {
          id: f.skuId,
          name: f.skuName,
          category: f.category,
          principal: f.principal,
          qty: 0,
          sales: 0,
          profit: 0,
          oosDays: 0,
          rows: 0,
          invSum: 0,
          hpp: f.hpp,
          price: f.price
        };
      }
      const s = map[f.skuId];
      s.qty += f.qty;
      s.sales += f.netSales;
      s.profit += f.profit;
      if (f.isOos) s.oosDays += 1;
      s.rows += 1;
      s.invSum += f.stok;

      if (!dailyBySku[f.skuId]) dailyBySku[f.skuId] = {};
      dailyBySku[f.skuId][f.tanggal] = (dailyBySku[f.skuId][f.tanggal] || 0) + f.qty;
    });

    const arr = Object.values(map).map((s) => {
      const avgInvVal = s.rows > 0 ? (s.invSum / s.rows) * s.hpp : 0;
      const gmroi = avgInvVal > 0 ? (s.profit * 2) / avgInvVal : 0;
      const margin = s.sales > 0 ? (s.profit / s.sales) * 100 : 0;
      const oos = s.rows > 0 ? (s.oosDays / s.rows) * 100 : 0;

      // Est. Lost Sales & Profit (OOS)
      const availableDays = Math.max(1, s.rows - s.oosDays);
      const avgDailyQty = s.qty / availableDays;
      const estLostQty = s.oosDays * avgDailyQty;
      const estLostSales = estLostQty * s.price;
      const estLostProfit = estLostQty * Math.max(0, s.price - s.hpp);

      const vals = Object.values(dailyBySku[s.id] || {});
      const mean = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
      const variance = vals.length ? vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length : 0;
      const cv = mean > 0 ? Math.sqrt(variance) / mean : 99;
      const xyz = cv <= 0.5 ? 'X' : cv <= 0.9 ? 'Y' : 'Z';

      return { ...s, gmroi, margin, oos, xyz, estLostSales, estLostProfit };
    });

    arr.sort((a, b) => b.sales - a.sales);
    const totalSales = arr.reduce((sum, x) => sum + x.sales, 0) || 1;
    let cum = 0;
    return arr.map((s) => {
      cum += s.sales;
      const pct = (cum / totalSales) * 100;
      const abc = pct <= 70 ? 'A' : pct <= 90 ? 'B' : 'C';
      return { ...s, abcXyz: `${abc}${s.xyz}` };
    });
  }, [filteredFacts]);

  const totalEstLostSales = useMemo(() => skuList.reduce((s, x) => s + x.estLostSales, 0), [skuList]);
  const totalEstLostProfit = useMemo(() => skuList.reduce((s, x) => s + x.estLostProfit, 0), [skuList]);

  const filteredSkus = useMemo(() => {
    const q = skuSearch.trim().toLowerCase();
    return skuList.filter((s) => {
      const abcOk = skuAbcFilter === 'All' || s.abcXyz === skuAbcFilter;
      const recLabel = getAbcBadgeStyle(s.abcXyz).label;
      const recOk = skuRecFilter === 'All' || recLabel === skuRecFilter;
      const qOk =
        !q ||
        s.id.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.principal.toLowerCase().includes(q) ||
        s.abcXyz.toLowerCase().includes(q) ||
        recLabel.toLowerCase().includes(q);
      return abcOk && recOk && qOk;
    });
  }, [skuList, skuAbcFilter, skuRecFilter, skuSearch]);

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
    if (!filteredSkus.length) return 0;
    return Math.round(filteredSkus.reduce((s, x) => s + x.qty, 0) / filteredSkus.length);
  }, [filteredSkus]);

  const avgMargin = useMemo(() => {
    if (!filteredSkus.length) return 0;
    return Number((filteredSkus.reduce((s, x) => s + x.margin, 0) / filteredSkus.length).toFixed(1));
  }, [filteredSkus]);

  // Top 5 Principals Ranking
  const topPrincipals = useMemo(() => {
    const map = {};
    filteredFacts.forEach((f) => {
      if (!map[f.principal]) map[f.principal] = { name: f.principal, profit: 0, sales: 0 };
      map[f.principal].profit += f.profit;
      map[f.principal].sales += f.netSales;
    });
    return Object.values(map)
      .sort((a, b) => b.profit - a.profit)
      .slice(0, 5);
  }, [filteredFacts]);

  // Tab 2: Live Promo Events & Daily Trend
  const promoEvents = useMemo(() => {
    const map = {};
    filteredFacts.forEach((f) => {
      if (!f.isPromo) return;
      if (selectedMechanism !== 'All' && f.mechanism !== selectedMechanism) return;
      if (!map[f.promoId]) {
        map[f.promoId] = {
          id: f.promoId,
          name: f.promoName,
          month: f.monthId,
          mechanism: f.mechanism,
          discount: f.diskonPct,
          subsidy: f.subsidiPct,
          sales: 0,
          profit: 0
        };
      }
      map[f.promoId].sales += f.netSales;
      map[f.promoId].profit += f.profit;
    });
    return Object.values(map)
      .map((e) => {
        let rec = 'Maintain';
        if (e.profit < 0) rec = 'Stop / Renegotiate (Margin Dilutive)';
        else if (e.profit < 1_000_000) rec = 'Renegotiate Subsidy';
        else if (e.profit >= 5_500_000) rec = 'Scale Up';
        else if (e.discount >= 28) rec = 'Evaluate';
        return { ...e, rec };
      })
      .sort((a, b) => a.id.localeCompare(b.id));
  }, [filteredFacts, selectedMechanism]);

  const promoKpi = useMemo(() => {
    const sales = promoEvents.reduce((s, e) => s + e.sales, 0);
    const profit = promoEvents.reduce((s, e) => s + e.profit, 0);
    const profitableCount = promoEvents.filter((e) => e.profit >= 0).length;
    const dilutiveCount = promoEvents.filter((e) => e.profit < 0).length;

    const byDay = {};
    filteredFacts.forEach((f) => {
      if (!byDay[f.tanggal]) byDay[f.tanggal] = { total: 0, hasPromo: false };
      byDay[f.tanggal].total += f.netSales;
      if (f.isPromo) byDay[f.tanggal].hasPromo = true;
    });
    const regDays = Object.values(byDay).filter((d) => !d.hasPromo);
    const proDays = Object.values(byDay).filter((d) => d.hasPromo);
    const regAvg = regDays.length ? regDays.reduce((s, d) => s + d.total, 0) / regDays.length : 0;
    const proAvg = proDays.length ? proDays.reduce((s, d) => s + d.total, 0) / proDays.length : 0;
    const uplift = regAvg > 0 ? ((proAvg - regAvg) / regAvg) * 100 : 0;

    return { sales, profit, uplift, regAvg, proAvg, profitableCount, dilutiveCount, total: promoEvents.length };
  }, [promoEvents, filteredFacts]);

  // Executive Auto-Insight Data (Tab 1)
  const autoInsights = useMemo(() => {
    const topP = topPrincipals[0];
    const topPShare = topP && t1Kpi.profit > 0 ? (topP.profit / t1Kpi.profit) * 100 : 0;
    const heroOosCount = skuList.filter((s) => (s.abcXyz === 'AX' || s.abcXyz === 'AY') && s.oosDays > 0).length;
    return {
      topPrincipalName: topP ? topP.name : '-',
      topPrincipalShare: topPShare,
      heroOosCount,
      dilutiveEvents: promoKpi.dilutiveCount
    };
  }, [topPrincipals, t1Kpi.profit, skuList, promoKpi.dilutiveCount]);

  // What-If Promo Simulator Calculation (Tab 2)
  const simResult = useMemo(() => {
    const baseMargin = (t1Kpi.marginPct || 22) / 100;
    const disc = simDiscount / 100;
    const subs = simSubsidy / 100;
    const effMargin = disc < 1 ? (((1 - disc) - (1 - baseMargin) + subs) / (1 - disc)) * 100 : -100;
    const breakEvenSubsidy = Math.max(0, (disc - baseMargin) * 100);
    const projectedSales = promoKpi.regAvg * (1 + simUplift / 100);
    const projectedProfit = projectedSales * (effMargin / 100);
    let status = 'Sehat (Scale Up)';
    let statusCls = 'bg-emerald-100 text-emerald-800 border-emerald-200';
    if (effMargin < 0) {
      status = 'Margin Dilutive (Rugi)';
      statusCls = 'bg-rose-100 text-[#ED1C24] border-rose-200';
    } else if (effMargin < 10) {
      status = 'Tipis (Waspada)';
      statusCls = 'bg-amber-100 text-amber-800 border-amber-200';
    }
    return { effMargin, breakEvenSubsidy, projectedSales, projectedProfit, status, statusCls };
  }, [t1Kpi.marginPct, simDiscount, simSubsidy, simUplift, promoKpi.regAvg]);

  // Tab 4: Store Performance & Stockout (OOS) Alert
  const storePerformance = useMemo(() => {
    const map = {};
    filteredFacts.forEach((f) => {
      if (!f.store) return;
      if (!map[f.store]) {
        map[f.store] = {
          store: f.store,
          cluster: f.cluster,
          sales: 0,
          profit: 0,
          oosEvents: 0,
          rows: 0
        };
      }
      map[f.store].sales += f.netSales;
      map[f.store].profit += f.profit;
      if (f.isOos) map[f.store].oosEvents += 1;
      map[f.store].rows += 1;
    });
    return Object.values(map)
      .map((s) => ({
        ...s,
        salesJt: Number((s.sales / 1_000_000).toFixed(1)),
        profitJt: Number((s.profit / 1_000_000).toFixed(1)),
        marginPct: s.sales > 0 ? (s.profit / s.sales) * 100 : 0,
        oosRate: s.rows > 0 ? (s.oosEvents / s.rows) * 100 : 0
      }))
      .sort((a, b) => b.sales - a.sales);
  }, [filteredFacts]);

  const oosRiskList = useMemo(() => {
    const q = oosSearch.trim().toLowerCase();
    return [...skuList]
      .filter((s) => s.oosDays > 0)
      .filter((s) => {
        if (!q) return true;
        return (
          s.id.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.principal.toLowerCase().includes(q) ||
          s.abcXyz.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.estLostSales - a.estLostSales);
  }, [skuList, oosSearch]);

  const dailyTrendData = useMemo(() => {
    const byDay = {};
    filteredFacts.forEach((f) => {
      if (!byDay[f.tanggal]) {
        byDay[f.tanggal] = { date: f.tanggal.slice(5), fullDate: f.tanggal, total: 0, regular: 0, promo: 0, hasPromo: false };
      }
      byDay[f.tanggal].total += f.netSales;
      if (f.isPromo) {
        byDay[f.tanggal].promo += f.netSales;
        byDay[f.tanggal].hasPromo = true;
      } else {
        byDay[f.tanggal].regular += f.netSales;
      }
    });
    return Object.entries(byDay)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => ({
        date: v.date,
        regular: Number((v.regular / 1_000_000).toFixed(2)),
        promo: Number((v.total / 1_000_000).toFixed(2))
      }));
  }, [filteredFacts]);

  const promoChartData = useMemo(() => {
    return promoEvents.map((e) => ({
      shortName: `${e.id} ${e.name.replace('Promo ', '').slice(0, 10)}`,
      fullName: `${e.id} - ${e.name}`,
      salesJt: Number((e.sales / 1_000_000).toFixed(2)),
      profitJt: Number((e.profit / 1_000_000).toFixed(2)),
      rawProfit: e.profit
    }));
  }, [promoEvents]);

  // Tab 3: Governance & Master Data
  const categoryGovData = useMemo(() => {
    const map = {};
    filteredFacts.forEach((f) => {
      if (!map[f.category]) {
        map[f.category] = {
          name: f.category,
          sales: 0,
          skus: new Set(),
          rawVariants: rawData.categoryVariants[f.category] || 1,
          color: CATEGORY_COLORS[f.category] || '#005BAA'
        };
      }
      map[f.category].sales += f.netSales;
      map[f.category].skus.add(f.skuId);
    });
    return Object.values(map)
      .map((c) => ({
        name: c.name,
        salesJt: Number((c.sales / 1_000_000).toFixed(1)),
        skuCount: c.skus.size,
        rawVariants: c.rawVariants,
        color: c.color
      }))
      .sort((a, b) => b.salesJt - a.salesJt);
  }, [filteredFacts, rawData.categoryVariants]);

  const clusterDistData = useMemo(() => {
    const map = {};
    filteredFacts.forEach((f) => {
      if (!map[f.cluster]) map[f.cluster] = { name: f.cluster, sales: 0, profit: 0, stores: new Set() };
      map[f.cluster].sales += f.netSales;
      map[f.cluster].profit += f.profit;
      map[f.cluster].stores.add(f.store);
    });
    return Object.values(map)
      .map((c) => ({
        name: `${c.name} (${c.stores.size} Toko)`,
        salesJt: Number((c.sales / 1_000_000).toFixed(1)),
        marginJt: Number((c.profit / 1_000_000).toFixed(1))
      }))
      .sort((a, b) => b.salesJt - a.salesJt);
  }, [filteredFacts]);

  const masterPrincipalTable = useMemo(() => {
    const salesMap = {};
    const catMap = {};
    rawData.facts.forEach((f) => {
      salesMap[f.supplierId] = (salesMap[f.supplierId] || 0) + f.netSales;
      if (!catMap[f.supplierId]) catMap[f.supplierId] = f.category;
    });
    const q = principalSearch.trim().toLowerCase();
    const list = rawData.masterPrincipals
      .map((p) => ({
        code: p.supplier_id,
        name: p.nama_principal,
        distributor: p.nama_distributor,
        category: catMap[p.supplier_id] || 'Umum',
        leadTime: Number(p.lead_time_hari) || 0,
        moq: Number(p.moq_karton) || 0,
        rebatePct: Number(p.trading_term_rebate_pct) || 0,
        sales: salesMap[p.supplier_id] || 0
      }))
      .filter((p) => {
        const catOk = selectedCategory === 'All' || p.category === selectedCategory;
        const qOk =
          !q ||
          p.code.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          p.distributor.toLowerCase().includes(q);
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
  }, [rawData.masterPrincipals, rawData.facts, selectedCategory, principalSearch, principalSort]);

  const handleSkuSort = (key) => {
    setSkuSort((prev) => ({ key, dir: prev.key === key && prev.dir === 'asc' ? 'desc' : 'asc' }));
  };

  const handlePrincipalSort = (key) => {
    setPrincipalSort((prev) => ({ key, dir: prev.key === key && prev.dir === 'asc' ? 'desc' : 'asc' }));
  };

  const renderSortIcon = (activeKey, sortState) => {
    if (sortState.key !== activeKey) return <ArrowUpDown className="w-3 h-3 text-red-100" />;
    return sortState.dir === 'asc' ? <ArrowUp className="w-3 h-3 text-[#FFCD00]" /> : <ArrowDown className="w-3 h-3 text-[#FFCD00]" />;
  };

  const handleExportCSV = () => {
    let headers = [];
    let rows = [];
    let filename = 'Nusantara Mart_Analytics_H2_2026.csv';

    if (activeTab === 'product') {
      headers = ['SKU ID', 'Nama Produk', 'Kategori', 'Principal', 'ABC-XYZ', 'Qty', 'Sales (Rp)', 'GM %', 'GMROI', 'OOS Rate %'];
      rows = sortedSkus.map((s) => [s.id, `"${s.name}"`, s.category, `"${s.principal}"`, s.abcXyz, s.qty, Math.round(s.sales), s.margin.toFixed(2), s.gmroi.toFixed(2), s.oos.toFixed(2)].join(','));
      filename = 'Nusantara Mart_Efisiensi_Produk_Principal_H2_2026.csv';
    } else if (activeTab === 'promo') {
      headers = ['ID', 'Nama Event', 'Bulan', 'Mekanisme', 'Diskon %', 'Subsidi %', 'Sales (Rp)', 'Gross Profit (Rp)', 'Rekomendasi'];
      rows = promoEvents.map((e) => [e.id, `"${e.name}"`, e.month, e.mechanism, e.discount, e.subsidy, Math.round(e.sales), Math.round(e.profit), `"${e.rec}"`].join(','));
      filename = 'Nusantara Mart_Efektivitas_Promosi_H2_2026.csv';
    } else if (activeTab === 'stores') {
      headers = ['SKU ID', 'Nama Produk', 'Principal', 'ABC-XYZ', 'OOS Events', 'OOS Rate %', 'Est Lost Sales (Rp)', 'Est Lost Profit (Rp)'];
      rows = oosRiskList.map((s) => [s.id, `"${s.name}"`, `"${s.principal}"`, s.abcXyz, s.oosDays, s.oos.toFixed(2), Math.round(s.estLostSales), Math.round(s.estLostProfit)].join(','));
      filename = 'Nusantara Mart_OOS_Lost_Sales_H2_2026.csv';
    } else {
      headers = ['Kode', 'Principal', 'Distributor', 'Kategori', 'Lead Time (Hari)', 'MOQ (Karton)', 'Rebate %', 'Revenue Contribution (Rp)'];
      rows = masterPrincipalTable.map((p) => [p.code, `"${p.name}"`, `"${p.distributor}"`, p.category, p.leadTime, p.moq, p.rebatePct, Math.round(p.sales)].join(','));
      filename = 'Nusantara Mart_Master_Principal_Supplier_H2_2026.csv';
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

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F6FA] flex flex-col items-center justify-center p-6 text-center">
        <Loader2 className="w-10 h-10 text-[#ED1C24] animate-spin mb-3" />
        <h2 className="text-lg font-bold text-[#003A70]">Memuat Data Analytics Nusantara Mart...</h2>
        <p className="text-xs text-slate-500 mt-1">Sedang memproses transaksi, master produk, promo &amp; principal</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#F4F6FA] flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white border border-rose-200 rounded-xl shadow-sm p-6 max-w-md space-y-3">
          <AlertTriangle className="w-10 h-10 text-[#ED1C24] mx-auto" />
          <h2 className="text-base font-bold text-[#003A70]">Gagal Memuat File CSV</h2>
          <p className="text-xs text-slate-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-slate-800 font-sans flex flex-col">
      {/* 1. UNIFIED HEADER */}
      <div className="md:sticky md:top-0 z-50 shadow-sm">
        <header className="bg-gradient-to-r from-[#ED1C24] via-[#D61820] to-[#B8141B] text-white">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
            <div>
              <h1 className="text-base sm:text-xl font-extrabold tracking-tight text-white">
                Executive Product &amp; Promotion Analytics
              </h1>
              <p className="text-[11px] sm:text-xs text-red-50 flex items-center gap-1.5 mt-0.5">
                <Building2 className="w-3.5 h-3.5 shrink-0 text-[#FFCD00]" />
                <span>Product Analyst Specialist — Case Study: FMCG Minimarket Nasional</span>
              </p>
            </div>

            <div className="flex items-center gap-2 self-start md:self-center">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/15 border border-white/25 text-[11px] font-semibold text-white">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#FFCD00]" />
                {IS_SUPABASE_CONNECTED ? 'Live DB (Supabase)' : 'Live CSV'}: {fmtNum(rawData.facts.length)} Baris Bersih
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
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 border-b border-slate-100">
              <nav className="flex items-center gap-1 overflow-x-auto">
                {[
                  { id: 'product', label: '1. Efisiensi Produk & Principal', icon: BarChart3 },
                  { id: 'promo', label: '2. Efektivitas Promosi', icon: Tag },
                  { id: 'governance', label: '3. Governance & Master Data', icon: Database },
                  { id: 'stores', label: '4. Performa Toko & OOS', icon: Store }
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
                    {categories.map((c) => (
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
                    {clusters.map((c) => (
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
                    <option value="All">Semua Periode (H2 2026)</option>
                    {Object.values(MONTH_LABELS).map((m) => (
                      <option key={m.id} value={m.id}>{m.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. MAIN CONTENT */}
      <main className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 flex-1">
        {activeTab === 'product' && (
          <div className="space-y-5">
            {/* EXECUTIVE AUTO-INSIGHT BOX */}
            <section className="bg-gradient-to-r from-[#003A70] to-[#005BAA] text-white rounded-xl shadow-xs p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-2.5">
                <Sparkles className="w-4 h-4 text-[#FFCD00]" />
                <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#FFCD00]">
                  Executive Auto-Insight (Real-Time)
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs leading-relaxed">
                <div className="bg-white/10 rounded-lg p-3 border border-white/15">
                  <p className="font-bold text-[#FFCD00] mb-0.5">🏆 Top Profit Driver</p>
                  <p>
                    Principal <strong>{autoInsights.topPrincipalName}</strong> menyumbang{' '}
                    <strong>{autoInsights.topPrincipalShare.toFixed(1).replace('.', ',')}%</strong> dari total Gross Profit pada filter aktif.
                  </p>
                </div>
                <div className="bg-white/10 rounded-lg p-3 border border-white/15">
                  <p className="font-bold text-rose-200 mb-0.5">⚠️ Urgent OOS Alert</p>
                  <p>
                    Terdapat <strong>{autoInsights.heroOosCount} Hero SKU (AX/AY)</strong> pernah stok kosong dengan estimasi{' '}
                    <strong>Lost Sales {fmtRpShort(totalEstLostSales)}</strong>.
                  </p>
                </div>
                <div className="bg-white/10 rounded-lg p-3 border border-white/15">
                  <p className="font-bold text-emerald-200 mb-0.5">🏷️ Promo Health</p>
                  <p>
                    {autoInsights.dilutiveEvents > 0 ? (
                      <>
                        Waspada <strong>{autoInsights.dilutiveEvents} event promo</strong> bersifat <em>Margin Dilutive</em> (rugi profit) — perlu negosiasi ulang subsidi.
                      </>
                    ) : (
                      <>Seluruh event promo pada filter aktif menghasilkan <strong>Gross Profit positif</strong>.</>
                    )}
                  </p>
                </div>
              </div>
            </section>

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

            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl shadow-xs p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-[#003A70]">SKU Efficiency Quadrant (Qty Terjual vs Gross Margin %)</h2>
                    <p className="text-xs text-slate-500">Seluruh {filteredSkus.length} SKU aktif</p>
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
                  <span className="pointer-events-none absolute top-2 left-12 text-[10px] font-bold text-[#005BAA] bg-blue-50 px-1.5 py-0.5 rounded z-10">Margin Builders</span>
                  <span className="pointer-events-none absolute top-2 right-4 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded z-10">Star Products</span>
                  <span className="pointer-events-none absolute bottom-10 left-12 text-[10px] font-bold text-[#ED1C24] bg-rose-50 px-1.5 py-0.5 rounded z-10">Low Performers</span>
                  <span className="pointer-events-none absolute bottom-10 right-4 text-[10px] font-bold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded z-10">Cash Cows</span>
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 18, right: 20, bottom: 16, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis type="number" dataKey="qty" name="Qty" stroke="#64748B" fontSize={11} />
                      <YAxis type="number" dataKey="margin" name="Gross Margin %" stroke="#64748B" fontSize={11} unit="%" />
                      <ZAxis range={[60, 120]} />
                      <Tooltip content={<ScatterTooltip />} cursor={{ strokeDasharray: '3 3' }} />
                      <ReferenceLine x={avgQty} stroke="#64748B" strokeDasharray="4 4" label={{ value: `Avg ${avgQty}`, position: 'top', fontSize: 10, fill: '#475569' }} />
                      <ReferenceLine y={avgMargin} stroke="#64748B" strokeDasharray="4 4" label={{ value: `Avg ${avgMargin}%`, position: 'right', fontSize: 10, fill: '#475569' }} />
                      <Scatter data={filteredSkus}>
                        {filteredSkus.map((entry, idx) => (
                          <Cell key={idx} fill={CATEGORY_COLORS[entry.category] || '#005BAA'} fillOpacity={0.85} />
                        ))}
                      </Scatter>
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl shadow-xs p-5">
                <div className="mb-3">
                  <h2 className="text-sm sm:text-base font-bold text-[#003A70]">Top 5 Principal Profit Ranking</h2>
                  <p className="text-xs text-slate-500">Kontributor Gross Profit terbesar sesuai filter aktif</p>
                </div>
                <div className="w-full h-[320px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topPrincipals} layout="vertical" margin={{ left: 6, right: 20, top: 8, bottom: 8 }}>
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

            <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col gap-3 bg-slate-50/70">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-[#003A70]">ABC-XYZ Action Matrix &amp; SKU Recommendation</h2>
                    <p className="text-xs text-slate-500">
                      Menampilkan <strong className="text-[#003A70]">{displayedSkus.length}</strong> dari <strong className="text-[#003A70]">{sortedSkus.length}</strong> SKU (Total Aktif: {skuList.length} SKU)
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
                              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[sku.category] || '#005BAA' }} />
                              {sku.category}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-[#003A70] font-mono font-bold border border-slate-200">{sku.abcXyz}</span>
                          </td>
                          <td className="px-4 py-2.5 tabular-nums text-right text-slate-700 whitespace-nowrap">{fmtNum(sku.qty)}</td>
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

        {activeTab === 'promo' && (
          <div className="space-y-5">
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
                <p className="text-[11px] text-slate-500 mt-0.5">vs Reguler {fmtRpShort(promoKpi.regAvg)}/hari</p>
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
                <p className="text-[11px] text-[#ED1C24] font-medium mt-0.5">{promoKpi.dilutiveCount > 0 ? 'Perlu evaluasi subsidi' : 'Tidak ada pada filter'}</p>
              </div>
            </section>

            {/* WHAT-IF PROMO SIMULATOR */}
            <section className="bg-white border border-slate-200 border-l-4 border-l-[#005BAA] rounded-xl shadow-xs p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-[#003A70] flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-[#005BAA]" />
                    <span>What-If Promo &amp; Subsidy Simulator (Negosiasi Principal)</span>
                  </h2>
                  <p className="text-xs text-slate-500">
                    Simulasikan diskon &amp; subsidi principal secara instan berdasarkan Base Margin aktif ({(t1Kpi.marginPct || 0).toFixed(1).replace('.', ',')}%)
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold border self-start sm:self-center ${simResult.statusCls}`}>
                  {simResult.status}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                <div className="lg:col-span-7 space-y-3.5">
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="text-slate-700">Diskon ke Konsumen (%)</span>
                      <span className="text-[#ED1C24] font-mono">{simDiscount}%</span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="50"
                      value={simDiscount}
                      onChange={(e) => setSimDiscount(Number(e.target.value))}
                      className="w-full accent-[#ED1C24] cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="text-slate-700">Subsidi dari Principal (%)</span>
                      <span className="text-[#005BAA] font-mono">{simSubsidy}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="35"
                      value={simSubsidy}
                      onChange={(e) => setSimSubsidy(Number(e.target.value))}
                      className="w-full accent-[#005BAA] cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="text-slate-700">Target Sales Uplift (%)</span>
                      <span className="text-emerald-700 font-mono">+{simUplift}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={simUplift}
                      onChange={(e) => setSimUplift(Number(e.target.value))}
                      className="w-full accent-emerald-600 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <span className="text-[11px] font-semibold text-slate-500">Effective Margin %</span>
                    <p className={`text-xl font-extrabold tabular-nums mt-0.5 ${simResult.effMargin < 0 ? 'text-[#ED1C24]' : 'text-[#003A70]'}`}>
                      {simResult.effMargin.toFixed(1).replace('.', ',')}%
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <span className="text-[11px] font-semibold text-slate-500">Min. Subsidi Break-Even</span>
                    <p className="text-xl font-extrabold text-[#005BAA] tabular-nums mt-0.5">
                      {simResult.breakEvenSubsidy.toFixed(1).replace('.', ',')}%
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <span className="text-[11px] font-semibold text-slate-500">Proyeksi Sales / Hari</span>
                    <p className="text-sm font-extrabold text-[#003A70] tabular-nums mt-1">
                      {fmtRpShort(simResult.projectedSales)}
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <span className="text-[11px] font-semibold text-slate-500">Proyeksi Profit / Hari</span>
                    <p className={`text-sm font-extrabold tabular-nums mt-1 ${simResult.projectedProfit < 0 ? 'text-[#ED1C24]' : 'text-emerald-700'}`}>
                      {fmtRpShort(simResult.projectedProfit)}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl shadow-xs p-5">
                <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-[#003A70]">Daily Net Sales Trend: Promo vs Regular (Jul - Dec 2026)</h2>
                    <p className="text-xs text-slate-500">With reference bands showing major promo periods (JSM, Payday, 11.11, 12.12)</p>
                  </div>
                </div>
                <div className="w-full h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dailyTrendData} margin={{ top: 22, right: 20, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis dataKey="date" stroke="#64748B" fontSize={10} interval="preserveStartEnd" />
                      <YAxis stroke="#64748B" fontSize={10} tickFormatter={(v) => `Rp ${v} Jt`} />
                      <Tooltip formatter={(val, name) => [`Rp ${val} Jt`, name]} />
                      <Legend verticalAlign="top" align="right" wrapperStyle={{ fontSize: '12px', fontWeight: 600, paddingBottom: '12px' }} />

                      <ReferenceArea x1="08-01" x2="08-05" fill="#ED1C24" fillOpacity={0.12} label={{ value: 'JSM', position: 'top', fontSize: 10, fontWeight: 700, fill: '#003A70' }} />
                      <ReferenceArea x1="08-25" x2="08-29" fill="#ED1C24" fillOpacity={0.12} label={{ value: 'Payday', position: 'top', fontSize: 10, fontWeight: 700, fill: '#003A70' }} />
                      <ReferenceArea x1="11-09" x2="11-13" fill="#ED1C24" fillOpacity={0.12} label={{ value: '11.11', position: 'top', fontSize: 10, fontWeight: 700, fill: '#003A70' }} />
                      <ReferenceArea x1="12-10" x2="12-14" fill="#ED1C24" fillOpacity={0.12} label={{ value: '12.12', position: 'top', fontSize: 10, fontWeight: 700, fill: '#003A70' }} />

                      <Line type="linear" dataKey="promo" name="Promo Event" stroke="#C83E37" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                      <Line type="linear" dataKey="regular" name="Regular" stroke="#002F6C" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl shadow-xs p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-[#003A70]">Promo Sales vs Gross Profit per Event</h2>
                    <p className="text-xs text-slate-500">Merah = margin dilutive (rugi), Kuning = margin tipis</p>
                  </div>
                  <select
                    value={selectedMechanism}
                    onChange={(e) => setSelectedMechanism(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-700 outline-none cursor-pointer"
                  >
                    {mechanisms.map((m) => (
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

            <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
                <h2 className="text-sm sm:text-base font-bold text-[#003A70]">Promo Action Scorecard &amp; Recommendations</h2>
                <p className="text-xs text-slate-500">Menampilkan {promoEvents.length} event promo dari kalender_promo.csv</p>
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
                    {promoEvents.map((ev) => (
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

        {activeTab === 'governance' && (
          <div className="space-y-5">
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white border border-slate-200 border-t-4 border-t-[#005BAA] rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Raw Rows Audited</span>
                  <Database className="w-4 h-4 text-[#005BAA]" />
                </div>
                <p className="text-2xl font-extrabold text-[#003A70] tabular-nums mt-2">{fmtNum(rawData.rawRowsCount)}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">transaksi_harian.csv</p>
              </div>
              <div className="bg-white border border-slate-200 border-t-4 border-t-emerald-500 rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Clean Fact Rows</span>
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-2xl font-extrabold text-[#003A70] tabular-nums mt-2">{fmtNum(rawData.facts.length)}</p>
                <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                  {rawData.rawRowsCount > 0 ? ((rawData.facts.length / rawData.rawRowsCount) * 100).toFixed(1).replace('.', ',') : 0}% lolos validasi ETL
                </p>
              </div>
              <div className="bg-white border border-slate-200 border-t-4 border-t-[#005BAA] rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Master SKU</span>
                  <Package className="w-4 h-4 text-[#005BAA]" />
                </div>
                <p className="text-2xl font-extrabold text-[#003A70] tabular-nums mt-2">{fmtNum(rawData.masterSkuCount)} SKU</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{skuList.length} aktif terjual di H2</p>
              </div>
              <div className="bg-white border border-slate-200 border-t-4 border-t-[#FFCD00] rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Principal &amp; Supplier</span>
                  <Truck className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-2xl font-extrabold text-[#003A70] tabular-nums mt-2">{rawData.masterPrincipals.length}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">terdaftar di master governance</p>
              </div>
              <div className="bg-white border border-slate-200 border-t-4 border-t-[#ED1C24] rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Anomali Terdeteksi</span>
                  <FileWarning className="w-4 h-4 text-[#ED1C24]" />
                </div>
                <p className="text-2xl font-extrabold text-[#ED1C24] tabular-nums mt-2">
                  {fmtNum(rawData.orphanRowsCount + rawData.priceBelowHppCount)}
                </p>
                <p className="text-[11px] text-[#ED1C24] font-medium mt-0.5">
                  Orphan: {fmtNum(rawData.orphanRowsCount)} • Price&lt;HPP: {fmtNum(rawData.priceBelowHppCount)}
                </p>
              </div>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-5">
                <div className="mb-3">
                  <h2 className="text-sm sm:text-base font-bold text-[#003A70]">Kategori Standardization &amp; Revenue Share</h2>
                  <p className="text-xs text-slate-500">Hasil normalisasi TRIM + Proper Case dari master_produk.csv</p>
                </div>
                <div className="w-full h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryGovData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis dataKey="name" stroke="#475569" fontSize={11} fontWeight={600} />
                      <YAxis stroke="#64748B" fontSize={11} tickFormatter={(v) => `${v} Jt`} />
                      <Tooltip formatter={(val) => [`Rp ${val} Jt`, 'Net Sales']} />
                      <Bar dataKey="salesJt" name="Net Sales (Rp Jt)" radius={[6, 6, 0, 0]} maxBarSize={48}>
                        {categoryGovData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-5">
                <div className="mb-3">
                  <h2 className="text-sm sm:text-base font-bold text-[#003A70]">Distribusi Klaster Toko (Sales vs Profit)</h2>
                  <p className="text-xs text-slate-500">Perbandingan omzet &amp; gross profit antar klaster toko</p>
                </div>
                <div className="w-full h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={clusterDistData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis dataKey="name" stroke="#475569" fontSize={11} fontWeight={600} />
                      <YAxis stroke="#64748B" fontSize={11} tickFormatter={(v) => `${v} Jt`} />
                      <Tooltip formatter={(val, name) => [`Rp ${val} Jt`, name]} />
                      <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 600 }} />
                      <Bar dataKey="salesJt" name="Net Sales (Rp Jt)" fill="#005BAA" radius={[4, 4, 0, 0]} maxBarSize={42} />
                      <Bar dataKey="marginJt" name="Gross Profit (Rp Jt)" fill="#10B981" radius={[4, 4, 0, 0]} maxBarSize={42} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-[#003A70]">Master Principal &amp; Supplier Governance</h2>
                  <p className="text-xs text-slate-500">Menampilkan {masterPrincipalTable.length} principal dari master_supplier_principal.csv</p>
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
                        { k: 'name', l: 'Principal' },
                        { k: 'distributor', l: 'Distributor' },
                        { k: 'category', l: 'Kategori' },
                        { k: 'leadTime', l: 'Lead Time', right: true },
                        { k: 'moq', l: 'MOQ', right: true },
                        { k: 'rebatePct', l: 'Rebate %', right: true },
                        { k: 'sales', l: 'Revenue', right: true }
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
                    {masterPrincipalTable.map((p) => (
                      <tr key={p.code} className="hover:bg-[#005BAA]/5 transition-colors">
                        <td className="px-4 py-2.5 font-mono font-bold text-[#005BAA] whitespace-nowrap">{p.code}</td>
                        <td className="px-4 py-2.5 font-semibold text-slate-800 whitespace-nowrap">{p.name}</td>
                        <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{p.distributor}</td>
                        <td className="px-4 py-2.5 text-slate-700 whitespace-nowrap">{p.category}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-slate-700 whitespace-nowrap">{p.leadTime} hari</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-slate-700 whitespace-nowrap">{fmtNum(p.moq)} ktn</td>
                        <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-emerald-700 whitespace-nowrap">{p.rebatePct.toFixed(1).replace('.', ',')}%</td>
                        <td className="px-4 py-2.5 text-right tabular-nums font-bold text-[#003A70] whitespace-nowrap">{fmtRpShort(p.sales)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'stores' && (
          <div className="space-y-5">
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 border-t-4 border-t-[#005BAA] rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Toko Aktif</span>
                  <Store className="w-4 h-4 text-[#005BAA]" />
                </div>
                <p className="text-2xl font-extrabold text-[#003A70] tabular-nums mt-2">{storePerformance.length} Toko</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Sesuai filter klaster &amp; periode</p>
              </div>
              <div className="bg-white border border-slate-200 border-t-4 border-t-emerald-500 rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Top Store Sales</span>
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-2xl font-extrabold text-[#003A70] tabular-nums mt-2">
                  {storePerformance[0] ? storePerformance[0].store : '-'}
                </p>
                <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                  {storePerformance[0] ? `${fmtRpShort(storePerformance[0].sales)} (${storePerformance[0].cluster})` : '-'}
                </p>
              </div>
              <div className="bg-white border border-slate-200 border-t-4 border-t-[#ED1C24] rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Est. Lost Sales (OOS)</span>
                  <DollarSign className="w-4 h-4 text-[#ED1C24]" />
                </div>
                <p className="text-2xl font-extrabold text-[#ED1C24] tabular-nums mt-2">{fmtRpShort(totalEstLostSales)}</p>
                <p className="text-[11px] text-[#ED1C24] font-medium mt-0.5">Potensi Lost Profit: {fmtRpShort(totalEstLostProfit)}</p>
              </div>
              <div className="bg-white border border-slate-200 border-t-4 border-t-[#FFCD00] rounded-xl shadow-xs p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Kejadian OOS</span>
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-2xl font-extrabold text-[#003A70] tabular-nums mt-2">{fmtNum(t1Kpi.oosEvents)}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{oosRiskList.length} SKU pernah stok = 0</p>
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5">
              <div className="mb-3">
                <h2 className="text-sm sm:text-base font-bold text-[#003A70]">Store Performance Ranking (Net Sales vs Gross Profit)</h2>
                <p className="text-xs text-slate-500">Performa penjualan &amp; profit per kode toko</p>
              </div>
              <div className="w-full h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={storePerformance} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="store" stroke="#475569" fontSize={11} fontWeight={600} />
                    <YAxis stroke="#64748B" fontSize={11} tickFormatter={(v) => `${v} Jt`} />
                    <Tooltip formatter={(val, name) => [`Rp ${val} Jt`, name]} />
                    <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 600 }} />
                    <Bar dataKey="salesJt" name="Net Sales (Rp Jt)" fill="#005BAA" radius={[4, 4, 0, 0]} maxBarSize={36} />
                    <Bar dataKey="profitJt" name="Gross Profit (Rp Jt)" fill="#10B981" radius={[4, 4, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-[#003A70]">OOS Risk Monitor &amp; Est. Lost Sales (Rupiah)</h2>
                  <p className="text-xs text-slate-500">Diurutkan dari estimasi kehilangan omzet (Lost Sales Rp) terbesar</p>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2" />
                  <input
                    type="text"
                    value={oosSearch}
                    onChange={(e) => setOosSearch(e.target.value)}
                    placeholder="Cari SKU, produk, principal..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#005BAA]"
                  />
                </div>
              </div>
              <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-[#ED1C24] text-white z-10 text-[11px] uppercase font-bold">
                    <tr>
                      <th className="px-4 py-3 whitespace-nowrap">SKU ID</th>
                      <th className="px-4 py-3 whitespace-nowrap">Nama Produk</th>
                      <th className="px-4 py-3 whitespace-nowrap">Principal</th>
                      <th className="px-4 py-3 whitespace-nowrap">ABC-XYZ</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">OOS Events</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Est. Lost Sales</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Est. Lost Profit</th>
                      <th className="px-4 py-3 whitespace-nowrap">Prioritas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {oosRiskList.map((sku) => {
                      const isCritical = sku.abcXyz === 'AX' || sku.abcXyz === 'AY';
                      return (
                        <tr key={sku.id} className="hover:bg-[#005BAA]/5 transition-colors">
                          <td className="px-4 py-2.5 font-mono font-bold text-[#005BAA] whitespace-nowrap">{sku.id}</td>
                          <td className="px-4 py-2.5 font-semibold text-slate-800 whitespace-nowrap">{sku.name}</td>
                          <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{sku.principal}</td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-[#003A70] font-mono font-bold border border-slate-200">{sku.abcXyz}</span>
                          </td>
                          <td className="px-4 py-2.5 text-right tabular-nums text-slate-700 whitespace-nowrap">{fmtNum(sku.oosDays)}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums font-bold text-[#ED1C24] whitespace-nowrap">{fmtRpShort(sku.estLostSales)}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-amber-700 whitespace-nowrap">{fmtRpShort(sku.estLostProfit)}</td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${isCritical ? 'bg-[#ED1C24] text-white' : 'bg-amber-100 text-amber-800'}`}>
                              {isCritical ? 'Kritis (Hero SKU)' : 'Monitor'}
                            </span>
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
      </main>

      <footer className="bg-white border-t border-slate-200 mt-6">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 text-center text-[11px] text-slate-500">
          Data Source: {IS_SUPABASE_CONNECTED ? (
            <>Live PostgreSQL Database (<strong className="text-[#003A70]">Supabase REST API</strong>)</>
          ) : (
            <>Live CSV (<strong className="text-[#003A70]">transaksi_harian.csv, master_produk.csv, kalender_promo.csv, master_supplier_principal.csv</strong>)</>
          )} • Product Analyst Specialist Portfolio
        </div>
      </footer>
    </div>
  );
}
