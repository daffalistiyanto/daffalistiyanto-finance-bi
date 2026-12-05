import React, { useState } from 'react';
import { X, PlusCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useFinance } from '../context/FinanceContext';
import { parseTransactionDate } from '../utils/parser';

const PRESET_CATEGORIES = ['Konsumsi', 'Hiburan/Nongkrong', 'Pulsa/Internet', 'Uang Harian', 'Transportasi', 'Lainnya'];

export default function AddTransactionModal() {
  const { isAddTxOpen, setIsAddTxOpen, addTransaction } = useFinance();

  const todayIso = new Date().toISOString().slice(0, 10);
  const [isoDate, setIsoDate] = useState(todayIso);
  const [tipe, setTipe] = useState('Pengeluaran');
  const [kategori, setKategori] = useState('Konsumsi');
  const [metodeBayar, setMetodeBayar] = useState('QRIS');
  const [keterangan, setKeterangan] = useState('');
  const [nominal, setNominal] = useState('');

  if (!isAddTxOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const amount = Math.round(Number(nominal));
    if (!amount || amount <= 0) return;

    const parsedDate = parseTransactionDate(isoDate);
    if (!parsedDate) return;

    addTransaction({
      id: `tx-manual-${Date.now()}`,
      tanggal: parsedDate.display,
      isoDate: parsedDate.iso,
      timestamp: parsedDate.dateObj.getTime(),
      tipe,
      kategori: kategori.trim() || 'Lainnya',
      metodeBayar: metodeBayar.trim() || 'Cash',
      keterangan: keterangan.trim() || kategori,
      nominal: amount,
    });

    setKeterangan('');
    setNominal('');
    setIsAddTxOpen(false);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setIsAddTxOpen(false)}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="relative z-10 w-full max-w-md rounded-[24px] bg-[#151318] border border-white/[0.12] shadow-2xl p-6"
        >
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-[#C4A7E7]" />
              <h3 className="text-base font-bold text-white">Catat Transaksi Baru</h3>
            </div>
            <button
              onClick={() => setIsAddTxOpen(false)}
              className="p-1.5 rounded-full text-gray-400 hover:text-white hover:bg-white/[0.06]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Tipe Toggle */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-full bg-[#0D0C0F] border border-white/[0.08]">
              {['Pengeluaran', 'Pemasukkan'].map((t) => (
                <button
                  type="button"
                  key={t}
                  onClick={() => {
                    setTipe(t);
                    if (t === 'Pemasukkan') setKategori('Uang Harian');
                    else if (kategori === 'Uang Harian') setKategori('Konsumsi');
                  }}
                  className={`py-2 rounded-full text-xs font-semibold transition-all ${
                    tipe === t ? 'pill-active' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-gray-400 mb-1">Tanggal</label>
                <input
                  type="date"
                  required
                  value={isoDate}
                  onChange={(e) => setIsoDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0D0C0F] border border-white/[0.1] focus:border-[#C4A7E7]/50 focus:outline-none text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-gray-400 mb-1">Metode Bayar</label>
                <select
                  value={metodeBayar}
                  onChange={(e) => setMetodeBayar(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0D0C0F] border border-white/[0.1] focus:border-[#C4A7E7]/50 focus:outline-none text-xs text-white"
                >
                  <option value="QRIS">QRIS</option>
                  <option value="Cash">Cash</option>
                  <option value="Transfer">Transfer</option>
                  <option value="E-Wallet">E-Wallet</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">Kategori</label>
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#0D0C0F] border border-white/[0.1] focus:border-[#C4A7E7]/50 focus:outline-none text-xs text-white"
              >
                {PRESET_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">Keterangan</label>
              <input
                type="text"
                required
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                placeholder="Contoh: Beli Kopi, Makan Nasi Padang, Uang Jajan"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0C0F] border border-white/[0.1] focus:border-[#C4A7E7]/50 focus:outline-none text-xs text-white placeholder-gray-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">Nominal (Rp)</label>
              <input
                type="number"
                required
                min={500}
                step={500}
                value={nominal}
                onChange={(e) => setNominal(e.target.value)}
                placeholder="20000"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0C0F] border border-white/[0.1] focus:border-[#C4A7E7]/50 focus:outline-none text-sm font-bold text-white placeholder-gray-500"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-full bg-gradient-to-r from-[#A88BFA] to-[#C4A7E7] text-xs font-bold text-[#0D0C0F] hover:opacity-95 transition-opacity shadow-pillGlow mt-2"
            >
              Simpan Transaksi
            </button>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
