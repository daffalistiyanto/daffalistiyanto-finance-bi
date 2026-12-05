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
  ReferenceLine,
} from 'recharts';
import { PiggyBank, Target, CalendarCheck2, ShieldCheck, Sparkles } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import AnimatedNumber from '../components/AnimatedNumber';
import { formatRupiah } from '../utils/parser';

const GOAL_PRESETS = [
  { name: 'Dana Darurat', amount: 3000000 },
  { name: 'Upgrade Gadget', amount: 5000000 },
  { name: 'Liburan Akhir Semester', amount: 2500000 },
];

export default function PrediksiTabunganPage() {
  const { summaryMetrics, transactions } = useFinance();

  const [horizonMonths, setHorizonMonths] = useState(6); // 3 | 6 | 12
  const [goalName, setGoalName] = useState('Dana Darurat & Gadget');
  const [targetAmount, setTargetAmount] = useState(3500000);
  const [targetDate, setTargetDate] = useState('2027-06-01');
  const [optimizationBoostPct, setOptimizationBoostPct] = useState(20);

  const currentSavings = Math.max(0, summaryMetrics.allTimeNetBalance);
  const dailyIncome = summaryMetrics.avgDailyIncome;
  const dailySpend = summaryMetrics.avgDailySpend;
  const currentDailySurplus = dailyIncome - dailySpend;
  const optimizedDailySurplus =
    dailyIncome - dailySpend * (1 - optimizationBoostPct / 100);

  // Trajectory over 3, 6, 12 months
  const trajectoryData = useMemo(() => {
    const points = [];
    const baseDate =
      transactions.length > 0
        ? new Date(Math.max(...transactions.map((t) => t.timestamp)))
        : new Date();
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

    for (let m = 0; m <= horizonMonths; m++) {
      const dt = new Date(baseDate.getFullYear(), baseDate.getMonth() + m, 1);
      const label = `${monthNames[dt.getMonth()]} ${String(dt.getFullYear()).slice(2)}`;
      const currentPace = Math.round(currentSavings + currentDailySurplus * 30 * m);
      const optimizedPace = Math.round(currentSavings + optimizedDailySurplus * 30 * m);
      points.push({
        label,
        currentPace: Math.max(0, currentPace),
        optimizedPace: Math.max(0, optimizedPace),
      });
    }
    return points;
  }, [horizonMonths, currentSavings, currentDailySurplus, optimizedDailySurplus, transactions]);

  // Goal calculator math
  const goalAnalysis = useMemo(() => {
    const remaining = Math.max(0, targetAmount - currentSavings);
    const now = new Date();
    const tgt = new Date(targetDate);
    const daysToTarget = Math.max(1, Math.ceil((tgt.getTime() - now.getTime()) / 86400000));
    const requiredDaily = remaining / daysToTarget;
    const requiredWeekly = requiredDaily * 7;

    // Actionable daily spending cap = avgDailyIncome - requiredDaily
    const recommendedDailyCap = Math.max(0, dailyIncome - requiredDaily);

    // Estimated achievement date at current surplus
    let estDateText = 'Belum tercapai (surplus negatif/nol)';
    let estDays = null;
    if (currentDailySurplus > 0) {
      estDays = Math.ceil(remaining / currentDailySurplus);
      const estDate = new Date(now.getTime() + estDays * 86400000);
      estDateText = estDate.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }

    const progressPct = targetAmount > 0 ? Math.min(100, (currentSavings / targetAmount) * 100) : 100;

    return {
      remaining,
      daysToTarget,
      requiredDaily,
      requiredWeekly,
      recommendedDailyCap,
      estDateText,
      estDays,
      progressPct,
    };
  }, [targetAmount, currentSavings, targetDate, dailyIncome, currentDailySurplus]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <PiggyBank className="w-5 h-5 text-[#C4A7E7]" />
            Prediksi Tabungan &amp; Perencana Target Finansial
          </h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Proyeksi akumulasi tabungan 3–12 bulan dan kalkulator batas jajan harian
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 p-1 rounded-full bg-[#151318] border border-white/[0.08]">
          {[3, 6, 12].map((m) => (
            <button
              key={m}
              onClick={() => setHorizonMonths(m)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                horizonMonths === m ? 'pill-active' : 'text-gray-400 hover:text-white'
              }`}
            >
              {m} Bulan
            </button>
          ))}
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Interactive Target Calculator */}
        <div className="lg:col-span-5 space-y-4">
          <div className="hero-glow-card rounded-[22px] p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-[#C4A7E7]" />
                <h4 className="text-base font-semibold text-white">Target Tabungan</h4>
              </div>
              <span className="text-xs font-semibold text-[#C4A7E7]">
                {goalAnalysis.progressPct.toFixed(1)}% tercapai
              </span>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-1.5 mb-4">
              {GOAL_PRESETS.map((p) => (
                <button
                  key={p.name}
                  onClick={() => {
                    setGoalName(p.name);
                    setTargetAmount(p.amount);
                  }}
                  className="px-3 py-1 rounded-full bg-white/[0.04] hover:bg-[#C4A7E7]/20 border border-white/[0.08] text-[11px] font-medium text-gray-300 hover:text-white transition-colors"
                >
                  {p.name}
                </button>
              ))}
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-medium text-gray-400 mb-1">
                  Nama Target Tujuan
                </label>
                <input
                  type="text"
                  value={goalName}
                  onChange={(e) => setGoalName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0C0F] border border-white/[0.1] focus:border-[#C4A7E7]/50 focus:outline-none text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-gray-400 mb-1">
                    Nominal Target (Rp)
                  </label>
                  <input
                    type="number"
                    min={100000}
                    step={100000}
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0C0F] border border-white/[0.1] focus:border-[#C4A7E7]/50 focus:outline-none text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-gray-400 mb-1">
                    Tanggal Target
                  </label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0C0F] border border-white/[0.1] focus:border-[#C4A7E7]/50 focus:outline-none text-sm text-white"
                  />
                </div>
              </div>

              {/* Progress Bar */}
              <div className="pt-2">
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-gray-400">Saldo Saat Ini: {formatRupiah(currentSavings)}</span>
                  <span className="font-semibold text-white">{formatRupiah(targetAmount)}</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-white/[0.06] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#A88BFA] to-emerald-400 transition-all duration-500"
                    style={{ width: `${goalAnalysis.progressPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Actionable Metrics */}
          <div className="grid grid-cols-2 gap-3">
            <div className="card-surface rounded-[20px] p-4">
              <p className="text-[11px] text-gray-400">Wajib Tabung / Hari</p>
              <p className="text-lg font-bold text-[#C4A7E7] mt-1">
                <AnimatedNumber value={goalAnalysis.requiredDaily} />
              </p>
              <p className="text-[11px] text-gray-500 mt-1">
                {formatRupiah(goalAnalysis.requiredWeekly)} / minggu
              </p>
            </div>

            <div className="ai-insight-glow-card rounded-[20px] p-4">
              <p className="text-[11px] text-[#E9DDFA]">Batas Jajan Harian</p>
              <p className="text-lg font-bold text-emerald-400 mt-1">
                <AnimatedNumber value={goalAnalysis.recommendedDailyCap} />
              </p>
              <p className="text-[11px] text-gray-300 mt-1">
                vs saat ini {formatRupiah(dailySpend)}/hari
              </p>
            </div>
          </div>

          <div className="card-surface rounded-[20px] p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center shrink-0">
              <CalendarCheck2 className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white">
                Estimasi Tercapai (Ritme Saat Ini)
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                {goalAnalysis.estDateText}
                {goalAnalysis.estDays ? ` (~${goalAnalysis.estDays} hari lagi)` : ''}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Savings Trajectory Chart */}
        <div className="lg:col-span-7 card-surface rounded-[22px] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h4 className="text-base font-semibold text-white">
                  Kurva Proyeksi Tabungan ({horizonMonths} Bulan)
                </h4>
                <p className="text-xs text-gray-400 mt-0.5">
                  Perbandingan tabungan ritme saat ini vs. efisiensi belanja {optimizationBoostPct}%
                </p>
              </div>
              <div className="flex items-center gap-2 bg-[#110F14] border border-white/[0.08] rounded-full px-3 py-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#C4A7E7]" />
                <span className="text-[11px] text-gray-300">Efisiensi:</span>
                <input
                  type="range"
                  min={5}
                  max={50}
                  step={5}
                  value={optimizationBoostPct}
                  onChange={(e) => setOptimizationBoostPct(Number(e.target.value))}
                  className="w-20 accent-[#C4A7E7] cursor-pointer"
                />
                <span className="text-xs font-bold text-[#C4A7E7]">{optimizationBoostPct}%</span>
              </div>
            </div>

            <div className="h-[310px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trajectoryData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="optSaveGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#34D399" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#0D0C0F" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="curSaveGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#C4A7E7" stopOpacity={0.28} />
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
                  />
                  <YAxis
                    stroke="#6B7280"
                    tick={{ fill: '#9CA3AF', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => formatRupiah(v, { compact: true }).replace('Rp ', '')}
                    width={62}
                  />
                  <Tooltip
                    formatter={(v, name) => [formatRupiah(v), name]}
                    contentStyle={{
                      backgroundColor: '#191620',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '14px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <ReferenceLine
                    y={targetAmount}
                    stroke="#F59E0B"
                    strokeDasharray="4 4"
                    label={{
                      value: `Target: ${formatRupiah(targetAmount, { compact: true })}`,
                      fill: '#F59E0B',
                      fontSize: 11,
                      position: 'insideTopRight',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="currentPace"
                    name="Ritme Saat Ini"
                    stroke="#C4A7E7"
                    strokeWidth={2}
                    fill="url(#curSaveGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="optimizedPace"
                    name={`Mode Hemat (+${optimizationBoostPct}%)`}
                    stroke="#34D399"
                    strokeWidth={2.5}
                    fill="url(#optSaveGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-[#110F14] border border-white/[0.06] p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <p className="text-xs text-gray-300">
                Proyeksi tabungan {horizonMonths} bulan ke depan dengan mode hemat:{' '}
                <span className="font-bold text-white">
                  {formatRupiah(trajectoryData[trajectoryData.length - 1]?.optimizedPace || 0)}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
