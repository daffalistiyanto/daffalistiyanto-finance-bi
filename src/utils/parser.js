import Papa from 'papaparse';
import * as XLSX from 'xlsx';

export const DEFAULT_SPREADSHEET_ID = '1bIhf2S4F5WqM8KLGO31Bg6DiHH9vQN7safRU1MhsZfc';
export const DEFAULT_SHEET_URL = `https://docs.google.com/spreadsheets/d/${DEFAULT_SPREADSHEET_ID}/edit?usp=sharing`;

export function buildGoogleCsvUrl(spreadsheetId, sheetName = 'Sheet1') {
  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`;
}

/**
 * Extract Google Spreadsheet ID from a full Google Sheets URL or raw ID.
 */
export function extractSpreadsheetId(input) {
  if (!input) return null;
  const trimmed = String(input).trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

/**
 * Parse Indonesian Rupiah strings like "Rp20.000", "Rp 150.000", "20000", "20.000,00" into clean integer.
 */
export function parseRupiah(value) {
  if (typeof value === 'number' && !Number.isNaN(value)) {
    return Math.round(value);
  }
  if (!value) return 0;
  let str = String(value).trim();
  // Remove currency prefix and spaces
  str = str.replace(/rp\.?/gi, '').replace(/\s+/g, '');
  // Handle Indonesian decimal comma e.g. 20.000,00 -> drop ,00
  if (/,\d{1,2}$/.test(str)) {
    str = str.replace(/,\d{1,2}$/, '');
  }
  // Remove thousand separators (dots or commas)
  const digits = str.replace(/[^\d-]/g, '');
  const parsed = parseInt(digits, 10);
  return Number.isNaN(parsed) ? 0 : Math.abs(parsed);
}

/**
 * Format integer amount to Indonesian Rupiah: "Rp 20.000"
 */
export function formatRupiah(amount, { compact = false, withSign = false } = {}) {
  const num = Number(amount) || 0;
  const abs = Math.abs(Math.round(num));
  const sign = num < 0 ? '-' : withSign && num > 0 ? '+' : '';

  if (compact) {
    if (abs >= 1_000_000_000) {
      return `${sign}Rp ${(abs / 1_000_000_000).toFixed(1).replace('.', ',')}M`;
    }
    if (abs >= 1_000_000) {
      return `${sign}Rp ${(abs / 1_000_000).toFixed(2).replace(/\.00$/, '').replace('.', ',')}Jt`;
    }
    if (abs >= 1_000) {
      return `${sign}Rp ${Math.round(abs / 1_000)}rb`;
    }
  }

  const formatted = new Intl.NumberFormat('id-ID').format(abs);
  return `${sign}Rp ${formatted}`;
}

/**
 * Parse DD/MM/YYYY (or YYYY-MM-DD, DD-MM-YYYY, Excel serial date) into a normalized Date + ISO YYYY-MM-DD + DD/MM/YYYY.
 */
export function parseTransactionDate(raw) {
  if (!raw) return null;

  // Excel serial number
  if (typeof raw === 'number' && raw > 20000) {
    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
    const date = new Date(excelEpoch.getTime() + raw * 86400000);
    const dd = String(date.getUTCDate()).padStart(2, '0');
    const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
    const yyyy = date.getUTCFullYear();
    return {
      dateObj: new Date(yyyy, date.getUTCMonth(), date.getUTCDate()),
      iso: `${yyyy}-${mm}-${dd}`,
      display: `${dd}/${mm}/${yyyy}`,
    };
  }

  const str = String(raw).trim();

  // DD/MM/YYYY or D/M/YYYY or DD-MM-YYYY
  const dmy = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    const dd = parseInt(dmy[1], 10);
    const mm = parseInt(dmy[2], 10);
    const yyyy = parseInt(dmy[3], 10);
    const dateObj = new Date(yyyy, mm - 1, dd);
    if (!Number.isNaN(dateObj.getTime())) {
      return {
        dateObj,
        iso: `${yyyy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`,
        display: `${String(dd).padStart(2, '0')}/${String(mm).padStart(2, '0')}/${yyyy}`,
      };
    }
  }

  // YYYY-MM-DD or YYYY/MM/DD
  const ymd = str.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  if (ymd) {
    const yyyy = parseInt(ymd[1], 10);
    const mm = parseInt(ymd[2], 10);
    const dd = parseInt(ymd[3], 10);
    const dateObj = new Date(yyyy, mm - 1, dd);
    if (!Number.isNaN(dateObj.getTime())) {
      return {
        dateObj,
        iso: `${yyyy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`,
        display: `${String(dd).padStart(2, '0')}/${String(mm).padStart(2, '0')}/${yyyy}`,
      };
    }
  }

  const fallback = new Date(str);
  if (!Number.isNaN(fallback.getTime())) {
    const yyyy = fallback.getFullYear();
    const mm = fallback.getMonth() + 1;
    const dd = fallback.getDate();
    return {
      dateObj: new Date(yyyy, mm - 1, dd),
      iso: `${yyyy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`,
      display: `${String(dd).padStart(2, '0')}/${String(mm).padStart(2, '0')}/${yyyy}`,
    };
  }

  return null;
}

/**
 * Normalize a row object with flexible header matching.
 */
function pickField(row, candidates) {
  const keys = Object.keys(row);
  for (const candidate of candidates) {
    const exact = keys.find((k) => k.trim().toLowerCase() === candidate.toLowerCase());
    if (exact !== undefined && row[exact] !== undefined && row[exact] !== '') {
      return row[exact];
    }
  }
  for (const candidate of candidates) {
    const partial = keys.find((k) => k.trim().toLowerCase().includes(candidate.toLowerCase()));
    if (partial !== undefined && row[partial] !== undefined && row[partial] !== '') {
      return row[partial];
    }
  }
  return '';
}

export function normalizeTransactionRows(rows) {
  const normalized = [];

  rows.forEach((row, index) => {
    if (!row || typeof row !== 'object') return;

    const rawDate = pickField(row, ['Tanggal', 'Date', 'Tgl', 'tanggal']);
    const rawType = pickField(row, ['Tipe Transaksi', 'Tipe', 'Type', 'Jenis']);
    const rawCategory = pickField(row, ['Kategori', 'Category', 'Pos']);
    const rawMethod = pickField(row, ['Metode Bayar', 'Metode', 'Payment', 'Method', 'Pembayaran']);
    const rawDesc = pickField(row, ['Keterangan', 'Deskripsi', 'Description', 'Note', 'Catatan']);
    const rawAmount = pickField(row, ['Nominal', 'Amount', 'Jumlah', 'Total', 'Harga']);

    const parsedDate = parseTransactionDate(rawDate);
    const nominal = parseRupiah(rawAmount);

    if (!parsedDate || nominal <= 0) return;

    const typeLower = String(rawType || '').trim().toLowerCase();
    const tipe =
      typeLower.includes('masuk') || typeLower.includes('income') || typeLower.includes('pemasukan')
        ? 'Pemasukkan'
        : 'Pengeluaran';

    const kategori = String(rawCategory || 'Lainnya').trim() || 'Lainnya';
    const metodeRaw = String(rawMethod || 'Cash').trim();
    const metode =
      metodeRaw.toLowerCase() === 'qris'
        ? 'QRIS'
        : metodeRaw.toLowerCase() === 'cash' || metodeRaw.toLowerCase() === 'tunai'
        ? 'Cash'
        : metodeRaw || 'Cash';

    const keterangan = String(rawDesc || kategori).trim() || kategori;

    normalized.push({
      id: `tx-${parsedDate.iso}-${index}-${Math.random().toString(36).slice(2, 7)}`,
      tanggal: parsedDate.display,
      isoDate: parsedDate.iso,
      timestamp: parsedDate.dateObj.getTime(),
      tipe,
      kategori,
      metodeBayar: metode,
      keterangan,
      nominal,
    });
  });

  // Sort chronologically ascending, preserve order within same day
  normalized.sort((a, b) => a.timestamp - b.timestamp);
  return normalized;
}

export function parseCsvText(csvText) {
  const result = Papa.parse(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });
  return normalizeTransactionRows(result.data || []);
}

export async function parseUploadedFile(file) {
  const ext = file.name.split('.').pop()?.toLowerCase();

  if (ext === 'csv') {
    const text = await file.text();
    return parseCsvText(text);
  }

  if (ext === 'xlsx' || ext === 'xls') {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    const jsonRows = XLSX.utils.sheet_to_json(worksheet, { raw: true, defval: '' });
    return normalizeTransactionRows(jsonRows);
  }

  throw new Error('Format file tidak didukung. Gunakan file .csv atau .xlsx');
}

export async function fetchGoogleSheetTransactions(spreadsheetId, sheetName = 'Sheet1') {
  const url = buildGoogleCsvUrl(spreadsheetId, sheetName);
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Gagal mengambil Google Sheet (HTTP ${response.status})`);
  }
  const csvText = await response.text();
  if (csvText.trim().startsWith('<!DOCTYPE') || csvText.trim().startsWith('<html')) {
    throw new Error('Spreadsheet bersifat privat atau link tidak valid. Pastikan akses "Anyone with the link can view".');
  }
  const parsed = parseCsvText(csvText);
  if (parsed.length === 0) {
    throw new Error('Tidak ditemukan transaksi valid di Google Sheet tersebut.');
  }
  return parsed;
}

export function exportTransactionsToCsv(transactions, filename = 'dau-finance-transaksi.csv') {
  const rows = transactions.map((t) => ({
    Tanggal: t.tanggal,
    'Tipe Transaksi': t.tipe,
    Kategori: t.kategori,
    'Metode Bayar': t.metodeBayar,
    Keterangan: t.keterangan,
    Nominal: `Rp${new Intl.NumberFormat('id-ID').format(t.nominal)}`,
  }));
  const csv = Papa.unparse(rows);
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename);
}

