import React, { useState } from 'react';
import { X, Settings, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useFinance } from '../context/FinanceContext';

export default function SettingsModal() {
  const { isSettingsOpen, setIsSettingsOpen, userProfile, setUserProfile, addToast } = useFinance();

  const [name, setName] = useState(userProfile.name);
  const [fullName, setFullName] = useState(userProfile.fullName);
  const [email, setEmail] = useState(userProfile.email);
  const [compactNumbers, setCompactNumbers] = useState(userProfile.compactNumbers);

  if (!isSettingsOpen) return null;

  const handleSave = (e) => {
    e.preventDefault();
    setUserProfile((prev) => ({
      ...prev,
      name: name.trim() || 'Dau',
      fullName: fullName.trim() || 'Daffa Listiyanto',
      email: email.trim() || 'daffalistiyanto28@gmail.com', 
      compactNumbers,
    }));
    addToast('Pengaturan Disimpan', 'Profil dan preferensi tampilan telah diperbarui.', 'success');
    setIsSettingsOpen(false);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setIsSettingsOpen(false)}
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
              <Settings className="w-5 h-5 text-[#C4A7E7]" />
              <h3 className="text-base font-bold text-white">Pengaturan Profil &amp; Tampilan</h3>
            </div>
            <button
              onClick={() => setIsSettingsOpen(false)}
              className="p-1.5 rounded-full text-gray-400 hover:text-white hover:bg-white/[0.06]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">
                Nama Panggilan (Welcome Banner)
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0C0F] border border-white/[0.1] focus:border-[#C4A7E7]/50 focus:outline-none text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">Nama Lengkap</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0C0F] border border-white/[0.1] focus:border-[#C4A7E7]/50 focus:outline-none text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0C0F] border border-white/[0.1] focus:border-[#C4A7E7]/50 focus:outline-none text-xs text-white"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl bg-[#0D0C0F] border border-white/[0.08] p-3.5">
              <div>
                <p className="text-xs font-semibold text-white">Format Nominal Ringkas</p>
                <p className="text-[11px] text-gray-400">Tampilkan Rp 1,2Jt dibanding Rp 1.200.000 di KPI</p>
              </div>
              <button
                type="button"
                onClick={() => setCompactNumbers((v) => !v)}
                className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
                  compactNumbers ? 'bg-[#C4A7E7]' : 'bg-white/10'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-[#0D0C0F] transition-transform ${
                    compactNumbers ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-gradient-to-r from-[#A88BFA] to-[#C4A7E7] text-xs font-bold text-[#0D0C0F] shadow-pillGlow"
            >
              <Check className="w-4 h-4" />
              Simpan Perubahan
            </button>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
