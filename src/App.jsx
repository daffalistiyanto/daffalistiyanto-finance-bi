import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import Sidebar from './components/Sidebar';
import TopHeader from './components/TopHeader';
import ToastContainer from './components/ToastContainer';
import ImportExportModal from './components/ImportExportModal';
import AddTransactionModal from './components/AddTransactionModal';
import AiInsightsDrawer from './components/AiInsightsDrawer';
import SettingsModal from './components/SettingsModal';

import DashboardPage from './pages/DashboardPage';
import ArusKasPage from './pages/ArusKasPage';
import KategoriPage from './pages/KategoriPage';
import PrediksiPage from './pages/PrediksiPage';
import PrediksiTabunganPage from './pages/PrediksiTabunganPage';
import RiwayatPage from './pages/RiwayatPage';

function AppShell() {
  const { activePage } = useFinance();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'arus-kas':
        return <ArusKasPage />;
      case 'kategori':
        return <KategoriPage />;
      case 'prediksi':
        return <PrediksiPage />;
      case 'prediksi-tabungan':
        return <PrediksiTabunganPage />;
      case 'riwayat':
        return <RiwayatPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <div className="min-h-screen bg-[#0D0C0F] text-white relative">
      {/* Subtle ambient top-right glow matching obsidian theme */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-40 right-0 w-[520px] h-[520px] rounded-full bg-[#A88BFA]/[0.06] blur-[140px]"
      />

      <Sidebar mobileOpen={mobileSidebarOpen} onClose={() => setMobileSidebarOpen(false)} />

      <main className="lg:pl-64 min-h-screen">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <TopHeader onOpenMobileSidebar={() => setMobileSidebarOpen(true)} />

          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <ImportExportModal />
      <AddTransactionModal />
      <AiInsightsDrawer />
      <SettingsModal />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <FinanceProvider>
      <AppShell />
    </FinanceProvider>
  );
}
