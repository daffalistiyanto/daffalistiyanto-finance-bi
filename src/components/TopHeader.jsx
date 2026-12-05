import React, { useRef, useEffect } from 'react';
import {
  Bell,
  Settings,
  Search,
  Sparkles,
  Download,
  Upload,
  Menu,
  Plus,
  AlertTriangle,
  Info,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';

const TIMEFRAMES = [
  { id: '7D', label: '7D' },
  { id: '1M', label: '1M' },
  { id: '3M', label: '3M' },
  { id: 'ALL', label: 'ALL' },
];

export default function TopHeader({ onOpenMobileSidebar }) {
  const {
    userProfile,
    timeframe,
    setTimeframe,
    searchQuery,
    setSearchQuery,
    askAiQuestion,
    openImportExport,
    setIsAddTxOpen,
    setIsSettingsOpen,
    isNotificationsOpen,
    setIsNotificationsOpen,
    smartInsights,
    setActivePage,
  } = useFinance();

  const notifRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotificationsOpen(false);
      }
    };
    if (isNotificationsOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isNotificationsOpen, setIsNotificationsOpen]);

  const initials = (userProfile.fullName || userProfile.name || 'D')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      askAiQuestion('');
      return;
    }
    // If query looks like a natural-language question, open AI Drawer; otherwise allow searching too
    if (
      q.includes('?') ||
      /berapa|total|rata|hemat|prediksi|analisis|kopi|rokok|qris|cash|saran|insight/i.test(q)
    ) {
      askAiQuestion(q);
    } else {
      setActivePage('riwayat');
    }
  };

  return (
    <header className="mb-6">
      {/* Row 1: Greeting & User Utility */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenMobileSidebar}
            className="lg:hidden p-2.5 rounded-full bg-[#151318] border border-white/[0.08] text-gray-300 hover:text-white"
            aria-label="Buka menu navigasi"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight text-white leading-tight">
              Welcome, <span className="text-[#C4A7E7]">{userProfile.name}</span>
            </h2>
            <p className="text-xs sm:text-sm text-gray-400 mt-0.5">
              Ringkasan intelijen keuangan pribadi &amp; analitik arus kas Anda
            </p>
          </div>
        </div>

        {/* Utility Buttons + Profile */}
        <div className="flex items-center gap-2.5">
          {/* Notification Bell */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setIsNotificationsOpen((v) => !v)}
              className="relative w-10 h-10 rounded-full bg-[#151318] border border-white/[0.08] hover:border-[#C4A7E7]/30 hover:bg-[#1E1B24] flex items-center justify-center text-gray-300 hover:text-white transition-all"
              title="Peringatan Anggaran Cerdas"
            >
              <Bell className="w-4 h-4" />
              {smartInsights.alerts.length > 0 && (
                <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[#A88BFA] ring-2 ring-[#151318]" />
              )}
            </button>

            {isNotificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-[#151318]/95 backdrop-blur-xl border border-white/[0.1] shadow-2xl p-4 z-50">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-semibold text-white">Notifikasi &amp; Smart Alerts</span>
                  <button
                    onClick={() => setIsNotificationsOpen(false)}
                    className="text-gray-500 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {smartInsights.alerts.map((alert) => {
                    const Icon =
                      alert.severity === 'warning'
                        ? AlertTriangle
                        : alert.severity === 'success'
                        ? CheckCircle2
                        : Info;
                    const color =
                      alert.severity === 'warning'
                        ? 'text-amber-400'
                        : alert.severity === 'success'
                        ? 'text-emerald-400'
                        : 'text-[#C4A7E7]';
                    return (
                      <div
                        key={alert.id}
                        className="rounded-xl bg-[#0D0C0F]/80 border border-white/[0.07] p-3 flex items-start gap-2.5"
                      >
                        <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${color}`} />
                        <div>
                          <p className="text-xs font-semibold text-white">{alert.title}</p>
                          <p className="text-[11px] text-gray-400 mt-0.5 leading-relaxed">{alert.detail}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <button
                  onClick={() => {
                    setIsNotificationsOpen(false);
                    setActivePage('prediksi');
                  }}
                  className="mt-3 w-full py-2 rounded-xl bg-[#C4A7E7]/15 hover:bg-[#C4A7E7]/25 border border-[#C4A7E7]/25 text-xs font-semibold text-[#E9DDFA] transition-colors"
                >
                  Analisis di Halaman Prediksi →
                </button>
              </div>
            )}
          </div>

          {/* Settings Button */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="w-10 h-10 rounded-full bg-[#151318] border border-white/[0.08] hover:border-[#C4A7E7]/30 hover:bg-[#1E1B24] flex items-center justify-center text-gray-300 hover:text-white transition-all"
            title="Pengaturan Profil & Mata Uang"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* Profile Pill */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full bg-[#151318] border border-white/[0.08] hover:border-[#C4A7E7]/30 hover:bg-[#1E1B24] transition-all"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#C4A7E7] to-[#7C5CBF] flex items-center justify-center text-xs font-bold text-[#0D0C0F]">
              {initials}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-white leading-tight">{userProfile.fullName}</p>
              <p className="text-[11px] text-gray-400 leading-tight">{userProfile.email}</p>
            </div>
          </button>
        </div>
      </div>

      {/* Row 2: Quick Filter Pills & Global AI/Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Timeframe Quick-Filters */}
          <div className="inline-flex items-center gap-1.5 p-1 rounded-full bg-[#151318] border border-white/[0.08]">
            {TIMEFRAMES.map((tf) => {
              const active = timeframe === tf.id;
              return (
                <button
                  key={tf.id}
                  onClick={() => setTimeframe(tf.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    active ? 'pill-active' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {tf.label}
                </button>
              );
            })}
          </div>

          {/* Import / Export Quick Triggers */}
          <button
            onClick={() => openImportExport('import')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium pill-inactive transition-all"
          >
            <Upload className="w-3.5 h-3.5 text-[#C4A7E7]" />
            Import
          </button>

          <button
            onClick={() => openImportExport('export')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium pill-inactive transition-all"
          >
            <Download className="w-3.5 h-3.5 text-[#C4A7E7]" />
            Export
          </button>

          <button
            onClick={() => setIsAddTxOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-[#C4A7E7]/15 hover:bg-[#C4A7E7]/25 border border-[#C4A7E7]/30 text-[#E9DDFA] transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            Catat
          </button>
        </div>

        {/* Global AI / Search Input */}
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80 lg:w-96">
          <button
            type="button"
            onClick={() => askAiQuestion(searchQuery)}
            title="Tanya AI Financial Assistant"
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#C4A7E7] hover:text-white transition-colors"
          >
            <Sparkles className="w-4 h-4" />
          </button>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tanya AI atau cari transaksi..."
            className="w-full pl-10 pr-10 py-2.5 rounded-full bg-[#151318] border border-white/[0.08] focus:border-[#C4A7E7]/45 focus:outline-none text-xs sm:text-sm text-white placeholder-gray-500 transition-all"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="submit"
              aria-label="Cari"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-[#C4A7E7]"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          )}
        </form>
      </div>
    </header>
  );
}
