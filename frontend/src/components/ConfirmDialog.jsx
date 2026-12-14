import React from 'react';
import Modal from './Modal';

export default function ConfirmDialog({ isOpen, onClose, onConfirm, title = 'Confirmar', message = '¿Estás seguro?', confirmText = 'Confirmar', cancelText = 'Cancelar', variant = 'danger', loading = false }) {
  const colors = {
    danger: 'bg-rose-600 hover:bg-rose-700',
    primary: 'bg-purple-600 hover:bg-purple-700',
    success: 'bg-emerald-600 hover:bg-emerald-700',
    warning: 'bg-amber-600 hover:bg-amber-700'
  };
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      <p className="text-slate-300 mb-6">{message}</p>
      <div className="flex justify-end space-x-3">
        <button onClick={onClose} disabled={loading} className="px-4 py-2 border border-white/10 rounded-xl text-sm text-slate-300 hover:bg-white/5 transition cursor-pointer">
          {cancelText}
        </button>
        <button onClick={onConfirm} disabled={loading} className={`px-4 py-2 text-white rounded-xl text-sm transition cursor-pointer ${colors[variant] || colors.danger} disabled:opacity-50 no-light-override`}>
          {loading ? <i className="fas fa-spinner fa-spin mr-2"></i> : <i className="fas fa-check mr-2"></i>}
          {confirmText}
        </button>
      </div>
    </Modal>
  );
}
