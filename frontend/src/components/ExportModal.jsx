import React, { useState } from 'react';
import Modal from './Modal';

export default function ExportModal({ isOpen, onClose, columns, onExport }) {
  const [selected, setSelected] = useState(() => columns.map(c => c.key || c.accessor));
  const [format, setFormat] = useState('excel');

  const toggle = (key) => {
    setSelected(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const handleExport = () => {
    const cols = columns.filter(c => selected.includes(c.key || c.accessor));
    onExport(cols, format);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Exportar — Seleccionar Columnas" size="lg">
      <div className="space-y-4">
        <div className="flex space-x-4 mb-4">
          <button onClick={() => setFormat('excel')}
            className={`flex-1 py-3 rounded-xl border text-center transition text-sm ${format === 'excel' ? 'bg-emerald-600 text-white border-emerald-600 no-light-override' : 'border-white/10 text-slate-300 hover:bg-white/5'}`}>
            <i className="fas fa-file-excel mr-2"></i>Excel
          </button>
          <button onClick={() => setFormat('pdf')}
            className={`flex-1 py-3 rounded-xl border text-center transition text-sm ${format === 'pdf' ? 'bg-rose-600 text-white border-rose-600 no-light-override' : 'border-white/10 text-slate-300 hover:bg-white/5'}`}>
            <i className="fas fa-file-pdf mr-2"></i>PDF
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto">
          {columns.map(col => {
            const key = col.key || col.accessor;
            return (
              <label key={key} className={`flex items-center p-2 rounded-lg border cursor-pointer transition text-sm ${selected.includes(key) ? 'bg-purple-500/10 border-purple-500/30 text-purple-400' : 'border-white/10 text-slate-400 hover:bg-white/5'}`}>
                <input type="checkbox" checked={selected.includes(key)} onChange={() => toggle(key)} className="mr-2 accent-purple-500" />
                <span>{col.header}</span>
              </label>
            );
          })}
        </div>
        <div className="flex justify-between items-center pt-2">
          <button onClick={() => setSelected(columns.map(c => c.key || c.accessor))} className="text-xs text-purple-400 hover:text-purple-300">Seleccionar todo</button>
          <span className="text-xs text-slate-500">{selected.length} de {columns.length} columnas</span>
        </div>
        <div className="flex justify-end space-x-3 pt-4 border-t border-white/10">
          <button onClick={onClose} className="px-4 py-2 border border-white/10 rounded-xl text-sm text-slate-300 hover:bg-white/5">Cancelar</button>
          <button onClick={handleExport} disabled={selected.length === 0}
            className={`px-6 py-2 rounded-xl text-white text-sm transition cursor-pointer disabled:opacity-50 no-light-override ${format === 'excel' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'}`}>
            <i className={`fas fa-file-${format === 'excel' ? 'excel' : 'pdf'} mr-2`}></i>
            Exportar {format === 'excel' ? 'Excel' : 'PDF'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
