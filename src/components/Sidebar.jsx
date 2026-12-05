import React from 'react';
import {
  LayoutDashboard,
  ArrowLeftRight,
  PieChart,
  TrendingUp,
  PiggyBank,
  History,
  Database,
  Settings,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'arus-kas', label: 'Arus Kas', icon: ArrowLeftRight },
  { id: 'kategori', label: 'Kategori', icon: PieChart },
  { id: 'prediksi', label: 'Prediksi', icon: TrendingUp },
  { id: 'prediksi-tabungan', label: 'Prediksi Tabungan', icon: PiggyBank },
  { id: 'riwayat', label: 'Riwayat', icon: History },
];

export default function Sidebar({ mobileOpen, onClose }) {
  const {
    activePage,
    setActivePage,
    openImportExport,
    setIsSettingsOpen,
    setIsAddTxOpen,
    syncStatus,
    isLoadingSync,
    syncFromGoogleSheet,
    transactions,
  } = useFinance();

  const handleNav = (id) => {
    setActivePage(id);
    if (onClose) onClose();
  };

  const statusBadge = {
    live: { dot: 'bg-emerald-400', text: 'Google Sheet Live' },
    syncing: { dot: 'bg-[#C4A7E7] animate-pulse', text: 'Menyinkronkan...' },
    fallback: { dot: 'bg-amber-400', text: 'Dataset Lokal' },
    custom: { dot: 'bg-sky-400', text: 'Dataset Kustom' },
  }[syncStatus] || { dot: 'bg-gray-400', text: 'Offline' };

  const sidebarContent = (
    <aside className="h-full w-64 flex flex-col justify-between bg-[#0D0C0F] border-r border-white/[0.08] px-4 py-6 select-none">
      {/* Brand + Nav */}
      <div>
        <div className="flex items-center justify-between px-2 mb-8">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#C4A7E7] to-[#7C5CBF] flex items-center justify-center shadow-pillGlow">
              <span className="font-extrabold text-sm tracking-tighter text-[#0D0C0F]">DF</span>
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white leading-none">
                Dau Finance
              </h1>
              <p className="text-[11px] text-[#C4A7E7]/80 font-medium mt-0.5">
                Personal BI Suite
              </p>
            </div>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5"
              aria-label="Tutup sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5" aria-label="Menu utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'sidebar-active-pill text-white'
                    : 'text-gray-400 hover:text-white hover:bg-[#1E1B24]/70 border border-transparent'
                }`}
              >
                <Icon
                  className={`w-[18px] h-[18px] transition-colors ${
                    isActive ? 'text-[#E9DDFA]' : 'text-gray-500'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Quick Add CTA */}
        <div className="mt-6 px-1">
          <button
            onClick={() => {
              setIsAddTxOpen(true);
              if (onClose) onClose();
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#151318] hover:bg-[#1E1B24] border border-[#C4A7E7]/25 text-xs font-semibold text-[#E9DDFA] transition-all hover:shadow-pillGlow"
          >
            <Plus className="w-4 h-4 text-[#C4A7E7]" />
            Tambah Transaksi
          </button>
        </div>
      </div>

      {/* Bottom Data & Settings */}
      <div className="space-y-2 pt-4 border-t border-white/[0.06]">
        {/* Sync Status Card */}
        <div className="rounded-xl bg-[#151318] border border-white/[0.07] p-3 mb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`w-2 h-2 rounded-full shrink-0 ${statusBadge.dot}`} />
              <span className="text-[11px] font-medium text-gray-300 truncate">
                {statusBadge.text}
              </span>
            </div>
            <button
              onClick={() => syncFromGoogleSheet()}
              disabled={isLoadingSync}
              title="Sinkronkan ulang dari Google Sheets"
              className="p-1 rounded-lg text-gray-400 hover:text-[#C4A7E7] hover:bg-white/5 transition-colors disabled:opacity-40"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingSync ? 'animate-spin text-[#C4A7E7]' : ''}`} />
            </button>
          </div>
          <p className="text-[11px] text-gray-500 mt-1">{transactions.length} transaksi aktif</p>
        </div>

        <button
          onClick={() => {
            openImportExport('import');
            if (onClose) onClose();
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-medium text-gray-300 hover:text-white hover:bg-[#1E1B24] transition-colors"
        >
          <Database className="w-[17px] h-[17px] text-[#C4A7E7]" />
          <span>Import / Export</span>
        </button>

        <button
          onClick={() => {
            setIsSettingsOpen(true);
            if (onClose) onClose();
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-medium text-gray-400 hover:text-white hover:bg-[#1E1B24] transition-colors"
        >
          <Settings className="w-[17px] h-[17px] text-gray-500" />
          <span>Settings</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <div className="hidden lg:block fixed inset-y-0 left-0 z-30 w-64">{sidebarContent}</div>

      {/* Mobile slide-over */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onClose}
          />
          <div className="relative z-50 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
