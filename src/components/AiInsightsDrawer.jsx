import React, { useState, useEffect } from 'react';
import { X, Sparkles, Send, ArrowRight, Bot } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useFinance } from '../context/FinanceContext';
import { formatRupiah } from '../utils/parser';
import { buildForecast } from '../utils/forecasting';

const QUICK_PROMPTS = [
  'Berapa total pengeluaran kopi & rokok?',
  'Bandingkan QRIS vs Cash',
  'Bagaimana prediksi saldo 30 hari ke depan?',
  'Kategori pengeluaran paling dominan?',
];

export default function AiInsightsDrawer() {
  const {
    isAiDrawerOpen,
    setIsAiDrawerOpen,
    aiInitialPrompt,
    smartInsights,
    timeframeTransactions,
    transactions,
    summaryMetrics,
    setActivePage,
  } = useFinance();

  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');

  const evaluateQuestion = (qText) => {
    const q = (qText || '').trim().toLowerCase();
    if (!q) {
      setAnswer('');
      return;
    }

    const expenses = timeframeTransactions.filter((t) => t.tipe === 'Pengeluaran');

    if (q.includes('qris') || q.includes('cash') || q.includes('metode')) {
      setAnswer(
        `Pada rentang waktu aktif, belanja via QRIS mencapai ${formatRupiah(
          summaryMetrics.qrisSpend
        )} (${summaryMetrics.qrisShare.toFixed(1)}%), sedangkan Cash sebesar ${formatRupiah(
          summaryMetrics.cashSpend
        )} (${summaryMetrics.cashShare.toFixed(1)}%).`
      );
      return;
    }

    if (q.includes('prediksi') || q.includes('proyeksi') || q.includes('bulan depan') || q.includes('30')) {
      const fc = buildForecast({ transactions, horizonDays: 30, habitAdjustments: {} });
      setAnswer(
        `Berdasarkan Moving Average (7h & 14h) + Regresi Linear, proyeksi pengeluaran 30 hari ke depan adalah ${formatRupiah(
          fc.projectedExpense
        )} dengan proyeksi pemasukkan ${formatRupiah(
          fc.projectedIncome
        )}, menghasilkan estimasi saldo akhir ${formatRupiah(fc.projectedEndBalance)}.`
      );
      return;
    }

    if (q.includes('kategori') || q.includes('dominan') || q.includes('boros')) {
      const top = smartInsights.topCategory;
      setAnswer(
        top
          ? `Kategori paling dominan adalah ${top.name} dengan total ${formatRupiah(top.amount)} (${
              top.pct
            }% dari seluruh pengeluaran).`
          : 'Belum ada data pengeluaran untuk dianalisis.'
      );
      return;
    }

    // Keyword search across transactions (e.g. "kopi", "rokok", "padang", "warkop")
    const stopWords = new Set(['berapa', 'total', 'pengeluaran', 'pemasukkan', 'saya', 'untuk', 'beli', 'dan', 'atau', 'yang', 'di']);
    const tokens = q
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !stopWords.has(w));

    if (tokens.length > 0) {
      const matched = expenses.filter((t) =>
        tokens.some(
          (tok) =>
            t.keterangan.toLowerCase().includes(tok) ||
            t.kategori.toLowerCase().includes(tok)
        )
      );
      if (matched.length > 0) {
        const sum = matched.reduce((s, t) => s + t.nominal, 0);
        const pct = summaryMetrics.totalExpense > 0 ? (sum / summaryMetrics.totalExpense) * 100 : 0;
        setAnswer(
          `Ditemukan ${matched.length} transaksi terkait (${tokens.join(', ')}) dengan total ${formatRupiah(
            sum
          )} (${pct.toFixed(1)}% dari total pengeluaran periode ini).`
        );
        return;
      }
    }

    setAnswer(
      `Ringkasan periode aktif: Pemasukkan ${formatRupiah(
        summaryMetrics.totalIncome
      )}, Pengeluaran ${formatRupiah(summaryMetrics.totalExpense)}, Saldo Bersih ${formatRupiah(
        summaryMetrics.netBalance
      )} dengan rasio tabungan ${summaryMetrics.savingsRate.toFixed(1)}%.`
    );
  };

  useEffect(() => {
    if (isAiDrawerOpen && aiInitialPrompt) {
      setQuestion(aiInitialPrompt);
      evaluateQuestion(aiInitialPrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAiDrawerOpen, aiInitialPrompt]);

  if (!isAiDrawerOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    evaluateQuestion(question);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex justify-end">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setIsAiDrawerOpen(false)}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm"
        />

        <motion.aside
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          className="relative z-10 w-full max-w-md h-full bg-[#151318] border-l border-white/[0.1] p-6 flex flex-col justify-between overflow-y-auto"
        >
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#C4A7E7] to-[#7C5CBF] flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-[#0D0C0F]" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">AI Financial Insights</h3>
                  <p className="text-[11px] text-[#C4A7E7]">Analisis real-time berbasis data Anda</p>
                </div>
              </div>
              <button
                onClick={() => setIsAiDrawerOpen(false)}
                className="p-1.5 rounded-full text-gray-400 hover:text-white hover:bg-white/[0.06]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Primary BI Insight */}
            <div className="ai-insight-glow-card rounded-2xl p-4">
              <p className="text-xs font-semibold text-[#E9DDFA] mb-1.5">Temuan Utama</p>
              <p className="text-sm font-medium text-white leading-relaxed">{smartInsights.headline}</p>
            </div>

            {/* Dynamic Bullets */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Poin Analisis BI
              </p>
              {smartInsights.bullets.map((b, i) => (
                <div
                  key={i}
                  className="rounded-xl bg-[#0D0C0F] border border-white/[0.07] p-3 text-xs text-gray-300 leading-relaxed"
                >
                  {b}
                </div>
              ))}
            </div>

            {/* Interactive Q&A */}
            <div className="pt-2 border-t border-white/[0.08] space-y-3">
              <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-[#C4A7E7]" />
                Tanya Asisten Keuangan
              </p>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp}
                    onClick={() => {
                      setQuestion(qp);
                      evaluateQuestion(qp);
                    }}
                    className="px-2.5 py-1 rounded-full bg-white/[0.04] hover:bg-[#C4A7E7]/20 border border-white/[0.08] text-[11px] text-gray-300 hover:text-white transition-colors text-left"
                  >
                    {qp}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ketik pertanyaan keuangan..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#0D0C0F] border border-white/[0.1] focus:border-[#C4A7E7]/50 focus:outline-none text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-3.5 rounded-xl bg-[#C4A7E7] text-[#0D0C0F] font-bold hover:opacity-90 transition-opacity"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>

              {answer && (
                <div className="rounded-xl bg-[#C4A7E7]/10 border border-[#C4A7E7]/30 p-3.5 text-xs text-[#E9DDFA] leading-relaxed">
                  {answer}
                </div>
              )}
            </div>
          </div>

          <button
            onClick={() => {
              setIsAiDrawerOpen(false);
              setActivePage('prediksi');
            }}
            className="mt-6 w-full flex items-center justify-center gap-2 py-3 rounded-full bg-gradient-to-r from-[#A88BFA] to-[#C4A7E7] text-xs font-bold text-[#0D0C0F] shadow-pillGlow"
          >
            <span>Buka Simulator &amp; Prediksi Penuh</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </motion.aside>
      </div>
    </AnimatePresence>
  );
}
