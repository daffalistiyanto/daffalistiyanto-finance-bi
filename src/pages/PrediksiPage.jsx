import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Sparkles, SlidersHorizontal, TrendingUp, RotateCcw, Wallet } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { buildForecast } from '../utils/forecasting';
import AnimatedNumber from '../components/AnimatedNumber';
import { formatRupiah } from '../utils/parser';

const DEFAULT_HABITS = [
  { key: 'kopi', label: 'Kurangi Beli Kopi', hint: 'Hemat jajan kopi harian' },
  { key: 'rokok', label: 'Kurangi Beli Rokok', hint: 'Potong belanja rokok' },
  { key: 'nongkrong', label: 'Batasi Nongkrong Warkop / Hiburan', hint: 'Kendalikan pos nongkrong' },
];

export default function PrediksiPage() {
  const { transactions } = useFinance();
  const [horizonDays, setHorizonDays] = useState(30); // 7 | 30 | 90
  const [habitAdjustments, setHabitAdjustments] = useState({
    kopi: 25,
    rokok: 20,
    nongkrong: 15,
  });

  const forecast = useMemo(
    () =>
      buildForecast({
        transactions,
        horizonDays,
        habitAdjustments,
      }),
    [transactions, horizonDays, habitAdjustments]
  );

  // Detect dynamic spend totals for each habit keyword
  const habitTotals = useMemo(() => {
    const expenses = transactions.filter((t) => t.tipe === 'Pengeluaran');
    const result = {};
    for (const h of DEFAULT_HABITS) {
      result[h.key] = expenses
        .filter(
          (t) =>
            t.keterangan.toLowerCase().includes(h.key) ||
            t.kategori.toLowerCase().includes(h.key)
        )
        .reduce((acc, t) => acc + t.nominal, 0);
    }
    return result;
  }, [transactions]);

  const resetSliders = () => setHabitAdjustments({ kopi: 0, rokok: 0, nongkrong: 0 });

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#C4A7E7]" />
            Prediksi Pengeluaran &amp; Simulator What-If
          </h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Kombinasi Moving Average (7d &amp; 14d) dan Regresi Linear untuk proyeksi saldo
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 p-1 rounded-full bg-[#151318] border border-white/[0.08]">
          {[
            { d: 7, label: '7 Hari' },
            { d: 30, label: '30 Hari' },
            { d: 90, label: '90 Hari' },
          ].map((opt) => (
            <button
              key={opt.d}
              onClick={() => setHorizonDays(opt.d)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                horizonDays === opt.d ? 'pill-active' : 'text-gray-400 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Forecast Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="card-surface rounded-[20px] p-5">
          <p className="text-xs text-gray-400">Proyeksi Pemasukkan ({horizonDays}h)</p>
          <p className="text-2xl font-bold text-emerald-400 mt-1.5">
            <AnimatedNumber value={forecast.projectedIncome} />
          </p>
          <p className="text-[11px] text-gray-500 mt-1">Berdasarkan tren historis</p>
        </div>

        <div className="card-surface rounded-[20px] p-5">
          <p className="text-xs text-gray-400">Proyeksi Pengeluaran Normal</p>
          <p className="text-2xl font-bold text-rose-400 mt-1.5">
            <AnimatedNumber value={forecast.projectedExpense} />
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            ~{formatRupiah(forecast.baselineDailyExpense)}/hari
          </p>
        </div>

        <div className="hero-glow-card rounded-[20px] p-5">
          <p className="text-xs text-gray-300">Saldo Akhir (Simulasi What-If)</p>
          <p className="text-2xl font-extrabold text-white mt-1.5">
            <AnimatedNumber value={forecast.projectedWhatIfBalance} />
          </p>
          <p className="text-[11px] text-[#C4A7E7] mt-1">
            Baseline: {formatRupiah(forecast.projectedEndBalance)}
          </p>
        </div>

        <div className="ai-insight-glow-card rounded-[20px] p-5">
          <p className="text-xs text-[#E9DDFA]">Potensi Tambahan Tabungan / Bulan</p>
          <p className="text-2xl font-extrabold text-emerald-400 mt-1.5">
            +<AnimatedNumber value={forecast.monthlySavingsGain} />
          </p>
          <p className="text-[11px] text-gray-300 mt-1">
            Hemat {formatRupiah(forecast.dailyHabitSavings)}/hari dari simulasi
          </p>
        </div>
      </div>

      {/* Main Forecast Chart + What-If Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 card-surface rounded-[22px] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h4 className="text-base font-semibold text-white">
                Proyeksi Saldo Kumulatif: Historis vs. Baseline vs. What-If
              </h4>
              <p className="text-xs text-gray-400 mt-0.5">
                21 hari terakhir (aktual) + {horizonDays} hari ke depan
              </p>
            </div>
            <TrendingUp className="w-4 h-4 text-[#C4A7E7]" />
          </div>

          <div className="h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={forecast.series} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="whatIfGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34D399" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#0D0C0F" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="baseForecastGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C4A7E7" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#0D0C0F" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,0.04)" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="#6B7280"
                  tick={{ fill: '#9CA3AF', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={22}
                />
                <YAxis
                  stroke="#6B7280"
                  tick={{ fill: '#9CA3AF', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatRupiah(v, { compact: true }).replace('Rp ', '')}
                  width={58}
                />
                <Tooltip
                  formatter={(v, name) => [formatRupiah(v), name]}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.fullDate || ''}
                  contentStyle={{
                    backgroundColor: '#191620',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '14px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Area
                  type="monotone"
                  dataKey="actualBalance"
                  name="Saldo Aktual"
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  fill="transparent"
                  connectNulls={false}
                />
                <Area
                  type="monotone"
                  dataKey="forecastBalance"
                  name="Proyeksi Baseline"
                  stroke="#C4A7E7"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  fill="url(#baseForecastGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="whatIfBalance"
                  name="Proyeksi What-If (Hemat)"
                  stroke="#34D399"
                  strokeWidth={2.5}
                  fill="url(#whatIfGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Interactive What-If Sliders */}
        <div className="lg:col-span-4 card-surface rounded-[22px] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#C4A7E7]" />
                <h4 className="text-base font-semibold text-white">Simulator Kebiasaan</h4>
              </div>
              <button
                onClick={resetSliders}
                className="inline-flex items-center gap-1 text-[11px] text-gray-400 hover:text-white transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>

            <div className="space-y-5">
              {DEFAULT_HABITS.map((h) => {
                const val = habitAdjustments[h.key] || 0;
                const histTotal = habitTotals[h.key] || 0;
                return (
                  <div key={h.key} className="rounded-xl bg-[#110F14] border border-white/[0.06] p-3.5">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-white">{h.label}</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#C4A7E7]/15 text-[#E9DDFA] font-bold">
                        -{val}%
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 mb-2.5">
                      Histori total: {formatRupiah(histTotal)}
                    </p>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={val}
                      onChange={(e) =>
                        setHabitAdjustments((prev) => ({
                          ...prev,
                          [h.key]: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#C4A7E7] cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3.5 flex items-start gap-2.5">
            <Wallet className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
            <p className="text-xs text-gray-200 leading-relaxed">
              Dengan penghematan di atas, rata-rata belanja harian turun dari{' '}
              <span className="font-bold text-white">{formatRupiah(forecast.baselineDailyExpense)}</span>{' '}
              menjadi{' '}
              <span className="font-bold text-emerald-400">{formatRupiah(forecast.adjustedDailyExpense)}</span>/hari.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
