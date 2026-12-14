import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../components/Toast';
import LoadingSpinner from '../components/LoadingSpinner';
import DataTable from '../components/DataTable';

function SolicitudesAdmin() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));
  const toast = useToast();
  const [solicitudes, setSolicitudes] = useState([]);
  const [filtroEstado, setFiltroEstado] = useState('todas');
  const [filtroFecha, setFiltroFecha] = useState('');
  const [modalTipo, setModalTipo] = useState(null);
  const [modalSolicitud, setModalSolicitud] = useState(null);
  const [cantidadAprobar, setCantidadAprobar] = useState(0);
  const [costoUnitario, setCostoUnitario] = useState(0);
  const [motivoRechazo, setMotivoRechazo] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user || !['admin', 'gerente'].includes(user.rol)) { navigate('/login'); return; }
    cargarSolicitudes();
  }, []);

  const cargarSolicitudes = async () => {
    setLoading(true);
    try {
      const res = await api.get('/solicitudes');
      setSolicitudes(res.data);
    } catch (e) { toast.error('Error al cargar solicitudes'); }
    setLoading(false);
  };

  const aprobarSolicitud = async (id) => {
    if (!costoUnitario || costoUnitario <= 0) { toast.warning('Ingrese el costo unitario de compra'); return; }
    setSaving(true);
    try {
      await api.put(`/solicitudes/${id}/aprobar`, { cantidad_aprobada: cantidadAprobar, costo_unitario: costoUnitario });
      toast.success('Solicitud aprobada - Orden de compra generada');
      setModalTipo(null); setModalSolicitud(null); cargarSolicitudes();
    } catch (err) { toast.error(err.response?.data?.error || 'Error al aprobar'); }
    setSaving(false);
  };

  const rechazarSolicitud = async (id) => {
    setSaving(true);
    try {
      await api.put(`/solicitudes/${id}/rechazar`, { motivo_rechazo: motivoRechazo || 'Sin motivo' });
      toast.success('Solicitud rechazada');
      setModalTipo(null); setModalSolicitud(null); cargarSolicitudes();
    } catch (err) { toast.error(err.response?.data?.error || 'Error al rechazar'); }
    setSaving(false);
  };

  const exportarExcel = async () => {
    try {
      const res = await api.get('/reportes/exportar-excel', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url;
      a.download = `solicitudes_${new Date().toISOString().split('T')[0]}.xlsx`;
      a.click(); toast.success('Excel exportado');
    } catch (e) { toast.error('Error al exportar'); }
  };

  const exportarPDF = async () => {
    try {
      const res = await api.get('/reportes/exportar-pdf', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url;
      a.download = `solicitudes_${new Date().toISOString().split('T')[0]}.pdf`;
      a.click(); toast.success('PDF exportado');
    } catch (e) { toast.error('Error al exportar'); }
  };

  const filtradas = solicitudes.filter(s => {
    if (filtroEstado !== 'todas' && s.estado !== filtroEstado) return false;
    if (filtroFecha && s.fecha_solicitud?.split('T')[0] !== filtroFecha) return false;
    return true;
  });

  const stats = {
    total: solicitudes.length,
    pendientes: solicitudes.filter(s => s.estado === 'pendiente').length,
    aprobadas: solicitudes.filter(s => s.estado === 'aprobada').length,
    rechazadas: solicitudes.filter(s => s.estado === 'rechazada').length,
    recibidas: solicitudes.filter(s => s.estado === 'recibida').length
  };

  const estadoBadge = (estado) => {
    const map = {
      pendiente: 'bg-amber-500/10 text-amber-400',
      aprobada: 'bg-emerald-500/10 text-emerald-400',
      rechazada: 'bg-rose-500/10 text-rose-400',
      en_compra: 'bg-blue-500/10 text-blue-400',
      recibida: 'bg-purple-500/10 text-purple-400'
    };
    return <span className={`px-2 py-1 rounded text-xs font-medium ${map[estado] || 'bg-white/5 text-slate-400'}`}>{estado}</span>;
  };

  if (loading) return <LoadingSpinner text="Cargando solicitudes..." />;

  return (
    <div className="min-h-screen bg-[#020617] text-white">
      <div className="sticky top-0 z-10 bg-slate-950/60 backdrop-blur-xl border-b border-white/10 p-4 flex justify-between items-center">
        <div className="flex items-center space-x-4">
          <button onClick={() => navigate('/dashboard-admin')} className="text-slate-400 hover:text-white p-1"><i className="fas fa-arrow-left text-xl"></i></button>
          <h1 className="text-xl font-display font-bold text-white">Solicitudes de Reposición</h1>
        </div>
        <div className="flex items-center space-x-2">
          <button onClick={exportarExcel} className="bg-emerald-600 text-white px-3 py-2 rounded-xl text-sm font-medium hover:bg-emerald-700 cursor-pointer no-light-override"><i className="fas fa-file-excel mr-1"></i>Excel</button>
          <button onClick={exportarPDF} className="bg-rose-600 text-white px-3 py-2 rounded-xl text-sm font-medium hover:bg-rose-700 cursor-pointer no-light-override"><i className="fas fa-file-pdf mr-1"></i>PDF</button>
        </div>
      </div>

      <div className="p-6">
        <div className="grid grid-cols-5 gap-4 mb-6">
          <div className="glass-panel rounded-xl p-4 text-center"><p className="text-slate-400 text-xs font-mono uppercase">Total</p><p className="text-2xl font-display font-bold text-white">{stats.total}</p></div>
          <div className="bg-amber-500/5 border border-amber-500/10 rounded-xl p-4 text-center"><p className="text-amber-400 text-xs">Pendientes</p><p className="text-2xl font-bold text-amber-400">{stats.pendientes}</p></div>
          <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-xl p-4 text-center"><p className="text-emerald-400 text-xs">Aprobadas</p><p className="text-2xl font-bold text-emerald-400">{stats.aprobadas}</p></div>
          <div className="bg-rose-500/5 border border-rose-500/10 rounded-xl p-4 text-center"><p className="text-rose-400 text-xs">Rechazadas</p><p className="text-2xl font-bold text-rose-400">{stats.rechazadas}</p></div>
          <div className="bg-purple-500/5 border border-purple-500/10 rounded-xl p-4 text-center"><p className="text-purple-400 text-xs">Recibidas</p><p className="text-2xl font-bold text-purple-400">{stats.recibidas}</p></div>
        </div>

        <div className="glass-panel rounded-xl p-6">
          <div className="flex flex-wrap gap-4 mb-6">
            <div className="flex items-center space-x-2">
              <label className="text-xs text-slate-400 font-medium">Estado:</label>
              <select value={filtroEstado} onChange={e => setFiltroEstado(e.target.value)} className="bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none">
                <option value="todas">Todas</option>
                <option value="pendiente">Pendientes</option>
                <option value="aprobada">Aprobadas</option>
                <option value="rechazada">Rechazadas</option>
                <option value="en_compra">En Compra</option>
                <option value="recibida">Recibidas</option>
              </select>
            </div>
            <div className="flex items-center space-x-2">
              <label className="text-xs text-slate-400 font-medium">Fecha:</label>
              <input type="date" value={filtroFecha} onChange={e => setFiltroFecha(e.target.value)} className="bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none" />
            </div>
            <div className="text-xs text-slate-500 flex items-center">{filtradas.length} resultado(s)</div>
          </div>

          <DataTable
            columns={[
              { header: 'ID', accessor: 'id' },
              { header: 'Producto', accessor: 'producto_nombre' },
              { header: 'Solicitante', accessor: 'solicitante' },
              { header: 'Cantidad', accessor: 'cantidad' },
              { header: 'Stock Actual', accessor: 'stock_actual' },
              { header: 'Urgencia', accessor: 'urgencia', render: (s) => (
                <span className={`px-2 py-1 rounded text-xs font-medium ${s.urgencia === 'critica' ? 'bg-rose-500/10 text-rose-400' : s.urgencia === 'alta' ? 'bg-orange-500/10 text-orange-400' : s.urgencia === 'media' ? 'bg-amber-500/10 text-amber-400' : 'bg-emerald-500/10 text-emerald-400'}`}>{s.urgencia}</span>
              )},
              { header: 'Estado', accessor: 'estado', render: (s) => estadoBadge(s.estado) },
              { header: 'Fecha', accessor: 'fecha_solicitud', render: (s) => new Date(s.fecha_solicitud).toLocaleDateString() },
              { header: 'Acciones', key: 'acciones', sortable: false, render: (s) => (
                s.estado === 'pendiente' ? (
                  <div className="flex space-x-2">
                    <button onClick={() => { setModalSolicitud(s); setCantidadAprobar(s.cantidad); setCostoUnitario(0); setModalTipo('aprobar'); }} className="bg-emerald-600 text-white px-3 py-1 rounded text-xs hover:bg-emerald-700 cursor-pointer no-light-override"><i className="fas fa-check mr-1"></i>Aprobar</button>
                    <button onClick={() => { setModalSolicitud(s); setMotivoRechazo(''); setModalTipo('rechazar'); }} className="bg-rose-600 text-white px-3 py-1 rounded text-xs hover:bg-rose-700 cursor-pointer no-light-override"><i className="fas fa-times mr-1"></i>Rechazar</button>
                  </div>
                ) : s.estado === 'rechazada' ? <span className="text-xs text-rose-400">{s.motivo_rechazo}</span> :
                  s.estado === 'aprobada' ? <span className="text-xs text-emerald-400">Cant: {s.cantidad_aprobada}</span> : null
              )},
            ]}
            data={filtradas}
            searchPlaceholder="Buscar solicitudes..."
            emptyMessage="No hay solicitudes"
          />
        </div>
      </div>

      {modalTipo === 'aprobar' && modalSolicitud && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="glass-panel-glow rounded-2xl p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-white">Aprobar Solicitud #{modalSolicitud.id}</h3>
              <button onClick={() => setModalTipo(null)} className="text-slate-400 hover:text-white p-1 cursor-pointer"><i className="fas fa-times text-xl"></i></button>
            </div>
            <p className="text-slate-400 mb-4 text-sm">
              Producto: <strong className="text-white">{modalSolicitud.producto_nombre}</strong><br />
              Solicitado: <strong className="text-white">{modalSolicitud.cantidad}</strong> unidades<br />
              Stock actual: <strong className="text-white">{modalSolicitud.stock_actual}</strong>
            </p>
            <div className="mb-4"><label className="block text-xs font-mono text-slate-400 uppercase mb-2">Cantidad a aprobar</label><input type="number" value={cantidadAprobar} onChange={e => setCantidadAprobar(Number(e.target.value))} min="1" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none" /></div>
            <div className="mb-4"><label className="block text-xs font-mono text-slate-400 uppercase mb-2">Costo Unitario de Compra (Bs.) *</label><input type="number" step="0.01" min="0.01" value={costoUnitario || ''} onChange={e => setCostoUnitario(Number(e.target.value))} placeholder="Precio al que se comprará" required className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" /></div>
            <div className="flex justify-end space-x-3">
              <button onClick={() => setModalTipo(null)} className="px-4 py-2 border border-white/10 rounded-xl text-sm text-slate-300 hover:bg-white/5 cursor-pointer">Cancelar</button>
              <button onClick={() => aprobarSolicitud(modalSolicitud.id)} disabled={saving} className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm hover:bg-emerald-700 disabled:opacity-50 cursor-pointer no-light-override">
                {saving ? <><i className="fas fa-spinner fa-spin mr-2"></i>Procesando...</> : <><i className="fas fa-check mr-2"></i>Confirmar y Generar Orden</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {modalTipo === 'rechazar' && modalSolicitud && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="glass-panel-glow rounded-2xl p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-white">Rechazar Solicitud #{modalSolicitud.id}</h3>
              <button onClick={() => setModalTipo(null)} className="text-slate-400 hover:text-white p-1 cursor-pointer"><i className="fas fa-times text-xl"></i></button>
            </div>
            <p className="text-slate-400 mb-4 text-sm">Producto: <strong className="text-white">{modalSolicitud.producto_nombre}</strong><br />Solicitante: <strong className="text-white">{modalSolicitud.solicitante}</strong></p>
            <div className="mb-4"><label className="block text-xs font-mono text-slate-400 uppercase mb-2">Motivo de rechazo</label><textarea value={motivoRechazo} onChange={e => setMotivoRechazo(e.target.value)} rows="3" placeholder="Ingrese el motivo..." className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none"></textarea></div>
            <div className="flex justify-end space-x-3">
              <button onClick={() => setModalTipo(null)} className="px-4 py-2 border border-white/10 rounded-xl text-sm text-slate-300 hover:bg-white/5 cursor-pointer">Cancelar</button>
              <button onClick={() => rechazarSolicitud(modalSolicitud.id)} disabled={saving} className="px-4 py-2 bg-rose-600 text-white rounded-xl text-sm hover:bg-rose-700 disabled:opacity-50 cursor-pointer no-light-override">
                {saving ? <><i className="fas fa-spinner fa-spin mr-2"></i>Procesando...</> : <><i className="fas fa-times mr-2"></i>Rechazar</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SolicitudesAdmin;