export function exportTransactionsToExcel(transactions, summary, filename = 'dau-finance-report.xlsx') {
  const txSheetData = transactions.map((t) => ({
    Tanggal: t.tanggal,
    'Tipe Transaksi': t.tipe,
    Kategori: t.kategori,
    'Metode Bayar': t.metodeBayar,
    Keterangan: t.keterangan,
    Nominal_IDR: t.nominal,
    Nominal_Format: formatRupiah(t.nominal),
  }));

  const summarySheetData = [
    { Metrik: 'Total Pemasukkan', Nilai: summary.totalIncome, Format: formatRupiah(summary.totalIncome) },
    { Metrik: 'Total Pengeluaran', Nilai: summary.totalExpense, Format: formatRupiah(summary.totalExpense) },
    { Metrik: 'Saldo Bersih', Nilai: summary.netBalance, Format: formatRupiah(summary.netBalance) },
    { Metrik: 'Rasio Tabungan (%)', Nilai: Number(summary.savingsRate.toFixed(2)), Format: `${summary.savingsRate.toFixed(1)}%` },
    { Metrik: 'Rata-rata Pengeluaran Harian', Nilai: Math.round(summary.avgDailySpend), Format: formatRupiah(summary.avgDailySpend) },
    { Metrik: 'Total Transaksi', Nilai: transactions.length, Format: `${transactions.length} transaksi` },
  ];

  const wb = XLSX.utils.book_new();
  const wsTx = XLSX.utils.json_to_sheet(txSheetData);
  const wsSummary = XLSX.utils.json_to_sheet(summarySheetData);
  XLSX.utils.book_append_sheet(wb, wsTx, 'Transaksi');
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan BI');
  XLSX.writeFile(wb, filename);
}

export function exportSummaryToJson(transactions, summary, filename = 'dau-finance-executive-summary.json') {
  const payload = {
    generatedAt: new Date().toISOString(),
    app: 'Dau Finance BI',
    summary,
    transactionCount: transactions.length,
    transactions,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerDownload(blob, filename);
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
