import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { FALLBACK_TRANSACTIONS } from '../data/fallbackData';
import {
  DEFAULT_SPREADSHEET_ID,
  DEFAULT_SHEET_URL,
  fetchGoogleSheetTransactions,
  extractSpreadsheetId,
  formatRupiah,
} from '../utils/parser';
import {
  filterByTimeframe,
  aggregateDailySeries,
  computeSummaryMetrics,
  generateSmartInsights,
} from '../utils/forecasting';

const FinanceContext = createContext(null);

const STORAGE_KEYS = {
  PROFILE: 'daffa_finance_profile_v1',
  TRANSACTIONS: 'dau_finance_transactions_v1',
  SOURCE_META: 'dau_finance_source_v1',
};

const DEFAULT_PROFILE = {
  name: 'Dau',
  fullName: 'Daffa Listiyanto',
  email: 'daffalistiyanto28@gmail.com',
  dailyBudgetCap: 45000,
  compactNumbers: false,
};

export function FinanceProvider({ children }) {
  const [transactions, setTransactions] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return FALLBACK_TRANSACTIONS;
  });

  const [userProfile, setUserProfile] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PROFILE);
      if (saved) return { ...DEFAULT_PROFILE, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_PROFILE;
  });

  const [activePage, setActivePage] = useState('dashboard');
  const [timeframe, setTimeframe] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sheetUrl, setSheetUrl] = useState(DEFAULT_SHEET_URL);
  const [syncStatus, setSyncStatus] = useState('syncing'); // 'syncing' | 'live' | 'fallback' | 'custom'
  const [isLoadingSync, setIsLoadingSync] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  // Modals & Drawers
  const [isImportExportOpen, setIsImportExportOpen] = useState(false);
  const [importExportTab, setImportExportTab] = useState('import');
  const [isAddTxOpen, setIsAddTxOpen] = useState(false);
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState(false);
  const [aiInitialPrompt, setAiInitialPrompt] = useState('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((title, description = '', type = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, description, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist profile
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(userProfile));
    } catch {
      // ignore
    }
  }, [userProfile]);

  // Persist transactions
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
    } catch {
      // ignore
    }
  }, [transactions]);

  const syncFromGoogleSheet = useCallback(
    async (urlOrId = sheetUrl, { silent = false } = {}) => {
      const id = extractSpreadsheetId(urlOrId) || DEFAULT_SPREADSHEET_ID;
      setIsLoadingSync(true);
      setSyncStatus('syncing');
      try {
        const fetched = await fetchGoogleSheetTransactions(id, 'Sheet1');
        setTransactions(fetched);
        setSheetUrl(`https://docs.google.com/spreadsheets/d/${id}/edit?usp=sharing`);
        setSyncStatus('live');
        setLastSyncedAt(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
        if (!silent) {
          addToast(
            'Sinkronisasi Google Sheets Berhasil',
            `${fetched.length} transaksi dimuat dari Spreadsheet ID ${id.slice(0, 8)}...`,
            'success'
          );
        }
        return fetched;
      } catch (err) {
        setSyncStatus('fallback');
        if (!silent) {
          addToast('Menggunakan Data Lokal (Offline/Fallback)', err.message, 'warning');
        }
        return null;
      } finally {
        setIsLoadingSync(false);
      }
    },
    [sheetUrl, addToast]
  );

  // Initial automatic live sync attempt on boot
  useEffect(() => {
    const hasCustomSaved = (() => {
      try {
        return localStorage.getItem(STORAGE_KEYS.SOURCE_META) === 'custom';
      } catch {
        return false;
      }
    })();

    if (!hasCustomSaved) {
      syncFromGoogleSheet(DEFAULT_SPREADSHEET_ID, { silent: true });
    } else {
      setIsLoadingSync(false);
      setSyncStatus('custom');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const replaceTransactions = useCallback(
    (newList, sourceLabel = 'File Import') => {
      const sorted = [...newList].sort((a, b) => a.timestamp - b.timestamp);
      setTransactions(sorted);
      setSyncStatus('custom');
      try {
        localStorage.setItem(STORAGE_KEYS.SOURCE_META, 'custom');
      } catch {
        // ignore
      }
      addToast('Data Berhasil Diganti', `${sorted.length} transaksi dimuat dari ${sourceLabel}.`, 'success');
    },
    [addToast]
  );

  const appendTransactions = useCallback(
    (newList, sourceLabel = 'File Import') => {
      setTransactions((prev) => {
        const merged = [...prev, ...newList].sort((a, b) => a.timestamp - b.timestamp);
        return merged;
      });
      setSyncStatus('custom');
      try {
        localStorage.setItem(STORAGE_KEYS.SOURCE_META, 'custom');
      } catch {
        // ignore
      }
      addToast('Data Berhasil Ditambahkan', `+${newList.length} transaksi digabungkan dari ${sourceLabel}.`, 'success');
    },
    [addToast]
  );

  const addTransaction = useCallback(
    (tx) => {
      setTransactions((prev) => [...prev, tx].sort((a, b) => a.timestamp - b.timestamp));
      addToast(
        'Transaksi Ditambahkan',
        `${tx.tipe}: ${tx.keterangan} (${formatRupiah(tx.nominal)})`,
        'success'
      );
    },
    [addToast]
  );

  const deleteTransaction = useCallback(
    (id) => {
      setTransactions((prev) => prev.filter((t) => t.id !== id));
      addToast('Transaksi Dihapus', 'Seluruh metrik dan grafik telah diperbarui otomatis.', 'info');
    },
    [addToast]
  );

  const resetToFallback = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEYS.SOURCE_META);
    } catch {
      // ignore
    }
    setTransactions(FALLBACK_TRANSACTIONS);
    setSyncStatus('fallback');
    addToast('Dataset Direset', `Kembali ke ${FALLBACK_TRANSACTIONS.length} transaksi bawaan.`, 'info');
  }, [addToast]);

  // Derived BI data
  const timeframeTransactions = useMemo(
    () => filterByTimeframe(transactions, timeframe),
    [transactions, timeframe]
  );

  const summaryMetrics = useMemo(
    () => computeSummaryMetrics(transactions, timeframeTransactions),
    [transactions, timeframeTransactions]
  );

  const dailySeries = useMemo(
    () => aggregateDailySeries(transactions, timeframeTransactions),
    [transactions, timeframeTransactions]
  );

  const smartInsights = useMemo(
    () => generateSmartInsights(timeframeTransactions),
    [timeframeTransactions]
  );

  const openImportExport = useCallback((tab = 'import') => {
    setImportExportTab(tab);
    setIsImportExportOpen(true);
  }, []);

  const askAiQuestion = useCallback((query) => {
    setAiInitialPrompt(query);
    setIsAiDrawerOpen(true);
  }, []);

  const value = {
    transactions,
    timeframeTransactions,
    summaryMetrics,
    dailySeries,
    smartInsights,
    activePage,
    setActivePage,
    timeframe,
    setTimeframe,
    searchQuery,
    setSearchQuery,
    sheetUrl,
    setSheetUrl,
    syncStatus,
    isLoadingSync,
    lastSyncedAt,
    userProfile,
    setUserProfile,
    toasts,
    addToast,
    dismissToast,
    isImportExportOpen,
    setIsImportExportOpen,
    importExportTab,
    setImportExportTab,
    openImportExport,
    isAddTxOpen,
    setIsAddTxOpen,
    isAiDrawerOpen,
    setIsAiDrawerOpen,
    aiInitialPrompt,
    setAiInitialPrompt,
    askAiQuestion,
    isSettingsOpen,
    setIsSettingsOpen,
    isNotificationsOpen,
    setIsNotificationsOpen,
    syncFromGoogleSheet,
    replaceTransactions,
    appendTransactions,
    addTransaction,
    deleteTransaction,
    resetToFallback,
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used within FinanceProvider');
  return ctx;
}
