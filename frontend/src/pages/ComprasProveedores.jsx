import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../components/Toast';
import LoadingSpinner from '../components/LoadingSpinner';
import DataTable from '../components/DataTable';

function ComprasProveedores() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));
  const toast = useToast();
  const [compras, setCompras] = useState([]);
  const [pagadas, setPagadas] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [section, setSection] = useState('pendientes');
  const [modalPagar, setModalPagar] = useState(null);
  const [facturaNumero, setFacturaNumero] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [filtroProveedor, setFiltroProveedor] = useState('');
  const [filtroFechaDesde, setFiltroFechaDesde] = useState('');
  const [filtroFechaHasta, setFiltroFechaHasta] = useState('');

  useEffect(() => {
    if (!user || !['admin', 'gerente', 'almacen'].includes(user.rol)) { navigate('/login'); return; }
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [pendRes, pagRes, histRes, provRes] = await Promise.all([
        api.get('/inventario/compras-pendientes'),
        api.get('/inventario/compras-pagadas-pendientes'),
        api.get('/reportes/compras'),
        api.get('/proveedores')
      ]);
      setCompras(pendRes.data);
      setPagadas(pagRes.data);
      setHistorial(histRes.data.compras || []);
      setProveedores(provRes.data);
    } catch (e) { toast.error('Error al cargar datos'); }
    setLoading(false);
  };

  const confirmarPago = async (id) => {
    if (!facturaNumero.trim()) { toast.warning('Ingrese número de factura'); return; }
    setSaving(true);
    try {
      await api.put(`/inventario/compras/${id}/pagar`, { factura_numero: facturaNumero, observaciones });
      setModalPagar(null); setFacturaNumero(''); setObservaciones('');
      toast.success('Pago registrado — Notificación enviada a almacén');
      cargarDatos();
    } catch (err) { toast.error(err.response?.data?.error || 'Error al registrar pago'); }
    setSaving(false);
  };

  const reimprimirFactura = (compra) => {
    const facturaData = {
      tipo: 'compra', numero_factura: compra.factura_numero,
      proveedor: compra.proveedor_nombre || 'Proveedor', producto: compra.producto_nombre,
      cantidad: compra.cantidad, total: compra.total || 0,
      fecha: compra.fecha_recepcion || compra.fecha_orden
    };
    localStorage.setItem('factura_compra_data', JSON.stringify(facturaData));
    window.open('/factura-compra', '_blank', 'width=800,height=900');
  };

  const exportarExcel = async () => {
    try {
      const res = await api.get('/reportes/exportar-excel', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url;
      a.download = `compras_${new Date().toISOString().split('T')[0]}.xlsx`;
      a.click(); toast.success('Excel exportado exitosamente');
    } catch (e) { toast.error('Error al exportar Excel'); }
  };

  const exportarPDF = async () => {
    try {
      const res = await api.get('/reportes/exportar-pdf', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url;
      a.download = `compras_${new Date().toISOString().split('T')[0]}.pdf`;
      a.click(); toast.success('PDF exportado exitosamente');
    } catch (e) { toast.error('Error al exportar PDF'); }
  };

  const historialFiltrado = historial.filter(c => {
    if (filtroProveedor && c.proveedor_nombre !== filtroProveedor) return false;
    if (filtroFechaDesde && c.fecha_recepcion && new Date(c.fecha_recepcion) < new Date(filtroFechaDesde)) return false;
    if (filtroFechaHasta && c.fecha_recepcion && new Date(c.fecha_recepcion) > new Date(filtroFechaHasta + 'T23:59:59')) return false;
    return true;
  });

  if (loading) return <LoadingSpinner text="Cargando compras..." />;

  return (
    <div className="min-h-screen bg-[#020617] text-white">
      <div className="sticky top-0 z-10 bg-slate-950/60 backdrop-blur-xl border-b border-white/10 p-4 flex justify-between items-center flex-wrap gap-2">
        <div className="flex items-center space-x-4">
          <button onClick={() => navigate('/dashboard-admin')} className="text-slate-400 hover:text-white p-1"><i className="fas fa-arrow-left text-xl"></i></button>
          <h1 className="text-xl font-display font-bold text-white">Compras a Proveedores</h1>
        </div>
        <div className="flex space-x-2">
          <button onClick={() => setSection('pendientes')} className={`px-4 py-2 rounded-xl text-sm font-medium transition ${section === 'pendientes' ? 'bg-amber-600 text-white no-light-override' : 'border border-white/10 text-slate-400 hover:text-white'}`}>
            Pendientes de Pago ({compras.length})
          </button>
          <button onClick={() => setSection('por-recibir')} className={`px-4 py-2 rounded-xl text-sm font-medium transition ${section === 'por-recibir' ? 'bg-blue-600 text-white no-light-override' : 'border border-white/10 text-slate-400 hover:text-white'}`}>
            Por Recibir ({pagadas.length})
          </button>
          <button onClick={() => setSection('historial')} className={`px-4 py-2 rounded-xl text-sm font-medium transition ${section === 'historial' ? 'bg-slate-600 text-white no-light-override' : 'border border-white/10 text-slate-400 hover:text-white'}`}>
            Historial
          </button>
        </div>
      </div>

      <div className="p-6">
        {section === 'pendientes' && (
          <div className="glass-panel rounded-xl p-6">
            <h3 className="text-xl font-bold mb-6 text-white"><i className="fas fa-credit-card mr-2 text-amber-400"></i>Órdenes Pendientes de Pago</h3>
            <p className="text-xs text-slate-400 mb-4"><i className="fas fa-info-circle mr-1"></i>Estas órdenes necesitan ser pagadas al proveedor. Al confirmar el pago se notificará al almacén.</p>
            {compras.length === 0 ? (
              <div className="text-center py-12"><i className="fas fa-check-circle text-5xl text-emerald-400 mb-4"></i><p className="text-slate-400">No hay órdenes pendientes de pago</p></div>
            ) : (
              <DataTable
                columns={[
                  { header: 'ID', accessor: 'id' }, { header: 'Producto', accessor: 'producto_nombre' }, { header: 'Cantidad', accessor: 'cantidad' },
                  { header: 'Costo Unit.', accessor: 'costo_unitario', render: (c) => `Bs. ${Number(c.costo_unitario || 0).toFixed(2)}` },
                  { header: 'Total', accessor: 'total', render: (c) => `Bs. ${Number(c.total || 0).toFixed(2)}` },
                  { header: 'Proveedor', accessor: 'proveedor_nombre', render: (c) => c.proveedor_nombre || 'Sin asignar' },
                  { header: 'Origen', key: 'origen', sortable: false, render: (c) => (
                    <span className={`px-2 py-1 rounded text-xs font-medium ${c.solicitud_id ? 'bg-blue-500/10 text-blue-400' : 'bg-purple-500/10 text-purple-400'}`}>{c.solicitud_id ? 'Solicitud' : 'Directa'}</span>
                  )},
                  { header: 'Fecha Orden', accessor: 'fecha_orden', render: (c) => c.fecha_orden ? new Date(c.fecha_orden).toLocaleDateString() : '' },
                  { header: 'Acción', key: 'accion', sortable: false, render: (c) => (
                    <button onClick={() => setModalPagar(c)} className="bg-amber-600 text-white px-4 py-2 rounded-xl text-xs hover:bg-amber-700 cursor-pointer no-light-override"><i className="fas fa-credit-card mr-2"></i>Pagar</button>
                  )},
                ]}
                data={compras} searchable={false} emptyMessage="No hay órdenes pendientes"
              />
            )}
          </div>
        )}
        {section === 'por-recibir' && (
          <div className="glass-panel rounded-xl p-6">
            <h3 className="text-xl font-bold mb-6 text-white"><i className="fas fa-box-open mr-2 text-blue-400"></i>Órdenes Pagadas — Por Recibir</h3>
            <p className="text-xs text-slate-400 mb-4"><i className="fas fa-info-circle mr-1"></i>Estas órdenes ya fueron pagadas. El almacén las recibirá físicamente para actualizar el stock.</p>
            {pagadas.length === 0 ? (
              <div className="text-center py-12"><i className="fas fa-check-circle text-5xl text-emerald-400 mb-4"></i><p className="text-slate-400">No hay órdenes pendientes de recepción</p></div>
            ) : (
              <DataTable
                columns={[
                  { header: 'ID', accessor: 'id' }, { header: 'Producto', accessor: 'producto_nombre' }, { header: 'Cantidad', accessor: 'cantidad' },
                  { header: 'Total', accessor: 'total', render: (c) => `Bs. ${Number(c.total || 0).toFixed(2)}` },
                  { header: 'Proveedor', accessor: 'proveedor_nombre', render: (c) => c.proveedor_nombre || 'Sin asignar' },
                  { header: 'Factura', accessor: 'factura_numero', render: (c) => <span className="font-mono text-xs font-medium">{c.factura_numero || '—'}</span> },
                  { header: 'Origen', key: 'origen', sortable: false, render: (c) => (
                    <span className={`px-2 py-1 rounded text-xs font-medium ${c.solicitud_id ? 'bg-blue-500/10 text-blue-400' : 'bg-purple-500/10 text-purple-400'}`}>{c.solicitud_id ? 'Solicitud' : 'Directa'}</span>
                  )},
                  { header: 'Fecha Pago', accessor: 'fecha_pago', render: (c) => c.fecha_pago ? new Date(c.fecha_pago).toLocaleDateString() : '' },
                  { header: 'Estado', key: 'estado-view', sortable: false, render: () => <span className="px-2 py-1 rounded text-xs font-medium bg-white/5 text-slate-400">Esperando almacén</span> },
                ]}
                data={pagadas} searchable={false} emptyMessage="No hay órdenes por recibir"
              />
            )}
          </div>
        )}
        {section === 'historial' && (
          <div className="glass-panel rounded-xl p-6">
            <div className="flex justify-between items-center mb-6 flex-wrap gap-2">
              <h3 className="text-xl font-bold text-white">Historial de Compras</h3>
              <div className="flex space-x-2">
                <button onClick={exportarExcel} className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-emerald-700 cursor-pointer no-light-override"><i className="fas fa-file-excel mr-2"></i>Excel</button>
                <button onClick={exportarPDF} className="bg-rose-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-rose-700 cursor-pointer no-light-override"><i className="fas fa-file-pdf mr-2"></i>PDF</button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div><label className="block text-xs font-mono text-slate-400 uppercase mb-1">Proveedor</label>
                <select value={filtroProveedor} onChange={e => setFiltroProveedor(e.target.value)} className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none">
                  <option value="">Todos</option>
                  {[...new Set(historial.map(h => h.proveedor_nombre).filter(Boolean))].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div><label className="block text-xs font-mono text-slate-400 uppercase mb-1">Desde</label><input type="date" value={filtroFechaDesde} onChange={e => setFiltroFechaDesde(e.target.value)} className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none" /></div>
              <div><label className="block text-xs font-mono text-slate-400 uppercase mb-1">Hasta</label><input type="date" value={filtroFechaHasta} onChange={e => setFiltroFechaHasta(e.target.value)} className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none" /></div>
            </div>
            <DataTable
              columns={[
                { header: 'ID', accessor: 'id' }, { header: 'Producto', accessor: 'producto_nombre' }, { header: 'Cantidad', accessor: 'cantidad' },
                { header: 'Total', accessor: 'total', render: (c) => `Bs. ${Number(c.total).toFixed(2)}` }, { header: 'Proveedor', accessor: 'proveedor_nombre', render: (c) => c.proveedor_nombre || 'Sin asignar' },
                { header: 'Factura', accessor: 'factura_numero', render: (c) => c.factura_numero || 'N/A' }, { header: 'Fecha Recepción', accessor: 'fecha_recepcion', render: (c) => c.fecha_recepcion ? new Date(c.fecha_recepcion).toLocaleDateString() : 'N/A' },
                { header: 'Acción', key: 'accion', sortable: false, render: (c) => <button onClick={() => reimprimirFactura(c)} className="text-blue-400 hover:text-blue-300 text-sm"><i className="fas fa-print mr-1"></i>Reimprimir</button> },
              ]}
              data={historialFiltrado} searchPlaceholder="Buscar en historial..." emptyMessage="No hay compras en el historial"
            />
          </div>
        )}
      </div>

      {modalPagar && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="glass-panel-glow rounded-2xl p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-white">Registrar Pago a Proveedor</h3>
              <button onClick={() => { setModalPagar(null); setFacturaNumero(''); setObservaciones(''); }} className="text-slate-400 hover:text-white p-1 cursor-pointer"><i className="fas fa-times text-xl"></i></button>
            </div>
            <div className="mb-4 p-4 bg-slate-950/50 border border-white/5 rounded-xl space-y-1 text-sm">
              <p className="text-slate-400">Producto: <strong className="text-white">{modalPagar.producto_nombre}</strong></p>
              <p className="text-slate-400">Cantidad: <strong className="text-white">{modalPagar.cantidad}</strong> unidades</p>
              <p className="text-slate-400">Proveedor: <strong className="text-white">{modalPagar.proveedor_nombre || 'Sin asignar'}</strong></p>
              <p className="text-slate-400">Costo Unitario: <strong className="text-white">Bs. {Number(modalPagar.costo_unitario || 0).toFixed(2)}</strong></p>
              <p className="text-base font-bold text-purple-400 pt-1 border-t border-white/10">Total a Pagar: Bs. {Number(modalPagar.total || 0).toFixed(2)}</p>
            </div>
            <div className="space-y-3">
              <div><label className="block text-xs font-mono text-slate-400 uppercase mb-2">Número de Factura *</label><input type="text" value={facturaNumero} onChange={e => setFacturaNumero(e.target.value)} placeholder="Ej: 001-001-123456" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" required /></div>
              <div><label className="block text-xs font-mono text-slate-400 uppercase mb-2">Observaciones</label><textarea value={observaciones} onChange={e => setObservaciones(e.target.value)} rows="2" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none"></textarea></div>
            </div>
            <div className="flex justify-end space-x-3 mt-4">
              <button onClick={() => { setModalPagar(null); setFacturaNumero(''); setObservaciones(''); }} className="px-4 py-2 border border-white/10 rounded-xl text-sm text-slate-300 hover:bg-white/5 cursor-pointer">Cancelar</button>
              <button onClick={() => confirmarPago(modalPagar.id)} disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded-xl text-sm hover:bg-blue-700 disabled:opacity-50 cursor-pointer no-light-override">
                {saving ? <><i className="fas fa-spinner fa-spin mr-2"></i>Procesando...</> : <><i className="fas fa-check mr-2"></i>Confirmar Pago</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ComprasProveedores;
