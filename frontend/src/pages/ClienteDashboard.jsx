import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../components/Toast';
import { useTheme } from '../components/ThemeProvider';
import { useNotifications } from '../components/SocketProvider';
import LoadingSpinner from '../components/LoadingSpinner';
import DataTable from '../components/DataTable';
import NotificationPanel from '../components/NotificationPanel';
import Sidebar from '../components/Sidebar';

function ClienteDashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));
  const toast = useToast();
  const { dark, toggle: toggleDark } = useTheme();
  const [section, setSection] = useState('perfil');
  const [perfil, setPerfil] = useState(null);
  const [compras, setCompras] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifCount, setNotifCount] = useState(0);
  const [showNotifs, setShowNotifs] = useState(false);
  const [carrito, setCarrito] = useState(() => {
    try { return JSON.parse(localStorage.getItem('carrito_cliente')) || []; }
    catch { return []; }
  });

  useEffect(() => {
    if (!user || user.rol !== 'cliente') { navigate('/login'); return; }
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [pRes, cRes, pedRes] = await Promise.all([
        api.get('/auth/perfil'), api.get('/ventas/mis-compras'), api.get('/pedidos')
      ]);
      setPerfil(pRes.data);
      setCompras(cRes.data);
      setPedidos(pedRes.data.filter(p => p.cliente_id == user.id));
    } catch (e) { toast.error('Error al cargar datos'); }
    setLoading(false);
  };

  const cargarPedidosLigero = useCallback(async () => {
    try {
      const res = await api.get('/pedidos');
      setPedidos(res.data.filter(p => p.cliente_id == user.id));
    } catch {}
  }, [user.id]);

  useNotifications(useCallback((data) => {
    const notifs = (data.pedidos_pendientes || 0) + (data.promociones?.length || 0);
    setNotifCount(notifs);
    if (data.pedido_actualizado || data.tipo === 'pedido_actualizado') {
      const estado = data.estado || data.pedido_actualizado?.estado;
      if (estado) toast.info(`Tu pedido ha sido actualizado a: ${estado}`, 5000);
      cargarPedidosLigero();
    }
    if (data.pedido_creado) { cargarPedidosLigero(); }
  }, [cargarPedidosLigero]));

  const handleLogout = () => { localStorage.clear(); navigate('/'); };
  useEffect(() => { localStorage.setItem('carrito_cliente', JSON.stringify(carrito)); }, [carrito]);

  const cambiarCantidadCarrito = (id, delta) => {
    const item = carrito.find(i => i.id === id);
    if (!item) return;
    const nueva = item.cantidad + delta;
    if (nueva < 1) return;
    item.cantidad = nueva;
    setCarrito([...carrito]);
  };

  const eliminarDelCarrito = (id) => {
    setCarrito(carrito.filter(item => item.id !== id));
    toast.info('Producto eliminado del carrito');
  };

  const subtotalCarrito = carrito.reduce((s, i) => s + (Number(i.precio) || 0) * (Number(i.cantidad) || 0), 0);
  const ivaCarrito = subtotalCarrito * 0.13;
  const totalCarrito = subtotalCarrito + ivaCarrito;

  const finalizarPedido = async () => {
    if (carrito.length === 0) { toast.warning('Carrito vacío'); return; }
    setSaving(true);
    try {
      await api.post('/pedidos', {
        cliente_id: user.id, cliente_nombre: user.nombre,
        productos: carrito, subtotal: subtotalCarrito, iva: ivaCarrito, total: totalCarrito
      });
      setCarrito([]);
      localStorage.removeItem('carrito_cliente');
      toast.success('Pedido realizado exitosamente. Estado: pendiente');
      cargarDatos();
    } catch (err) { toast.error(err.response?.data?.error || 'Error al realizar pedido'); }
    setSaving(false);
  };

  const nivel = perfil ? (perfil.antiguedad >= 5 ? 'Oro' : perfil.antiguedad >= 3 ? 'Plata' : perfil.antiguedad >= 1 ? 'Bronce' : 'Nuevo') : 'Nuevo';
  const nivelIcono = nivel === 'Oro' ? 'fa-crown text-yellow-500' : nivel === 'Plata' ? 'fa-gem text-gray-400' : nivel === 'Bronce' ? 'fa-star text-yellow-700' : 'fa-leaf text-green-500';
  const configDescuentos = { año1: 10, año3: 15, año5: 20 };

  if (loading) return <LoadingSpinner text="Cargando perfil..." />;

  const navItems = [
    { key: 'perfil', icon: 'fa-user', label: 'Mi Perfil' },
    { key: 'carrito', icon: 'fa-shopping-cart', label: 'Mi Carrito', badge: carrito.length > 0 ? carrito.reduce((s, i) => s + i.cantidad, 0) : 0 },
    { key: 'pedidos', icon: 'fa-clipboard-list', label: 'Mis Pedidos' },
    { key: 'compras', icon: 'fa-shopping-bag', label: 'Mis Compras' },
    { key: 'descuentos', icon: 'fa-tag', label: 'Mis Descuentos' },
  ];

  return (
    <div className="flex h-screen bg-[#020617] text-white overflow-hidden">
      <Sidebar title="Mi Cuenta" icon="fa-user-circle" items={navItems} user={user} onLogout={handleLogout} activeSection={section} onSectionChange={setSection} collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(c => !c)} />
      <div className="flex-1 overflow-y-auto">
        <div className="sticky top-0 z-10 bg-slate-950/60 backdrop-blur-xl border-b border-white/10 p-4 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <button onClick={() => setSidebarCollapsed(c => !c)} className="text-slate-400 hover:text-white md:hidden p-1"><i className="fas fa-bars text-xl"></i></button>
            <h1 className="text-xl font-display font-bold text-white">
              {section === 'perfil' ? 'Mi Perfil' : section === 'carrito' ? 'Mi Carrito' : section === 'pedidos' ? 'Mis Pedidos' : section === 'compras' ? 'Mis Compras' : 'Mis Descuentos'}
            </h1>
          </div>
          <div className="flex items-center space-x-3">
            <div className="relative">
              <button onClick={() => setShowNotifs(s => !s)} className="text-slate-400 hover:text-white relative p-1">
                <i className="fas fa-bell text-lg"></i>
                {notifCount > 0 && <span className="absolute -top-2 -right-2 bg-rose-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">{notifCount > 9 ? '9+' : notifCount}</span>}
              </button>
              {showNotifs && <NotificationPanel onClose={() => setShowNotifs(false)} />}
            </div>
            <button onClick={toggleDark} className="text-slate-400 hover:text-white p-1.5 rounded-lg border border-white/5 cursor-pointer">
              <i className={`fas ${dark ? 'fa-sun text-amber-400' : 'fa-moon'} text-lg`}></i>
            </button>
          </div>
        </div>
        <div className="p-6">
          {section === 'perfil' && perfil && (
            <div className="glass-panel rounded-xl p-6">
              <div className="flex items-center mb-6">
                <div className="w-20 h-20 bg-gradient-to-r from-emerald-600 to-teal-600 rounded-full flex items-center justify-center text-white text-3xl font-bold">
                  <i className="fas fa-user"></i>
                </div>
                <div className="ml-6">
                  <h3 className="text-2xl font-bold text-white">{perfil.nombre}</h3>
                  <p className="text-slate-400">{perfil.email}</p>
                  <p className="text-slate-400">{perfil.telefono || 'No registrado'}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="glass-pill rounded-xl p-4"><p className="text-slate-400 text-xs">Fecha de Registro</p><p className="font-semibold text-white">{new Date(perfil.fecha_registro).toLocaleDateString()}</p></div>
                <div className="glass-pill rounded-xl p-4"><p className="text-slate-400 text-xs">Antigüedad</p><p className="font-semibold text-white">{perfil.antiguedad} año(s)</p></div>
                <div className="glass-pill rounded-xl p-4"><p className="text-slate-400 text-xs">Nivel</p><p className="font-semibold text-white"><i className={`fas ${nivelIcono} mr-2`}></i>{nivel}</p></div>
              </div>
              {perfil.descuento > 0 && (
                <div className="mt-4 p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-xl">
                  <p className="text-emerald-400 text-sm"><i className="fas fa-tag mr-2"></i>Tu descuento por antigüedad: <strong>{perfil.descuento}%</strong></p>
                </div>
              )}
            </div>
          )}
          {section === 'carrito' && (
            <div className="glass-panel rounded-xl p-6">
              <h3 className="text-xl font-bold mb-6 text-white">Mi Carrito de Compras</h3>
              {carrito.length === 0 ? (
                <div className="text-center py-12">
                  <i className="fas fa-shopping-cart text-5xl text-slate-600 mb-4"></i>
                  <p className="text-slate-400">Tu carrito está vacío</p>
                  <a href="/" className="text-purple-400 font-semibold mt-2 inline-block text-sm">Ir a la tienda →</a>
                </div>
              ) : (
                <>
                  <div className="space-y-3 mb-6">
                    {carrito.map(item => (
                      <div key={item.id} className="flex items-center justify-between border-b border-white/10 pb-3">
                        <div className="flex-1"><p className="font-semibold text-slate-200">{item.nombre}</p><p className="text-xs text-slate-400">Bs. {(Number(item.precio) || 0).toFixed(2)} c/u</p></div>
                        <div className="flex items-center space-x-3">
                          <div className="flex items-center border border-white/10 rounded-xl">
                            <button onClick={() => cambiarCantidadCarrito(item.id, -1)} className="px-3 py-1 text-slate-400 hover:text-white rounded-l-xl">-</button>
                            <span className="px-3 py-1 text-white font-medium text-sm">{item.cantidad}</span>
                            <button onClick={() => cambiarCantidadCarrito(item.id, 1)} className="px-3 py-1 text-slate-400 hover:text-white rounded-r-xl">+</button>
                          </div>
                          <span className="font-bold text-white w-20 text-right text-sm">Bs. {((Number(item.precio) || 0) * (Number(item.cantidad) || 0)).toFixed(2)}</span>
                          <button onClick={() => eliminarDelCarrito(item.id)} className="text-rose-400 hover:text-rose-300"><i className="fas fa-trash"></i></button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-white/10 pt-4 space-y-2">
                    <div className="flex justify-between text-slate-400 text-sm"><span>Subtotal:</span><span className="text-slate-200">Bs. {subtotalCarrito.toFixed(2)}</span></div>
                    <div className="flex justify-between text-slate-400 text-sm"><span>IVA (13%):</span><span className="text-slate-200">Bs. {ivaCarrito.toFixed(2)}</span></div>
                    <div className="flex justify-between font-bold text-base text-white"><span>Total:</span><span>Bs. {totalCarrito.toFixed(2)}</span></div>
                  </div>
                  <button onClick={finalizarPedido} disabled={saving} className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white py-3 rounded-xl hover:shadow-lg hover:shadow-emerald-500/25 disabled:opacity-50 mt-6 text-sm font-medium cursor-pointer no-light-override">
                    {saving ? <><i className="fas fa-spinner fa-spin mr-2"></i>Procesando...</> : <><i className="fas fa-check mr-2"></i>Finalizar Pedido</>}
                  </button>
                </>
              )}
            </div>
          )}
          {section === 'pedidos' && (
            <div className="glass-panel rounded-xl p-6">
              <h3 className="text-xl font-bold mb-6 text-white">Mis Pedidos</h3>
              <DataTable
                columns={[
                  { header: 'ID', accessor: 'id' },
                  { header: 'Productos', accessor: 'productos', sortable: false, render: (p) => {
                    try { const prods = typeof p.productos === 'string' ? JSON.parse(p.productos) : p.productos; return Array.isArray(prods) ? prods.map(pr => `${pr.nombre} x${pr.cantidad}`).join(', ') : 'Ver detalle'; }
                    catch { return 'Ver detalle'; }
                  }},
                  { header: 'Total', accessor: 'total', render: (p) => `Bs. ${Number(p.total).toFixed(2)}` },
                  { header: 'Estado', accessor: 'estado', render: (p) => {
                    const map = { pendiente: 'bg-amber-500/10 text-amber-400', aprobado: 'bg-blue-500/10 text-blue-400', despachado: 'bg-purple-500/10 text-purple-400', entregado: 'bg-emerald-500/10 text-emerald-400', completado: 'bg-emerald-500/10 text-emerald-400', cancelado: 'bg-rose-500/10 text-rose-400' };
                    return <span className={`px-2 py-1 rounded text-xs font-medium ${map[p.estado] || 'bg-white/5 text-slate-400'}`}>{p.estado}</span>;
                  }},
                  { header: 'Fecha', accessor: 'fecha', render: (p) => p.fecha ? new Date(p.fecha).toLocaleDateString() : '' },
                ]}
                data={pedidos}
                searchPlaceholder="Buscar pedidos..."
                emptyMessage="No tienes pedidos realizados"
              />
            </div>
          )}
          {section === 'compras' && (
            <div className="glass-panel rounded-xl p-6">
              <h3 className="text-xl font-bold mb-6 text-white">Historial de Compras</h3>
              <DataTable
                columns={[
                  { header: 'ID', accessor: 'id' }, { header: 'Producto', accessor: 'producto_nombre' },
                  { header: 'Cantidad', accessor: 'cantidad' }, { header: 'Total', accessor: 'total', render: (v) => `Bs. ${v.total}` },
                  { header: 'Vendedor', accessor: 'vendedor' }, { header: 'Fecha', accessor: 'fecha' },
                ]}
                data={compras}
                pageSize={10}
                searchPlaceholder="Buscar compras..."
                emptyMessage="No has realizado ninguna compra aún"
              />
            </div>
          )}
          {section === 'descuentos' && (
            <div className="glass-panel rounded-xl p-6">
              <h3 className="text-xl font-bold mb-6 text-white">Mis Beneficios por Antigüedad</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className={`glass-pill rounded-xl p-6 text-center ${nivel === 'Bronce' ? 'ring-2 ring-amber-500/50' : ''}`}>
                  <i className="fas fa-star text-3xl text-amber-400 mb-3"></i>
                  <h4 className="font-bold text-white">Nivel Bronce</h4>
                  <p className="text-xs text-slate-400">1 año de antigüedad</p>
                  <p className="text-emerald-400 font-bold mt-2">{configDescuentos.año1}% descuento</p>
                </div>
                <div className={`glass-pill rounded-xl p-6 text-center ${nivel === 'Plata' ? 'ring-2 ring-slate-400/50' : ''}`}>
                  <i className="fas fa-gem text-3xl text-slate-400 mb-3"></i>
                  <h4 className="font-bold text-white">Nivel Plata</h4>
                  <p className="text-xs text-slate-400">3 años de antigüedad</p>
                  <p className="text-emerald-400 font-bold mt-2">{configDescuentos.año3}% descuento</p>
                </div>
                <div className={`glass-pill rounded-xl p-6 text-center ${nivel === 'Oro' ? 'ring-2 ring-amber-500/50' : ''}`}>
                  <i className="fas fa-crown text-3xl text-amber-300 mb-3"></i>
                  <h4 className="font-bold text-white">Nivel Oro</h4>
                  <p className="text-xs text-slate-400">5 años de antigüedad</p>
                  <p className="text-emerald-400 font-bold mt-2">{configDescuentos.año5}% descuento</p>
                </div>
              </div>
              {perfil && (
                <div className="mt-6 p-4 bg-blue-500/5 border border-blue-500/10 rounded-xl">
                  <p className="text-center text-blue-400 text-sm">
                    <i className="fas fa-info-circle mr-2"></i>
                    Tu nivel actual: <strong>{nivel}</strong> — Descuento aplicable: <strong>{perfil.descuento}%</strong>
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ClienteDashboard;
