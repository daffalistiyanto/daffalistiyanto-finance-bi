import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  Coffee,
  Utensils,
  Wifi,
  Gamepad2,
  Flame,
  Wallet,
  QrCode,
  Banknote,
  TrendingUp,
  ChevronDown,
  Layers,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import AnimatedNumber from '../components/AnimatedNumber';
import { formatRupiah } from '../utils/parser';

const TIMEFRAME_LABELS = {
  '7D': '7D',
  '1M': '1M',
  '3M': '3M',
  ALL: 'ALL',
};

function getItemIcon(name = '') {
  const lower = name.toLowerCase();
  if (lower.includes('kopi')) return Coffee;
  if (lower.includes('rokok')) return Flame;
  if (lower.includes('makan') || lower.includes('nasi') || lower.includes('mie') || lower.includes('konsumsi'))
    return Utensils;
  if (lower.includes('data') || lower.includes('pulsa') || lower.includes('internet')) return Wifi;
  if (lower.includes('nongkrong') || lower.includes('bioskop') || lower.includes('hiburan')) return Gamepad2;
  return Layers;
}

function CustomAreaTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0].payload;
  const net = data.net || 0;
  return (
    <div className="rounded-2xl bg-[#191620]/95 backdrop-blur-xl border border-white/[0.12] px-4 py-3 shadow-2xl min-w-[200px]">
      <p className="text-[11px] font-medium text-gray-400 mb-1.5">{data.fullDate}</p>
      <div className="flex items-center justify-between gap-4 mb-1">
        <span className="text-sm font-bold text-white">{formatRupiah(data.cumulativeBalance)}</span>
        <span
          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
            net >= 0 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
          }`}
        >
          {net >= 0 ? '+' : ''}
          {formatRupiah(net, { compact: true })}
        </span>
      </div>
      <div className="pt-1.5 mt-1.5 border-t border-white/[0.08] space-y-1 text-[11px]">
        <div className="flex justify-between text-emerald-400">
          <span>Pemasukkan</span>
          <span className="font-semibold">{formatRupiah(data.income)}</span>
        </div>
        <div className="flex justify-between text-rose-400">
          <span>Pengeluaran</span>
          <span className="font-semibold">{formatRupiah(data.expense)}</span>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const {
    timeframeTransactions,
    summaryMetrics,
    dailySeries,
    smartInsights,
    timeframe,
    setTimeframe,
    setActivePage,
    setIsAiDrawerOpen,
    setSearchQuery,
    userProfile,
    isLoadingSync,
  } = useFinance();

  const [watchlistTab, setWatchlistTab] = useState('terbesar'); // 'terbesar' | 'sering' | 'kategori'
  const [heroDropdownOpen, setHeroDropdownOpen] = useState(false);

  const watchlistItems = useMemo(() => {
    const expenses = timeframeTransactions.filter((t) => t.tipe === 'Pengeluaran');
    const totalExpense = expenses.reduce((s, t) => s + t.nominal, 0) || 1;

    if (watchlistTab === 'kategori') {
      const catMap = new Map();
      for (const t of expenses) {
        const cur = catMap.get(t.kategori) || { name: t.kategori, sub: `${t.kategori}`, total: 0, count: 0 };
        cur.total += t.nominal;
        cur.count += 1;
        catMap.set(t.kategori, cur);
      }
      return Array.from(catMap.values())
        .sort((a, b) => b.total - a.total)
        .slice(0, 4)
        .map((c) => ({
          ...c,
          sub: `${c.count} transaksi`,
          pct: ((c.total / totalExpense) * 100).toFixed(1),
        }));
    }

    const itemMap = new Map();
    for (const t of expenses) {
      const cur = itemMap.get(t.keterangan) || {
        name: t.keterangan,
        sub: t.kategori,
        total: 0,
        count: 0,
      };
      cur.total += t.nominal;
      cur.count += 1;
      itemMap.set(t.keterangan, cur);
    }

    const arr = Array.from(itemMap.values());
    if (watchlistTab === 'sering') {
      arr.sort((a, b) => b.count - a.count || b.total - a.total);
    } else {
      arr.sort((a, b) => b.total - a.total);
    }

    return arr.slice(0, 4).map((item) => ({
      ...item,
      pct: ((item.total / totalExpense) * 100).toFixed(1),
    }));
  }, [timeframeTransactions, watchlistTab]);

  const isPositiveDelta = summaryMetrics.netDeltaPct >= 0;

  return (
    <div className="space-y-4">
      {isLoadingSync && (
        <div className="rounded-2xl bg-[#151318] border border-[#C4A7E7]/20 px-4 py-2.5 flex items-center gap-3 animate-pulse">
          <div className="w-2.5 h-2.5 rounded-full bg-[#C4A7E7]" />
          <span className="text-xs text-[#E9DDFA]">
            Menyinkronkan data live dari Google Sheets... Menampilkan cache lokal sementara.
          </span>
        </div>
      )}

      {/* Top Bento Grid (3 Columns on xl) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Column 1 (4 cols): Hero KPI + Smart BI Insight */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {/* Hero KPI Card */}
          <div className="hero-glow-card rounded-[22px] p-5 flex flex-col justify-between min-h-[188px]">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-300">Saldo Bersih</span>
              <div className="relative">
                <button
                  onClick={() => setHeroDropdownOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.1] text-xs font-medium text-gray-200 transition-colors"
                >
                  <span>{TIMEFRAME_LABELS[timeframe]}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                </button>
                {heroDropdownOpen && (
                  <div className="absolute right-0 mt-1.5 w-24 rounded-xl bg-[#1E1B24] border border-white/[0.12] py-1 shadow-xl z-20">
                    {Object.keys(TIMEFRAME_LABELS).map((tf) => (
                      <button
                        key={tf}
                        onClick={() => {
                          setTimeframe(tf);
                          setHeroDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3 py-1.5 text-xs font-medium hover:bg-white/[0.06] ${
                          timeframe === tf ? 'text-[#C4A7E7]' : 'text-gray-300'
                        }`}
                      >
                        {tf}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="my-3">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h3 className="text-3xl sm:text-[32px] font-extrabold tracking-tight text-white">
                  <AnimatedNumber
                    value={summaryMetrics.netBalance}
                    compact={userProfile.compactNumbers}
                  />
                </h3>
                <span
                  className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                    isPositiveDelta
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-rose-500/15 text-rose-400'
                  }`}
                >
                  {isPositiveDelta ? (
                    <ArrowUpRight className="w-3 h-3" />
                  ) : (
                    <ArrowDownRight className="w-3 h-3" />
                  )}
                  {isPositiveDelta ? '+' : ''}
                  {summaryMetrics.netDeltaPct.toFixed(1)}%
                </span>
              </div>
            </div>

            {/* Mini Summary Pills: Pemasukkan & Pengeluaran */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="rounded-xl bg-black/30 border border-white/[0.06] px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-gray-400">Total Pemasukkan</p>
                <p className="text-xs sm:text-sm font-bold text-emerald-400 mt-0.5 truncate">
                  <AnimatedNumber value={summaryMetrics.totalIncome} compact={userProfile.compactNumbers} />
                </p>
              </div>
              <div className="rounded-xl bg-black/30 border border-white/[0.06] px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-gray-400">Total Pengeluaran</p>
                <p className="text-xs sm:text-sm font-bold text-rose-400 mt-0.5 truncate">
                  <AnimatedNumber value={summaryMetrics.totalExpense} compact={userProfile.compactNumbers} />
                </p>
              </div>
            </div>
          </div>

          {/* Smart BI Insight Card */}
          <div className="ai-insight-glow-card rounded-[22px] p-5 flex flex-col justify-between min-h-[186px]">
            <div className="text-center">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#C4A7E7] mb-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>BI Financial Intelligence</span>
              </div>
              <h4 className="text-base font-bold text-white">Decisions Powered by Data</h4>
              <p className="text-xs text-gray-300/90 mt-2 leading-relaxed line-clamp-3">
                {smartInsights.headline}
              </p>
            </div>

            <div className="mt-4 flex justify-center">
              <button
                onClick={() => setIsAiDrawerOpen(true)}
                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#A88BFA]/70 to-[#C4A7E7]/70 hover:from-[#A88BFA] hover:to-[#C4A7E7] border border-white/20 text-xs font-bold text-white shadow-pillGlow transition-all hover:scale-[1.02] active:scale-[0.99]"
              >
                Explore AI Insights
              </button>
            </div>
          </div>
        </div>

        {/* Column 2 (4 cols): Top Pengeluaran / Watchlist */}
        <div className="lg:col-span-4 card-surface rounded-[22px] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-white">Top Pengeluaran</h3>
            <span className="text-[11px] text-gray-500">
              {timeframeTransactions.filter((t) => t.tipe === 'Pengeluaran').length} item
            </span>
          </div>

          {/* Segmented Filter Pills */}
          <div className="inline-flex items-center gap-1.5 mb-4">
            {[
              { id: 'terbesar', label: 'Terbesar' },
              { id: 'sering', label: 'Sering' },
              { id: 'kategori', label: 'Kategori' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setWatchlistTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                  watchlistTab === tab.id ? 'pill-active' : 'pill-inactive'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Watchlist Rows */}
          <div className="flex-1 flex flex-col justify-between divide-y divide-white/[0.05]">
            {watchlistItems.length === 0 ? (
              <div className="py-10 text-center text-xs text-gray-500">
                Tidak ada pengeluaran pada rentang waktu ini.
              </div>
            ) : (
              watchlistItems.map((item) => {
                const Icon = getItemIcon(item.name);
                return (
                  <button
                    key={item.name}
                    onClick={() => {
                      if (watchlistTab === 'kategori') {
                        setActivePage('kategori');
                      } else {
                        setSearchQuery(item.name);
                        setActivePage('riwayat');
                      }
                    }}
                    className="w-full py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 text-left group hover:bg-white/[0.02] rounded-xl px-1.5 -mx-1.5 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[#1E1B24] border border-white/[0.08] group-hover:border-[#C4A7E7]/30 flex items-center justify-center shrink-0 transition-colors">
                        <Icon className="w-4 h-4 text-[#C4A7E7]" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate group-hover:text-[#E9DDFA] transition-colors">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-gray-500 truncate">{item.sub}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-white">{formatRupiah(item.total)}</p>
                      <p className="text-[11px] font-medium text-[#C4A7E7]">
                        {item.count}x • {item.pct}%
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Column 3 (4 cols): Metode Bayar & Pos Utama (2x2 Grid) */}
        <div className="lg:col-span-4 card-surface rounded-[22px] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-white">Metode &amp; Pos Utama</h3>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setActivePage('kategori')}
                className="px-3 py-1 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-medium text-gray-300 hover:text-white transition-colors"
              >
                See all
              </button>
              <button
                onClick={() => setActivePage('kategori')}
                className="w-7 h-7 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] flex items-center justify-center text-gray-300 hover:text-white transition-colors"
                aria-label="Lihat detail kategori dan metode bayar"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 flex-1">
            {/* Card 1: Cash */}
            <button
              onClick={() => setActivePage('kategori')}
              className="mini-stat-card rounded-2xl p-3.5 text-left flex flex-col justify-between transition-all"
            >
              <div>
                <p className="text-base sm:text-lg font-bold text-white truncate">
                  <AnimatedNumber value={summaryMetrics.cashSpend} compact />
                </p>
                <p className="text-[11px] font-semibold text-amber-400 mt-0.5">
                  {summaryMetrics.cashShare.toFixed(1)}% dari belanja
                </p>
              </div>
              <div className="flex items-center justify-between mt-4 pt-2 border-t border-white/[0.05]">
                <div className="flex items-center gap-1.5">
                  <Banknote className="w-4 h-4 text-gray-400" />
                  <span className="text-xs font-semibold text-gray-200">Cash</span>
                </div>
                <span className="text-[10px] text-gray-500">Tunai</span>
              </div>
            </button>

            {/* Card 2: QRIS */}
            <button
              onClick={() => setActivePage('kategori')}
              className="mini-stat-card rounded-2xl p-3.5 text-left flex flex-col justify-between transition-all"
            >
              <div>
                <p className="text-base sm:text-lg font-bold text-white truncate">
                  <AnimatedNumber value={summaryMetrics.qrisSpend} compact />
                </p>
                <p className="text-[11px] font-semibold text-emerald-400 mt-0.5">
                  {summaryMetrics.qrisShare.toFixed(1)}% dari belanja
                </p>
              </div>
              <div className="flex items-center justify-between mt-4 pt-2 border-t border-white/[0.05]">
                <div className="flex items-center gap-1.5">
                  <QrCode className="w-4 h-4 text-[#C4A7E7]" />
                  <span className="text-xs font-semibold text-gray-200">QRIS</span>
                </div>
                <span className="text-[10px] text-gray-500">Digital</span>
              </div>
            </button>

            {/* Card 3: Rata-rata Harian */}
            <button
              onClick={() => setActivePage('arus-kas')}
              className="mini-stat-card rounded-2xl p-3.5 text-left flex flex-col justify-between transition-all"
            >
              <div>
                <p className="text-base sm:text-lg font-bold text-white truncate">
                  <AnimatedNumber value={summaryMetrics.avgDailySpend} compact />
                </p>
                <p className="text-[11px] font-semibold text-[#C4A7E7] mt-0.5">
                  per hari ({summaryMetrics.spanDays}h)
                </p>
              </div>
              <div className="flex items-center justify-between mt-4 pt-2 border-t border-white/[0.05]">
                <div className="flex items-center gap-1.5">
                  <Wallet className="w-4 h-4 text-gray-400" />
                  <span className="text-xs font-semibold text-gray-200">Avg/Hari</span>
                </div>
                <span className="text-[10px] text-gray-500">Burn</span>
              </div>
            </button>

            {/* Card 4: Rasio Tabungan */}
            <button
              onClick={() => setActivePage('prediksi-tabungan')}
              className="mini-stat-card rounded-2xl p-3.5 text-left flex flex-col justify-between transition-all"
            >
              <div>
                <p className="text-base sm:text-lg font-bold text-white">
                  <AnimatedNumber
                    value={summaryMetrics.savingsRate}
                    currency={false}
                    decimals={1}
                    suffix="%"
                  />
                </p>
                <p
                  className={`text-[11px] font-semibold mt-0.5 ${
                    summaryMetrics.savingsRate >= 20
                      ? 'text-emerald-400'
                      : summaryMetrics.savingsRate >= 0
                      ? 'text-amber-400'
                      : 'text-rose-400'
                  }`}
                >
                  {summaryMetrics.savingsRate >= 20
                    ? 'Sehat (Optimal)'
                    : summaryMetrics.savingsRate >= 0
                    ? 'Perlu Hemat'
                    : 'Defisit'}
                </p>
              </div>
              <div className="flex items-center justify-between mt-4 pt-2 border-t border-white/[0.05]">
                <div className="flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-semibold text-gray-200">Savings</span>
                </div>
                <span className="text-[10px] text-gray-500">Ratio</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Full-Width Area Chart: Performa Arus Kas */}
      <div className="card-surface rounded-[22px] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-white">Performa Saldo &amp; Arus Kas</h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Akumulasi saldo bersih harian sepanjang periode terpilih
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5">
            {Object.keys(TIMEFRAME_LABELS).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  timeframe === tf ? 'pill-active' : 'pill-inactive'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>

        <div className="h-[270px] sm:h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dailySeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="lavenderAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#C4A7E7" stopOpacity={0.38} />
                  <stop offset="55%" stopColor="#A88BFA" stopOpacity={0.12} />
                  <stop offset="100%" stopColor="#0D0C0F" stopOpacity={0.0} />
                </linearGradient>
                <filter id="lavenderGlow" height="200%">
                  <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                  <feMerge>
                    <feMergeNode in="coloredBlur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis
                dataKey="shortDate"
                stroke="#6B7280"
                tick={{ fill: '#9CA3AF', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                minTickGap={24}
              />
              <YAxis
                stroke="#6B7280"
                tick={{ fill: '#9CA3AF', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(val) => formatRupiah(val, { compact: true }).replace('Rp ', '')}
                width={58}
              />
              <Tooltip
                content={<CustomAreaTooltip />}
                cursor={{ stroke: 'rgba(196, 167, 231, 0.45)', strokeDasharray: '4 4', strokeWidth: 1.5 }}
              />
              <Area
                type="monotone"
                dataKey="cumulativeBalance"
                stroke="#C4A7E7"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#lavenderAreaGrad)"
                activeDot={{
                  r: 6,
                  fill: '#FFFFFF',
                  stroke: '#C4A7E7',
                  strokeWidth: 4,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
