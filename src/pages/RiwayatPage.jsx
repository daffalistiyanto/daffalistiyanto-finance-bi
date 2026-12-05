import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Download,
  Trash2,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Filter,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { exportTransactionsToCsv, formatRupiah } from '../utils/parser';

const PAGE_SIZE = 12;

export default function RiwayatPage() {
  const {
    transactions,
    searchQuery,
    setSearchQuery,
    setIsAddTxOpen,
    deleteTransaction,
    addToast,
  } = useFinance();

  const [typeFilter, setTypeFilter] = useState('Semua');
  const [categoryFilter, setCategoryFilter] = useState('Semua');
  const [methodFilter, setMethodFilter] = useState('Semua');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortField, setSortField] = useState('timestamp'); // 'timestamp' | 'nominal'
  const [sortDir, setSortDir] = useState('desc'); // 'asc' | 'desc'
  const [page, setPage] = useState(1);

  const categories = useMemo(
    () => ['Semua', ...Array.from(new Set(transactions.map((t) => t.kategori)))],
    [transactions]
  );

  const methods = useMemo(
    () => ['Semua', ...Array.from(new Set(transactions.map((t) => t.metodeBayar)))],
    [transactions]
  );

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions
      .filter((t) => {
        if (typeFilter !== 'Semua' && t.tipe !== typeFilter) return false;
        if (categoryFilter !== 'Semua' && t.kategori !== categoryFilter) return false;
        if (methodFilter !== 'Semua' && t.metodeBayar !== methodFilter) return false;
        if (startDate && t.isoDate < startDate) return false;
        if (endDate && t.isoDate > endDate) return false;
        if (q) {
          const hay = `${t.keterangan} ${t.kategori} ${t.metodeBayar} ${t.tanggal}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const diff = a[sortField] - b[sortField];
        return sortDir === 'asc' ? diff : -diff;
      });
  }, [transactions, typeFilter, categoryFilter, methodFilter, startDate, endDate, searchQuery, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const filteredSummary = useMemo(() => {
    const inc = filteredRows.filter((t) => t.tipe === 'Pemasukkan').reduce((s, t) => s + t.nominal, 0);
    const exp = filteredRows.filter((t) => t.tipe === 'Pengeluaran').reduce((s, t) => s + t.nominal, 0);
    return { inc, exp, net: inc - exp };
  }, [filteredRows]);

  const toggleSort = (field) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
    setPage(1);
  };

  const resetFilters = () => {
    setTypeFilter('Semua');
    setCategoryFilter('Semua');
    setMethodFilter('Semua');
    setStartDate('');
    setEndDate('');
    setSearchQuery('');
    setPage(1);
    addToast('Filter Direset', 'Menampilkan seluruh riwayat transaksi.', 'info');
  };

  return (
    <div className="space-y-4">
      {/* Header & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-white">Riwayat &amp; Buku Besar Transaksi</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Menampilkan {filteredRows.length} transaksi • Masuk{' '}
            <span className="text-emerald-400 font-semibold">{formatRupiah(filteredSummary.inc)}</span> • Keluar{' '}
            <span className="text-rose-400 font-semibold">{formatRupiah(filteredSummary.exp)}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              exportTransactionsToCsv(filteredRows, 'riwayat-transaksi-filtered.csv');
              addToast('Export CSV Berhasil', `${filteredRows.length} baris diekspor.`, 'success');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full pill-inactive text-xs font-medium"
          >
            <Download className="w-3.5 h-3.5 text-[#C4A7E7]" />
            Export Filtered CSV
          </button>

          <button
            onClick={() => setIsAddTxOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full pill-active text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Transaksi
          </button>
        </div>
      </div>

      {/* Multi-Criteria Filter Bar */}
      <div className="card-surface rounded-[20px] p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-300">
            <Filter className="w-3.5 h-3.5 text-[#C4A7E7]" />
            <span>Filter Multi-Kriteria</span>
          </div>
          <button
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-[11px] text-gray-400 hover:text-white transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Filter
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          {/* Keyword Search */}
          <div className="relative lg:col-span-2">
            <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Cari keterangan (Kopi, Rokok, Padang...)"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0D0C0F] border border-white/[0.08] focus:border-[#C4A7E7]/45 focus:outline-none text-xs text-white placeholder-gray-500"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-[#0D0C0F] border border-white/[0.08] text-xs text-white focus:border-[#C4A7E7]/45 focus:outline-none"
          >
            <option value="Semua">Semua Tipe</option>
            <option value="Pemasukkan">Pemasukkan</option>
            <option value="Pengeluaran">Pengeluaran</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-[#0D0C0F] border border-white/[0.08] text-xs text-white focus:border-[#C4A7E7]/45 focus:outline-none"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === 'Semua' ? 'Semua Kategori' : c}
              </option>
            ))}
          </select>

          <select
            value={methodFilter}
            onChange={(e) => {
              setMethodFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-[#0D0C0F] border border-white/[0.08] text-xs text-white focus:border-[#C4A7E7]/45 focus:outline-none"
          >
            {methods.map((m) => (
              <option key={m} value={m}>
                {m === 'Semua' ? 'Semua Metode' : m}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              title="Dari tanggal"
              className="w-1/2 px-2 py-2 rounded-xl bg-[#0D0C0F] border border-white/[0.08] text-[11px] text-white focus:outline-none"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              title="Sampai tanggal"
              className="w-1/2 px-2 py-2 rounded-xl bg-[#0D0C0F] border border-white/[0.08] text-[11px] text-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card-surface rounded-[22px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#110F14] text-[11px] uppercase tracking-wider text-gray-400">
                <th className="py-3.5 px-4 font-semibold">
                  <button
                    onClick={() => toggleSort('timestamp')}
                    className="inline-flex items-center gap-1 hover:text-white transition-colors"
                  >
                    Tanggal
                    <ArrowUpDown className="w-3 h-3 text-[#C4A7E7]" />
                  </button>
                </th>
                <th className="py-3.5 px-4 font-semibold">Tipe</th>
                <th className="py-3.5 px-4 font-semibold">Kategori</th>
                <th className="py-3.5 px-4 font-semibold">Metode</th>
                <th className="py-3.5 px-4 font-semibold">Keterangan</th>
                <th className="py-3.5 px-4 font-semibold text-right">
                  <button
                    onClick={() => toggleSort('nominal')}
                    className="inline-flex items-center gap-1 hover:text-white transition-colors"
                  >
                    Nominal
                    <ArrowUpDown className="w-3 h-3 text-[#C4A7E7]" />
                  </button>
                </th>
                <th className="py-3.5 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-xs sm:text-sm">
              {pagedRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-500 text-sm">
                    Tidak ada transaksi yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                pagedRows.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#1E1B24]/60 transition-colors">
                    <td className="py-3 px-4 text-gray-300 font-medium whitespace-nowrap">
                      {tx.tanggal}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          tx.tipe === 'Pemasukkan'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-rose-500/15 text-rose-400'
                        }`}
                      >
                        {tx.tipe}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-300 whitespace-nowrap">{tx.kategori}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-medium border ${
                          tx.metodeBayar.toLowerCase() === 'qris'
                            ? 'bg-[#C4A7E7]/10 border-[#C4A7E7]/25 text-[#E9DDFA]'
                            : 'bg-white/[0.04] border-white/[0.08] text-gray-300'
                        }`}
                      >
                        {tx.metodeBayar}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-white font-medium">{tx.keterangan}</td>
                    <td
                      className={`py-3 px-4 text-right font-bold whitespace-nowrap ${
                        tx.tipe === 'Pemasukkan' ? 'text-emerald-400' : 'text-white'
                      }`}
                    >
                      {tx.tipe === 'Pemasukkan' ? '+' : ''}
                      {formatRupiah(tx.nominal)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => deleteTransaction(tx.id)}
                        className="p-1.5 rounded-lg text-gray-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                        title="Hapus transaksi"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-white/[0.08] bg-[#110F14] text-xs text-gray-400">
          <span>
            Halaman <strong className="text-white">{safePage}</strong> dari{' '}
            <strong className="text-white">{totalPages}</strong>
          </span>
          <div className="flex items-center gap-1.5">
            <button
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] disabled:opacity-30 hover:bg-white/[0.08] text-white transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] disabled:opacity-30 hover:bg-white/[0.08] text-white transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
