import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import { Flame, TrendingUp, TrendingDown, Calendar, ArrowUpRight } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import AnimatedNumber from '../components/AnimatedNumber';
import { formatRupiah } from '../utils/parser';

function getWeekKey(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const startOfYear = new Date(y, 0, 1);
  const diffDays = Math.floor((date - startOfYear) / 86400000);
  const weekNum = Math.ceil((diffDays + startOfYear.getDay() + 1) / 7);
  return { key: `${y}-W${String(weekNum).padStart(2, '0')}`, label: `Mgg ${weekNum}` };
}

function getMonthKey(isoDate) {
  const [y, m] = isoDate.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return { key: `${y}-${m}`, label: `${months[parseInt(m, 10) - 1]} ${y.slice(2)}` };
}

function CashFlowTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const inc = payload.find((p) => p.dataKey === 'income')?.value || 0;
  const exp = payload.find((p) => p.dataKey === 'expense')?.value || 0;
  const net = inc - exp;
  return (
    <div className="rounded-2xl bg-[#191620]/95 backdrop-blur-xl border border-white/[0.12] px-4 py-3 shadow-2xl min-w-[190px]">
      <p className="text-xs font-semibold text-white mb-2">{label}</p>
      <div className="space-y-1 text-xs">
        <div className="flex justify-between gap-4 text-emerald-400">
          <span>Pemasukkan</span>
          <span className="font-bold">{formatRupiah(inc)}</span>
        </div>
        <div className="flex justify-between gap-4 text-rose-400">
          <span>Pengeluaran</span>
          <span className="font-bold">{formatRupiah(exp)}</span>
        </div>
        <div className="pt-1.5 mt-1.5 border-t border-white/[0.08] flex justify-between gap-4">
          <span className="text-gray-400">Net Arus Kas</span>
          <span className={`font-bold ${net >= 0 ? 'text-[#C4A7E7]' : 'text-rose-400'}`}>
            {formatRupiah(net, { withSign: true })}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function ArusKasPage() {
  const { timeframeTransactions, dailySeries, summaryMetrics } = useFinance();
  const [granularity, setGranularity] = useState('week'); // 'day' | 'week' | 'month'

  const groupedData = useMemo(() => {
    if (granularity === 'day') {
      return dailySeries.map((d) => ({
        label: d.shortDate,
        income: d.income,
        expense: d.expense,
      }));
    }

    const map = new Map();
    for (const t of timeframeTransactions) {
      const info = granularity === 'week' ? getWeekKey(t.isoDate) : getMonthKey(t.isoDate);
      if (!map.has(info.key)) {
        map.set(info.key, { key: info.key, label: info.label, income: 0, expense: 0 });
      }
      const bucket = map.get(info.key);
      if (t.tipe === 'Pemasukkan') bucket.income += t.nominal;
      else bucket.expense += t.nominal;
    }

    return Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
  }, [timeframeTransactions, dailySeries, granularity]);

  const surplusStats = useMemo(() => {
    const surplusDays = dailySeries.filter((d) => d.net >= 0).length;
    const deficitDays = dailySeries.filter((d) => d.net < 0).length;
    const burnRatio =
      summaryMetrics.avgDailyIncome > 0
        ? Math.min(150, (summaryMetrics.avgDailySpend / summaryMetrics.avgDailyIncome) * 100)
        : 100;
    return { surplusDays, deficitDays, burnRatio };
  }, [dailySeries, summaryMetrics]);

  return (
    <div className="space-y-4">
      {/* Top KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="card-surface rounded-[20px] p-5">
          <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
            <span>Rata-rata Pemasukkan / Hari</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-white">
            <AnimatedNumber value={summaryMetrics.avgDailyIncome} />
          </p>
          <p className="text-[11px] text-emerald-400 mt-1">
            Total masuk: {formatRupiah(summaryMetrics.totalIncome)}
          </p>
        </div>

        <div className="card-surface rounded-[20px] p-5">
          <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
            <span>Rata-rata Pengeluaran / Hari</span>
            <TrendingDown className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-2xl font-bold text-white">
            <AnimatedNumber value={summaryMetrics.avgDailySpend} />
          </p>
          <p className="text-[11px] text-rose-400 mt-1">
            Total keluar: {formatRupiah(summaryMetrics.totalExpense)}
          </p>
        </div>

        <div className="card-surface rounded-[20px] p-5">
          <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
            <span>Burn Rate vs Income</span>
            <Flame className="w-4 h-4 text-[#C4A7E7]" />
          </div>
          <p className="text-2xl font-bold text-white">
            <AnimatedNumber value={surplusStats.burnRatio} currency={false} decimals={1} suffix="%" />
          </p>
          <div className="w-full h-2 rounded-full bg-white/[0.06] mt-2.5 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                surplusStats.burnRatio <= 75
                  ? 'bg-gradient-to-r from-emerald-400 to-[#C4A7E7]'
                  : surplusStats.burnRatio <= 100
                  ? 'bg-amber-400'
                  : 'bg-rose-500'
              }`}
              style={{ width: `${Math.min(100, surplusStats.burnRatio)}%` }}
            />
          </div>
        </div>

        <div className="card-surface rounded-[20px] p-5">
          <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
            <span>Hari Surplus vs Defisit</span>
            <Calendar className="w-4 h-4 text-[#C4A7E7]" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-400">{surplusStats.surplusDays}</span>
            <span className="text-xs text-gray-500">surplus</span>
            <span className="text-gray-600">/</span>
            <span className="text-2xl font-bold text-rose-400">{surplusStats.deficitDays}</span>
            <span className="text-xs text-gray-500">defisit</span>
          </div>
          <p className="text-[11px] text-gray-400 mt-1">
            Dari {dailySeries.length} hari aktif bertransaksi
          </p>
        </div>
      </div>

      {/* Grouped Comparison Chart */}
      <div className="card-surface rounded-[22px] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-white">
              Perbandingan Pemasukkan vs. Pengeluaran
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Agregasi arus kas berdasarkan hari, minggu, atau bulan
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5">
            {[
              { id: 'day', label: 'Harian' },
              { id: 'week', label: 'Mingguan' },
              { id: 'month', label: 'Bulanan' },
            ].map((g) => (
              <button
                key={g.id}
                onClick={() => setGranularity(g.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  granularity === g.id ? 'pill-active' : 'pill-inactive'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={groupedData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }} barGap={6}>
              <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis
                dataKey="label"
                stroke="#6B7280"
                tick={{ fill: '#9CA3AF', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                stroke="#6B7280"
                tick={{ fill: '#9CA3AF', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(val) => formatRupiah(val, { compact: true }).replace('Rp ', '')}
                width={58}
              />
              <Tooltip content={<CashFlowTooltip />} cursor={{ fill: 'rgba(196, 167, 231, 0.06)' }} />
              <Legend
                wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                formatter={(v) => (v === 'income' ? 'Pemasukkan' : 'Pengeluaran')}
              />
              <Bar dataKey="income" name="income" fill="#34D399" radius={[8, 8, 0, 0]} maxBarSize={32} />
              <Bar dataKey="expense" name="expense" fill="#C4A7E7" radius={[8, 8, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Cumulative Balance Trend */}
      <div className="card-surface rounded-[22px] p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-white">Tren Saldo Kumulatif</h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Akumulasi saldo dari transaksi pertama hingga tanggal terbaru
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-400">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Saldo Akhir: {formatRupiah(summaryMetrics.allTimeNetBalance)}</span>
          </div>
        </div>

        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dailySeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="cumGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#A88BFA" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#0D0C0F" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis
                dataKey="shortDate"
                stroke="#6B7280"
                tick={{ fill: '#9CA3AF', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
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
                formatter={(value) => [formatRupiah(value), 'Saldo Kumulatif']}
                labelFormatter={(_, payload) => payload?.[0]?.payload?.fullDate || ''}
                contentStyle={{
                  backgroundColor: '#191620',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '14px',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="cumulativeBalance"
                stroke="#A88BFA"
                strokeWidth={2.5}
                fill="url(#cumGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
