import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import { QrCode, Banknote, Layers, CreditCard, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatRupiah } from '../utils/parser';

const PALETTE = ['#C4A7E7', '#A88BFA', '#34D399', '#F59E0B', '#F472B6', '#38BDF8'];

export default function KategoriPage() {
  const { timeframeTransactions } = useFinance();
  const [activeTab, setActiveTab] = useState('kategori'); // 'kategori' | 'metode'
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [txTypeFilter, setTxTypeFilter] = useState('Pengeluaran'); // 'Pengeluaran' | 'Pemasukkan'

  const filteredByType = useMemo(
    () => timeframeTransactions.filter((t) => t.tipe === txTypeFilter),
    [timeframeTransactions, txTypeFilter]
  );

  // Category Breakdown
  const categoryStats = useMemo(() => {
    const map = new Map();
    let grandTotal = 0;
    for (const t of filteredByType) {
      grandTotal += t.nominal;
      const cur = map.get(t.kategori) || {
        name: t.kategori,
        total: 0,
        count: 0,
        items: new Map(),
      };
      cur.total += t.nominal;
      cur.count += 1;
      const itemCur = cur.items.get(t.keterangan) || { name: t.keterangan, total: 0, count: 0 };
      itemCur.total += t.nominal;
      itemCur.count += 1;
      cur.items.set(t.keterangan, itemCur);
      map.set(t.kategori, cur);
    }

    return Array.from(map.values())
      .sort((a, b) => b.total - a.total)
      .map((cat, idx) => ({
        ...cat,
        color: PALETTE[idx % PALETTE.length],
        pct: grandTotal > 0 ? (cat.total / grandTotal) * 100 : 0,
        drillItems: Array.from(cat.items.values()).sort((a, b) => b.total - a.total),
      }));
  }, [filteredByType]);

  const activeCategoryObj = useMemo(() => {
    if (categoryStats.length === 0) return null;
    return categoryStats.find((c) => c.name === selectedCategory) || categoryStats[0];
  }, [categoryStats, selectedCategory]);

  // Payment Method Breakdown (Expenses focus + all)
  const paymentStats = useMemo(() => {
    const expenses = timeframeTransactions.filter((t) => t.tipe === 'Pengeluaran');
    const total = expenses.reduce((s, t) => s + t.nominal, 0) || 1;
    const methodMap = new Map();

    for (const t of expenses) {
      const m = t.metodeBayar || 'Cash';
      const cur = methodMap.get(m) || { name: m, total: 0, count: 0 };
      cur.total += t.nominal;
      cur.count += 1;
      methodMap.set(m, cur);
    }

    const methods = Array.from(methodMap.values())
      .sort((a, b) => b.total - a.total)
      .map((m) => ({
        ...m,
        avgTicket: m.count > 0 ? Math.round(m.total / m.count) : 0,
        pct: (m.total / total) * 100,
      }));

    // Cross-tabulation: Category vs Cash/QRIS
    const crossMap = new Map();
    for (const t of expenses) {
      const cur = crossMap.get(t.kategori) || { kategori: t.kategori, Cash: 0, QRIS: 0, Lainnya: 0 };
      const key =
        t.metodeBayar.toLowerCase() === 'qris'
          ? 'QRIS'
          : t.metodeBayar.toLowerCase() === 'cash'
          ? 'Cash'
          : 'Lainnya';
      cur[key] += t.nominal;
      crossMap.set(t.kategori, cur);
    }

    const crossTab = Array.from(crossMap.values()).sort(
      (a, b) => b.Cash + b.QRIS + b.Lainnya - (a.Cash + a.QRIS + a.Lainnya)
    );

    return { methods, crossTab };
  }, [timeframeTransactions]);

  return (
    <div className="space-y-4">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1.5 p-1 rounded-full bg-[#151318] border border-white/[0.08]">
          <button
            onClick={() => setActiveTab('kategori')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
              activeTab === 'kategori' ? 'pill-active' : 'text-gray-400 hover:text-white'
            }`}
          >
            Analisis Kategori
          </button>
          <button
            onClick={() => setActiveTab('metode')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
              activeTab === 'metode' ? 'pill-active' : 'text-gray-400 hover:text-white'
            }`}
          >
            Metode Bayar (Cash vs QRIS)
          </button>
        </div>

        {activeTab === 'kategori' && (
          <div className="inline-flex items-center gap-1.5">
            {['Pengeluaran', 'Pemasukkan'].map((t) => (
              <button
                key={t}
                onClick={() => {
                  setTxTypeFilter(t);
                  setSelectedCategory(null);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  txTypeFilter === t ? 'pill-active' : 'pill-inactive'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      {activeTab === 'kategori' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Donut Chart + Category Progress Bars */}
          <div className="lg:col-span-7 card-surface rounded-[22px] p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-semibold text-white">Distribusi {txTypeFilter} per Kategori</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Klik kategori untuk melihat rincian item (Keterangan) di sebelah kanan
                </p>
              </div>
            </div>

            {categoryStats.length === 0 ? (
              <div className="py-16 text-center text-sm text-gray-500">
                Belum ada transaksi {txTypeFilter.toLowerCase()} pada periode ini.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryStats}
                        dataKey="total"
                        nameKey="name"
                        innerRadius={62}
                        outerRadius={92}
                        paddingAngle={4}
                        stroke="none"
                        onClick={(entry) => setSelectedCategory(entry.name)}
                        className="cursor-pointer outline-none"
                      >
                        {categoryStats.map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={entry.color}
                            opacity={activeCategoryObj?.name === entry.name ? 1 : 0.65}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val) => formatRupiah(val)}
                        contentStyle={{
                          backgroundColor: '#191620',
                          border: '1px solid rgba(255,255,255,0.12)',
                          borderRadius: '14px',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Progress Bars */}
                <div className="space-y-3">
                  {categoryStats.map((cat) => {
                    const isSelected = activeCategoryObj?.name === cat.name;
                    return (
                      <button
                        key={cat.name}
                        onClick={() => setSelectedCategory(cat.name)}
                        className={`w-full text-left p-3 rounded-xl border transition-all ${
                          isSelected
                            ? 'bg-[#1E1B24] border-[#C4A7E7]/40'
                            : 'bg-[#110F14] border-white/[0.06] hover:border-white/[0.14]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <div className="flex items-center gap-2 font-semibold text-white">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: cat.color }}
                            />
                            <span>{cat.name}</span>
                          </div>
                          <span className="font-bold text-white">{formatRupiah(cat.total)}</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${cat.pct}%`, backgroundColor: cat.color }}
                          />
                        </div>
                        <div className="flex justify-between text-[11px] text-gray-500 mt-1">
                          <span>{cat.count} transaksi</span>
                          <span>{cat.pct.toFixed(1)}%</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right: Drill-down Items List */}
          <div className="lg:col-span-5 card-surface rounded-[22px] p-5 sm:p-6 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#C4A7E7] font-semibold">
                  Drill-Down Kategori
                </p>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  {activeCategoryObj ? activeCategoryObj.name : 'Pilih Kategori'}
                </h3>
              </div>
              {activeCategoryObj && (
                <span className="px-3 py-1 rounded-full bg-[#C4A7E7]/15 border border-[#C4A7E7]/25 text-xs font-bold text-[#E9DDFA]">
                  {formatRupiah(activeCategoryObj.total)}
                </span>
              )}
            </div>

            {activeCategoryObj ? (
              <div className="space-y-2.5 overflow-y-auto max-h-[340px] pr-1">
                {activeCategoryObj.drillItems.map((item) => {
                  const share = activeCategoryObj.total > 0 ? (item.total / activeCategoryObj.total) * 100 : 0;
                  return (
                    <div
                      key={item.name}
                      className="rounded-xl bg-[#110F14] border border-white/[0.06] p-3.5 hover:border-[#C4A7E7]/25 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <CheckCircle2 className="w-4 h-4 text-[#C4A7E7]" />
                          <span className="text-sm font-semibold text-white">{item.name}</span>
                        </div>
                        <span className="text-sm font-bold text-white">{formatRupiah(item.total)}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-gray-400 mt-1.5 pl-6">
                        <span>
                          {item.count}x transaksi • rata-rata {formatRupiah(item.total / item.count)}
                        </span>
                        <span className="text-[#C4A7E7] font-semibold">{share.toFixed(1)}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-gray-500">Tidak ada item.</div>
            )}
          </div>
        </div>
      ) : (
        /* Analisis Metode Bayar (Cash vs QRIS) */
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {paymentStats.methods.map((m) => {
              const Icon =
                m.name.toLowerCase() === 'qris'
                  ? QrCode
                  : m.name.toLowerCase() === 'cash'
                  ? Banknote
                  : CreditCard;
              return (
                <div key={m.name} className="hero-glow-card rounded-[22px] p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-[#1E1B24] border border-white/[0.1] flex items-center justify-center">
                        <Icon className="w-4 h-4 text-[#C4A7E7]" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white">{m.name}</h4>
                        <p className="text-[11px] text-gray-400">{m.count} transaksi belanja</p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#C4A7E7]/15 text-[#E9DDFA] text-xs font-bold">
                      {m.pct.toFixed(1)}%
                    </span>
                  </div>
                  <p className="text-2xl font-extrabold text-white">{formatRupiah(m.total)}</p>
                  <p className="text-xs text-gray-400 mt-1.5 flex items-center gap-1">
                    <ArrowRight className="w-3.5 h-3.5 text-[#C4A7E7]" />
                    Rata-rata per transaksi: <span className="text-white font-semibold">{formatRupiah(m.avgTicket)}</span>
                  </p>
                </div>
              );
            })}
          </div>

          {/* Cross-Tabulation Bar Chart: Kategori x Metode Bayar */}
          <div className="card-surface rounded-[22px] p-5 sm:p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base font-semibold text-white">
                  Cross-Tabulation: Pengeluaran Kategori berdasarkan Metode Bayar
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Bandingkan porsi pembayaran Cash vs. QRIS pada setiap kategori pengeluaran
                </p>
              </div>
              <Layers className="w-4 h-4 text-[#C4A7E7]" />
            </div>

            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={paymentStats.crossTab} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,0.04)" vertical={false} />
                  <XAxis
                    dataKey="kategori"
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
                    width={58}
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
                  <Bar dataKey="Cash" fill="#F59E0B" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  <Bar dataKey="QRIS" fill="#C4A7E7" radius={[6, 6, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
