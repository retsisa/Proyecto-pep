import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { setToastRef } from '../services/api';

const ToastContext = createContext();

let toastId = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = ++toastId;
    setToasts(prev => [...prev, { id, message, type, duration }]);
    if (duration > 0) {
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, duration);
    }
    return id;
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const toast = {
    success: (msg, dur) => addToast(msg, 'success', dur),
    error: (msg, dur) => addToast(msg, 'error', dur || 6000),
    info: (msg, dur) => addToast(msg, 'info', dur),
    warning: (msg, dur) => addToast(msg, 'warning', dur || 5000),
  };

  useEffect(() => {
    setToastRef(toast);
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed bottom-5 right-5 z-[99999] flex flex-col space-y-2 max-w-sm">
        {toasts.map(t => (
          <div
            key={t.id}
            className="glass-panel-glow p-4 rounded-xl flex items-start gap-3 relative overflow-hidden shadow-2xl animate-slide-in"
          >
            <div className="mt-0.5 shrink-0">
              {t.type === 'success' && <i className="fas fa-check-circle text-teal-400"></i>}
              {t.type === 'error' && <i className="fas fa-exclamation-circle text-rose-400"></i>}
              {t.type === 'warning' && <i className="fas fa-exclamation-triangle text-amber-400"></i>}
              {t.type === 'info' && <i className="fas fa-info-circle text-purple-400"></i>}
            </div>
            <div className="flex-1 text-xs text-slate-200 leading-relaxed font-sans">{t.message}</div>
            <button
              onClick={() => removeToast(t.id)}
              className="text-slate-500 hover:text-white shrink-0 cursor-pointer"
            >
              <i className="fas fa-times text-xs"></i>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
