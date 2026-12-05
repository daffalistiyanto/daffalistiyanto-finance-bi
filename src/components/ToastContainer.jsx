import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';

const ICON_MAP = {
  success: { icon: CheckCircle2, color: 'text-emerald-400', border: 'border-emerald-500/25' },
  warning: { icon: AlertTriangle, color: 'text-amber-400', border: 'border-amber-500/25' },
  info: { icon: Info, color: 'text-[#C4A7E7]', border: 'border-[#C4A7E7]/25' },
  error: { icon: XCircle, color: 'text-rose-400', border: 'border-rose-500/25' },
};

export default function ToastContainer() {
  const { toasts, dismissToast } = useFinance();

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      <AnimatePresence>
        {toasts.map((toast) => {
          const cfg = ICON_MAP[toast.type] || ICON_MAP.info;
          const Icon = cfg.icon;
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl bg-[#151318]/95 backdrop-blur-xl border ${cfg.border} px-4 py-3.5 shadow-2xl`}
            >
              <Icon className={`w-5 h-5 mt-0.5 shrink-0 ${cfg.color}`} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white">{toast.title}</p>
                {toast.description && (
                  <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">{toast.description}</p>
                )}
              </div>
              <button
                onClick={() => dismissToast(toast.id)}
                className="text-gray-500 hover:text-white transition-colors p-0.5"
                aria-label="Tutup notifikasi"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
