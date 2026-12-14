import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function NotificationPanel({ onClose }) {
  const [notifs, setNotifs] = useState(null);
  const navigate = useNavigate();
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => {
    api.get('/notificaciones').then(r => setNotifs(r.data)).catch(() => {});
  }, []);

  const irA = (path) => { onClose(); navigate(path); };

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose}></div>
      <div ref={ref} className="absolute right-0 top-full mt-2 w-96 glass-panel-glow rounded-2xl shadow-2xl z-50 overflow-hidden">
        <div className="p-4 border-b border-white/10 flex justify-between items-center">
          <h3 className="font-bold text-white">Notificaciones</h3>
          <span className="text-[10px] font-mono text-slate-500">{notifs ? `${notifs.total} pendiente(s)` : '...'}</span>
        </div>
        {!notifs ? (
          <div className="p-6 text-center text-slate-400"><i className="fas fa-spinner fa-spin"></i></div>
        ) : (
          <div className="max-h-96 overflow-y-auto">
            {notifs.solicitudes_pendientes > 0 && (
              <div>
                <div className="px-4 py-2 text-[10px] font-mono font-semibold text-amber-400 uppercase bg-amber-500/5">
                  <i className="fas fa-clipboard-list mr-1"></i>Solicitudes Pendientes ({notifs.solicitudes_pendientes})
                </div>
                {notifs.solicitudes.map(s => (
                  <div key={`sol-${s.id}`} className="px-4 py-3 border-b border-white/5 hover:bg-white/[0.02] cursor-pointer" onClick={() => irA('/dashboard-solicitudes-admin')}>
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-sm text-slate-200">{s.producto_nombre}</p>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded-lg ${
                        s.urgencia === 'critica' ? 'bg-rose-500/10 text-rose-400' : s.urgencia === 'alta' ? 'bg-orange-500/10 text-orange-400' : 'bg-amber-500/10 text-amber-400'
                      }`}>{s.urgencia}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Solicitado por {s.solicitante} — {new Date(s.fecha_solicitud).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            )}
            {notifs.stock_bajo > 0 && (
              <div>
                <div className="px-4 py-2 text-[10px] font-mono font-semibold text-rose-400 uppercase bg-rose-500/5">
                  <i className="fas fa-exclamation-triangle mr-1"></i>Stock Bajo ({notifs.stock_bajo})
                </div>
                {notifs.productos_bajos.map(p => (
                  <div key={`prod-${p.id}`} className="px-4 py-3 border-b border-white/5 hover:bg-white/[0.02] cursor-pointer" onClick={() => irA('/dashboard-admin')}>
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-sm text-slate-200">{p.nombre}</p>
                      <span className="text-[10px] font-mono font-bold text-rose-400">{p.stock} / {p.stock_minimo}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Stock por debajo del mínimo</p>
                  </div>
                ))}
              </div>
            )}
            {notifs.total === 0 && (
              <div className="p-8 text-center text-slate-500">
                <i className="fas fa-check-circle text-3xl text-emerald-400 mb-3"></i>
                <p>No hay notificaciones pendientes</p>
                <p className="text-xs mt-1">Todo está al día</p>
              </div>
            )}
          </div>
        )}
        <div className="p-3 border-t border-white/10 text-center">
          <button onClick={() => irA('/dashboard-solicitudes-admin')} className="text-xs text-purple-400 hover:text-purple-300 font-medium">Ver todas las solicitudes</button>
        </div>
      </div>
    </>
  );
}
