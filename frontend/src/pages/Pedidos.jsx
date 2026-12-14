import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../components/Toast';
import LoadingSpinner from '../components/LoadingSpinner';
import DataTable from '../components/DataTable';
import Sidebar from '../components/Sidebar';

function Pedidos() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));
  const toast = useToast();
  const [section, setSection] = useState('pendientes');
  const [pedidos, setPedidos] = useState([]);
  const [misVentas, setMisVentas] = useState([]);
  const [pedidoDetalle, setPedidoDetalle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [clienteId, setClienteId] = useState('');
  const [clientes, setClientes] = useState([]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    if (!user || !['vendedor', 'admin'].includes(user.rol)) { navigate('/login'); return; }
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [pedRes, ventRes, cliRes] = await Promise.all([
        api.get('/pedidos'),
        api.get('/ventas/mis-ventas'),
        api.get('/usuarios/clientes')
      ]);
      setPedidos(pedRes.data.filter(p => p.estado === 'pendiente'));
      setMisVentas(ventRes.data);
      setClientes(cliRes.data);
    } catch (e) { toast.error('Error al cargar datos'); }
    setLoading(false);
  };

  const estadoBadge = (estado) => {
    const map = {
      pendiente: 'bg-amber-500/10 text-amber-400',
      completado: 'bg-emerald-500/10 text-emerald-400',
      cancelado: 'bg-rose-500/10 text-rose-400'
    };
    return <span className={`px-2 py-1 rounded text-xs font-medium ${map[estado] || ''}`}>{estado}</span>;
  };

  const registrarVentaDesdePedido = async (pedido) => {
    let prods = [];
    try {
      prods = typeof pedido.productos === 'string' ? JSON.parse(pedido.productos) : pedido.productos;
    } catch { toast.error('Error al leer productos del pedido'); return; }
    if (!Array.isArray(prods) || prods.length === 0) { toast.error('Pedido sin productos'); return; }

    setSaving(true);
    let nitCliente = null;
    const total = Number(pedido.total) || 0;
    if (total >= 1000) {
      nitCliente = prompt('El monto supera Bs. 1,000.\nIngrese el NIT/C.I. del comprador:');
      if (!nitCliente) { toast.error('NIT requerido para montos > Bs. 1,000'); setSaving(false); return; }
    }

    try {
      await api.post('/ventas', {
        productos_carrito: prods.map(p => ({
          id: p.id, nombre: p.nombre, precio: Number(p.precio) || 0, cantidad: Number(p.cantidad) || 1
        })),
        cliente_id: pedido.cliente_id || null,
        cliente_nombre: pedido.cliente_nombre || 'Cliente',
        cliente_nit: nitCliente || 'No registrado',
        descuento_porcentaje: 0,
        vendedor_nombre: user.nombre
      });

      await api.put(`/pedidos/${pedido.id}/estado`, { estado: 'completado' });

      localStorage.setItem('venta_actual_factura', JSON.stringify({
        productos: prods.map(item => ({
          nombre: item.nombre, cantidad: Number(item.cantidad) || 1,
          precio: Number(item.precio) || 0
        })),
        cliente_nombre: pedido.cliente_nombre || 'Cliente',
        cliente_nit: nitCliente || 'No registrado',
        email_cliente: '',
        total: pedido.total,
        fecha: new Date().toISOString().split('T')[0],
        hora: new Date().toLocaleTimeString()
      }));

      toast.success('Venta registrada y factura generada');
      window.open('/factura', '_blank', 'width=800,height=900');
      cargarDatos();
    } catch (err) { toast.error(err.response?.data?.error || 'Error al registrar venta'); }
    setSaving(false);
  };

  if (loading) return <LoadingSpinner text="Cargando pedidos..." />;

  const navItems = [
    { key: 'pendientes', icon: 'fa-clock', label: 'Pedidos Pendientes' },
    { key: 'mis-ventas', icon: 'fa-history', label: 'Mis Ventas' },
    { key: 'volver', icon: 'fa-arrow-left', label: 'Volver' },
  ];

  const handleNavClick = (key) => {
    if (key === 'volver') { navigate('/dashboard-vendedor'); return; }
    setSection(key);
  };

  return (
    <div className="flex h-screen bg-[#020617] text-white overflow-hidden">
      <Sidebar title="Pedidos" icon="fa-clipboard-list" items={navItems} user={user} onLogout={() => { localStorage.clear(); navigate('/'); }} activeSection={section} onSectionChange={handleNavClick} collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(c => !c)} />
      <div className="flex-1 overflow-y-auto">
        <div className="sticky top-0 z-10 bg-slate-950/60 backdrop-blur-xl border-b border-white/10 p-4">
          <h1 className="text-xl font-display font-bold text-white">
            {section === 'pendientes' ? 'Pedidos Pendientes' : 'Mis Ventas'}
          </h1>
        </div>
        <div className="p-6">
          {section === 'pendientes' && (
            <div className="glass-panel rounded-xl p-6">
              <h3 className="text-xl font-bold mb-6 text-white">Pedidos de Clientes</h3>
              <DataTable
                columns={[
                  { header: 'ID', accessor: 'id' },
                  { header: 'Cliente', accessor: 'cliente_nombre' },
                  { header: 'Productos', accessor: 'productos', sortable: false, render: (p) => {
                    try { const prods = typeof p.productos === 'string' ? JSON.parse(p.productos) : p.productos; return Array.isArray(prods) ? prods.map(pr => `${pr.nombre} x${pr.cantidad}`).join(', ') : 'Ver detalle'; }
                    catch { return 'Ver detalle'; }
                  }},
                  { header: 'Total', accessor: 'total', render: (p) => `Bs. ${Number(p.total).toFixed(2)}` },
                  { header: 'Estado', accessor: 'estado', render: (p) => estadoBadge(p.estado) },
                  { header: 'Fecha', accessor: 'fecha', render: (p) => p.fecha ? new Date(p.fecha).toLocaleDateString() : '' },
                  { header: 'Acciones', key: 'acciones', sortable: false, render: (p) => (
                    <div className="flex space-x-2">
                      <button onClick={() => setPedidoDetalle(p)} className="text-blue-400 hover:text-blue-300 text-sm"><i className="fas fa-eye"></i></button>
                      <button onClick={() => registrarVentaDesdePedido(p)} disabled={saving} className="bg-emerald-600 text-white px-3 py-1 rounded text-xs hover:bg-emerald-700 disabled:opacity-50 cursor-pointer no-light-override">
                        <i className="fas fa-file-invoice mr-1"></i>Registrar Venta
                      </button>
                    </div>
                  )},
                ]}
                data={pedidos}
                searchPlaceholder="Buscar pedidos pendientes..."
                emptyMessage="No hay pedidos pendientes"
              />
            </div>
          )}
          {section === 'mis-ventas' && (
            <div className="glass-panel rounded-xl p-6">
              <h3 className="text-xl font-bold mb-6 text-white">Historial de Ventas</h3>
              <DataTable
                columns={[
                  { header: 'ID', accessor: 'id' },
                  { header: 'Producto', accessor: 'producto_nombre' },
                  { header: 'Cantidad', accessor: 'cantidad' },
                  { header: 'Total', accessor: 'total', render: (v) => `Bs. ${v.total}` },
                  { header: 'Cliente', accessor: 'cliente', render: (v) => v.cliente || 'Sin registrar' },
                  { header: 'Fecha', accessor: 'fecha' },
                ]}
                data={misVentas}
                pageSize={15}
                searchPlaceholder="Buscar en historial..."
                emptyMessage="No hay ventas registradas"
              />
            </div>
          )}
        </div>
      </div>

      {pedidoDetalle && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="glass-panel-glow rounded-2xl p-6 w-full max-w-lg">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-xl font-bold text-white">Pedido #{pedidoDetalle.id}</h3>
              <button onClick={() => setPedidoDetalle(null)} className="text-slate-400 hover:text-white p-1 cursor-pointer"><i className="fas fa-times text-xl"></i></button>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-4 p-4 bg-slate-950/50 border border-white/5 rounded-xl">
                <div><p className="text-xs text-slate-400">Cliente</p><p className="font-semibold text-white">{pedidoDetalle.cliente_nombre}</p></div>
                <div><p className="text-xs text-slate-400">Estado</p>{estadoBadge(pedidoDetalle.estado)}</div>
                <div><p className="text-xs text-slate-400">Total</p><p className="font-semibold text-emerald-400">Bs. {Number(pedidoDetalle.total).toFixed(2)}</p></div>
                <div><p className="text-xs text-slate-400">Fecha</p><p className="font-semibold text-white">{pedidoDetalle.fecha ? new Date(pedidoDetalle.fecha).toLocaleDateString() : ''}</p></div>
              </div>
              <div>
                <h4 className="font-bold mb-2 text-white">Productos</h4>
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-white/10 bg-white/[0.02]"><th className="px-3 py-2 text-left text-[10px] font-mono text-slate-400 uppercase">Producto</th><th className="px-3 py-2 text-left text-[10px] font-mono text-slate-400 uppercase">Cant</th><th className="px-3 py-2 text-left text-[10px] font-mono text-slate-400 uppercase">Precio</th><th className="px-3 py-2 text-left text-[10px] font-mono text-slate-400 uppercase">Subtotal</th></tr></thead>
                  <tbody className="divide-y divide-white/5">
                    {(() => {
                      try {
                        const prods = typeof pedidoDetalle.productos === 'string' ? JSON.parse(pedidoDetalle.productos) : pedidoDetalle.productos;
                        return Array.isArray(prods) ? prods.map((pr, i) => (
                          <tr key={i}>
                            <td className="px-3 py-2 text-slate-300">{pr.nombre}</td>
                            <td className="px-3 py-2 text-slate-300">{pr.cantidad}</td>
                            <td className="px-3 py-2 text-slate-300">Bs. {(Number(pr.precio) || 0).toFixed(2)}</td>
                            <td className="px-3 py-2 text-slate-300">Bs. {((Number(pr.precio) || 0) * (Number(pr.cantidad) || 0)).toFixed(2)}</td>
                          </tr>
                        )) : <tr><td colSpan="4" className="text-center py-2 text-slate-500">Sin productos</td></tr>;
                      } catch { return <tr><td colSpan="4" className="text-center py-2 text-slate-500">Error al cargar productos</td></tr>; }
                    })()}
                  </tbody>
                </table>
              </div>
              <div className="flex justify-end space-x-2">
                <button onClick={() => registrarVentaDesdePedido(pedidoDetalle)} disabled={saving} className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm hover:bg-emerald-700 disabled:opacity-50 cursor-pointer no-light-override">
                  <i className="fas fa-file-invoice mr-1"></i>Registrar Venta
                </button>
                <button onClick={() => setPedidoDetalle(null)} className="px-4 py-2 border border-white/10 rounded-xl text-sm text-slate-300 hover:bg-white/5 cursor-pointer">Cerrar</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Pedidos;
