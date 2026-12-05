import React, { useState, useRef } from 'react';
import {
  X,
  Upload,
  Download,
  FileSpreadsheet,
  Link2,
  FileJson,
  Printer,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useFinance } from '../context/FinanceContext';
import {
  parseUploadedFile,
  extractSpreadsheetId,
  fetchGoogleSheetTransactions,
  exportTransactionsToCsv,
  exportTransactionsToExcel,
  exportSummaryToJson,
  formatRupiah,
} from '../utils/parser';

export default function ImportExportModal() {
  const {
    isImportExportOpen,
    setIsImportExportOpen,
    importExportTab,
    setImportExportTab,
    transactions,
    timeframeTransactions,
    summaryMetrics,
    sheetUrl,
    setSheetUrl,
    replaceTransactions,
    appendTransactions,
    resetToFallback,
    addToast,
  } = useFinance();

  const [dragActive, setDragActive] = useState(false);
  const [previewRows, setPreviewRows] = useState(null);
  const [previewLabel, setPreviewLabel] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isFetchingSheet, setIsFetchingSheet] = useState(false);
  const [exportScope, setExportScope] = useState('all'); // 'all' | 'filtered'
  const fileInputRef = useRef(null);

  if (!isImportExportOpen) return null;

  const handleFile = async (file) => {
    if (!file) return;
    setErrorMsg('');
    try {
      const parsed = await parseUploadedFile(file);
      if (parsed.length === 0) {
        setErrorMsg('File terbaca, namun tidak ada baris transaksi valid yang cocok dengan skema.');
        return;
      }
      setPreviewRows(parsed);
      setPreviewLabel(file.name);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memproses file.');
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    handleFile(file);
  };

  const handleFetchGoogleSheet = async () => {
    setErrorMsg('');
    const id = extractSpreadsheetId(sheetUrl);
    if (!id) {
      setErrorMsg('URL atau Spreadsheet ID Google Sheets tidak valid.');
      return;
    }
    setIsFetchingSheet(true);
    try {
      const parsed = await fetchGoogleSheetTransactions(id, 'Sheet1');
      setPreviewRows(parsed);
      setPreviewLabel(`Google Sheet (${id.slice(0, 10)}...)`);
      addToast('Preview Google Sheet Siap', `${parsed.length} baris valid ditemukan.`, 'info');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsFetchingSheet(false);
    }
  };

  const confirmImport = (mode) => {
    if (!previewRows || previewRows.length === 0) return;
    if (mode === 'replace') {
      replaceTransactions(previewRows, previewLabel);
    } else {
      appendTransactions(previewRows, previewLabel);
    }
    setPreviewRows(null);
    setPreviewLabel('');
    setIsImportExportOpen(false);
  };

  const exportList = exportScope === 'filtered' ? timeframeTransactions : transactions;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setIsImportExportOpen(false)}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          className="relative z-10 w-full max-w-2xl rounded-[24px] bg-[#151318] border border-white/[0.12] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#0D0C0F] border border-white/[0.08]">
                <button
                  onClick={() => setImportExportTab('import')}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    importExportTab === 'import' ? 'pill-active' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  Import Data
                </button>
                <button
                  onClick={() => setImportExportTab('export')}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    importExportTab === 'export' ? 'pill-active' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Laporan
                </button>
              </div>
            </div>

            <button
              onClick={() => setIsImportExportOpen(false)}
              className="p-1.5 rounded-full text-gray-400 hover:text-white hover:bg-white/[0.06]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Body */}
          <div className="p-6 overflow-y-auto space-y-5">
            {importExportTab === 'import' ? (
              <>
                {/* Option A: File Dropzone */}
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-2">
                    Opsi A — Upload CSV atau Excel (.csv / .xlsx)
                  </label>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition-all ${
                      dragActive
                        ? 'border-[#C4A7E7] bg-[#C4A7E7]/10'
                        : 'border-white/[0.12] bg-[#0D0C0F]/70 hover:border-[#C4A7E7]/45'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,.xlsx,.xls"
                      className="hidden"
                      onChange={(e) => handleFile(e.target.files?.[0])}
                    />
                    <FileSpreadsheet className="w-8 h-8 text-[#C4A7E7] mx-auto mb-2" />
                    <p className="text-sm font-semibold text-white">
                      Tarik &amp; lepas file ke sini, atau klik untuk memilih
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Mendukung kolom: Tanggal, Tipe Transaksi, Kategori, Metode Bayar, Keterangan, Nominal
                    </p>
                  </div>
                </div>

                {/* Option B: Google Sheets Link */}
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-2">
                    Opsi B — Sinkronkan dari Link Google Spreadsheet Publik
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Link2 className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={sheetUrl}
                        onChange={(e) => setSheetUrl(e.target.value)}
                        placeholder="https://docs.google.com/spreadsheets/d/..."
                        className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#0D0C0F] border border-white/[0.1] focus:border-[#C4A7E7]/50 focus:outline-none text-xs text-white"
                      />
                    </div>
                    <button
                      onClick={handleFetchGoogleSheet}
                      disabled={isFetchingSheet}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#C4A7E7]/20 hover:bg-[#C4A7E7]/30 border border-[#C4A7E7]/35 text-xs font-semibold text-[#E9DDFA] transition-all disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isFetchingSheet ? 'animate-spin' : ''}`} />
                      {isFetchingSheet ? 'Mengambil...' : 'Ambil Data'}
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 p-3 flex items-start gap-2.5 text-xs text-rose-300">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Preview Table */}
                {previewRows && (
                  <div className="rounded-2xl bg-[#0D0C0F] border border-[#C4A7E7]/30 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        <span className="text-xs font-semibold text-white">
                          Preview: {previewRows.length} transaksi valid ({previewLabel})
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => confirmImport('append')}
                          className="px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-xs font-semibold text-white transition-colors"
                        >
                          Tambahkan (Append)
                        </button>
                        <button
                          onClick={() => confirmImport('replace')}
                          className="px-3.5 py-1.5 rounded-full pill-active text-xs font-semibold"
                        >
                          Ganti Data (Replace)
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto max-h-44">
                      <table className="w-full text-left text-[11px]">
                        <thead className="text-gray-400 border-b border-white/[0.08]">
                          <tr>
                            <th className="py-1.5 pr-3">Tanggal</th>
                            <th className="py-1.5 pr-3">Tipe</th>
                            <th className="py-1.5 pr-3">Kategori</th>
                            <th className="py-1.5 pr-3">Metode</th>
                            <th className="py-1.5 pr-3">Keterangan</th>
                            <th className="py-1.5 text-right">Nominal</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.05] text-gray-200">
                          {previewRows.slice(0, 6).map((r) => (
                            <tr key={r.id}>
                              <td className="py-1.5 pr-3">{r.tanggal}</td>
                              <td className="py-1.5 pr-3">{r.tipe}</td>
                              <td className="py-1.5 pr-3">{r.kategori}</td>
                              <td className="py-1.5 pr-3">{r.metodeBayar}</td>
                              <td className="py-1.5 pr-3">{r.keterangan}</td>
                              <td className="py-1.5 text-right font-semibold">
                                {formatRupiah(r.nominal)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between">
                  <span className="text-[11px] text-gray-500">
                    Ingin kembali ke dataset default?
                  </span>
                  <button
                    onClick={() => {
                      resetToFallback();
                      setPreviewRows(null);
                      setIsImportExportOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-300 hover:text-white"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#C4A7E7]" />
                    Reset Dataset Bawaan
                  </button>
                </div>
              </>
            ) : (
              /* Export Tab */
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-xl bg-[#0D0C0F] border border-white/[0.08] p-3.5">
                  <span className="text-xs font-medium text-gray-300">Cakupan Data Export</span>
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      onClick={() => setExportScope('all')}
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        exportScope === 'all' ? 'pill-active' : 'pill-inactive'
                      }`}
                    >
                      Semua ({transactions.length})
                    </button>
                    <button
                      onClick={() => setExportScope('filtered')}
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        exportScope === 'filtered' ? 'pill-active' : 'pill-inactive'
                      }`}
                    >
                      Timeframe Aktif ({timeframeTransactions.length})
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={() => {
                      exportTransactionsToCsv(exportList);
                      addToast('Export CSV Selesai', `${exportList.length} transaksi diunduh.`, 'success');
                    }}
                    className="mini-stat-card rounded-2xl p-4 text-left transition-all"
                  >
                    <Download className="w-5 h-5 text-[#C4A7E7] mb-2" />
                    <p className="text-sm font-bold text-white">Export ke CSV (.csv)</p>
                    <p className="text-xs text-gray-400 mt-1">
                      Format standar kompatibel dengan Google Sheets &amp; Excel
                    </p>
                  </button>

                  <button
                    onClick={() => {
                      exportTransactionsToExcel(exportList, summaryMetrics);
                      addToast('Export Excel Selesai', 'File .xlsx berisi sheet Transaksi & Ringkasan BI.', 'success');
                    }}
                    className="mini-stat-card rounded-2xl p-4 text-left transition-all"
                  >
                    <FileSpreadsheet className="w-5 h-5 text-emerald-400 mb-2" />
                    <p className="text-sm font-bold text-white">Export Laporan Excel (.xlsx)</p>
                    <p className="text-xs text-gray-400 mt-1">
                      Multi-sheet workbook berisi tabel transaksi + KPI Ringkasan BI
                    </p>
                  </button>

                  <button
                    onClick={() => {
                      exportSummaryToJson(exportList, summaryMetrics);
                      addToast('Export JSON Selesai', 'Ringkasan eksekutif & data diunduh.', 'success');
                    }}
                    className="mini-stat-card rounded-2xl p-4 text-left transition-all"
                  >
                    <FileJson className="w-5 h-5 text-amber-400 mb-2" />
                    <p className="text-sm font-bold text-white">Executive Summary (.json)</p>
                    <p className="text-xs text-gray-400 mt-1">
                      Payload terstruktur untuk integrasi API atau backup penuh
                    </p>
                  </button>

                  <button
                    onClick={() => {
                      setIsImportExportOpen(false);
                      setTimeout(() => window.print(), 250);
                    }}
                    className="mini-stat-card rounded-2xl p-4 text-left transition-all"
                  >
                    <Printer className="w-5 h-5 text-sky-400 mb-2" />
                    <p className="text-sm font-bold text-white">Cetak / PDF Report</p>
                    <p className="text-xs text-gray-400 mt-1">
                      Cetak tampilan dashboard aktif sebagai dokumen PDF
                    </p>
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
