import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useToast } from './Toast';

export default function CajaPanel() {
  const [caja, setCaja] = useState(null);
  const [monto, setMonto] = useState('');
  const [montoCierre, setMontoCierre] = useState('');
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  useEffect(() => { api.get('/caja/estado').then(r => setCaja(r.data)).catch(() => {}); }, []);

  const abrir = async () => {
    if (!monto || parseFloat(monto) <= 0) { toast.warning('Ingrese un monto inicial válido'); return; }
    setLoading(true);
    try {
      await api.post('/caja/apertura', { monto_inicial: parseFloat(monto) });
      toast.success('Caja abierta');
      const r = await api.get('/caja/estado');
      setCaja(r.data);
      setMonto('');
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    setLoading(false);
  };

  const cerrar = async () => {
    if (!montoCierre || parseFloat(montoCierre) <= 0) { toast.warning('Ingrese el monto final'); return; }
    setLoading(true);
    try {
      await api.post('/caja/cierre', { monto_final: parseFloat(montoCierre) });
      toast.success('Caja cerrada');
      const r = await api.get('/caja/estado');
      setCaja(r.data);
      setMontoCierre('');
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    setLoading(false);
  };

  if (!caja) {
    return <div className="text-center py-4 text-slate-400"><i className="fas fa-spinner fa-spin"></i></div>;
  }

  return (
    <div className="glass-panel rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-white">
          <i className="fas fa-cash-register mr-2 text-emerald-400"></i>Control de Caja
        </h3>
        <span className={`px-3 py-1 rounded-full text-[10px] font-mono font-bold no-light-override ${caja.abierta ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
          {caja.abierta ? 'ABIERTA' : 'CERRADA'}
        </span>
      </div>

      {caja.abierta ? (
        <div className="space-y-3">
          <div className="bg-slate-950/50 border border-white/5 rounded-xl p-3 space-y-1 text-xs">
            <p className="text-slate-400">Apertura: <strong className="text-slate-200">Bs. {caja.monto_inicial}</strong></p>
            <p className="text-slate-400">Vendedor: <strong className="text-slate-200">{caja.vendedor}</strong></p>
            <p className="text-slate-400">Inicio: <strong className="text-slate-200">{new Date(caja.apertura).toLocaleTimeString()}</strong></p>
          </div>
          <div className="flex space-x-2">
            <input type="number" step="0.01" value={montoCierre} onChange={e => setMontoCierre(e.target.value)}
              placeholder="Monto final para cierre" className="flex-1 bg-slate-950/80 border border-white/10 rounded-xl p-2 text-xs text-white placeholder-slate-500 focus:outline-none" />
            <button onClick={cerrar} disabled={loading} className="bg-rose-600 text-white px-4 py-2 rounded-xl text-xs hover:bg-rose-700 disabled:opacity-50 cursor-pointer no-light-override">
              {loading ? <i className="fas fa-spinner fa-spin"></i> : 'Cerrar Caja'}
            </button>
          </div>
        </div>
      ) : (
        <div>
          <p className="text-xs text-slate-400 mb-3">La caja está cerrada. Ábrela para comenzar a registrar ventas.</p>
          <div className="flex space-x-2">
            <input type="number" step="0.01" value={monto} onChange={e => setMonto(e.target.value)}
              placeholder="Monto inicial" className="flex-1 bg-slate-950/80 border border-white/10 rounded-xl p-2 text-xs text-white placeholder-slate-500 focus:outline-none" />
            <button onClick={abrir} disabled={loading} className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs hover:bg-emerald-700 disabled:opacity-50 cursor-pointer no-light-override">
              {loading ? <i className="fas fa-spinner fa-spin"></i> : 'Abrir Caja'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
