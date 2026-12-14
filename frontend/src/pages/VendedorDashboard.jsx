import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../components/Toast';
import { useTheme } from '../components/ThemeProvider';
import LoadingSpinner from '../components/LoadingSpinner';
import DataTable from '../components/DataTable';
import TourGuide from '../components/TourGuide';
import NotificationPanel from '../components/NotificationPanel';
import Sidebar from '../components/Sidebar';
import { useCarritoPersistente } from '../hooks/useCarritoPersistente';
import { useNotifications } from '../components/SocketProvider';

function VendedorDashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));
  const toast = useToast();
  const { dark, toggle: toggleDark } = useTheme();
  const [section, setSection] = useState(() => localStorage.getItem('vendedor_section') || 'ventas');
  const [productos, setProductos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [ventasList, setVentasList] = useState([]);
  const [promociones, setPromociones] = useState([]);
  const [productoId, setProductoId] = useState('');
  const [cantidad, setCantidad] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem('sidebar_collapsed') === 'true');
  const [notifCount, setNotifCount] = useState(0);
  const [showNotifs, setShowNotifs] = useState(false);
  const { carrito, clienteId, setClienteId, agregar, eliminar, limpiar } = useCarritoPersistente();

  useEffect(() => {
    if (!user || user.rol !== 'vendedor') { navigate('/login'); return; }
    cargarDatos();
    const timer = setTimeout(() => setShowTour(true), 2000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => { localStorage.setItem('vendedor_section', section); }, [section]);

  useNotifications(useCallback((data) => {
    const notifs = (data.pedidos_pendientes || 0) + (data.stock_bajo || 0);
    setNotifCount(notifs);
    if (data.pedidos_pendientes > 0) {
      toast.info(`Tienes ${data.pedidos_pendientes} pedido(s) pendiente(s) de clientes`, 5000);
    }
  }, []));

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [pRes, cRes, vRes, promRes] = await Promise.all([
        api.get('/productos'), api.get('/usuarios/clientes'),
        api.get('/ventas/mis-ventas'), api.get('/promociones/activas')
      ]);
      setProductos(pRes.data); setClientes(cRes.data);
      setVentasList(vRes.data); setPromociones(promRes.data);
    } catch (e) { toast.error('Error al cargar datos'); }
    setLoading(false);
  };

  const handleLogout = () => { localStorage.clear(); navigate('/'); };

  const selectProducto = productos.find(p => p.id == productoId);
  const descuentoCliente = (() => {
    if (!clienteId) return 0;
    const cl = clientes.find(c => c.id == clienteId);
    if (!cl) return 0;
    const años = Math.floor((Date.now() - new Date(cl.fecha_registro).getTime()) / (1000 * 60 * 60 * 24 * 365));
    if (años >= 5) return 20; if (años >= 3) return 15; if (años >= 1) return 10;
    return 0;
  })();

  const agregarAlCarrito = () => {
    if (!productoId || cantidad <= 0) { toast.warning('Seleccione producto y cantidad'); return; }
    const prod = productos.find(p => p.id == productoId);
    if (!prod || cantidad > prod.stock) { toast.error(`Stock insuficiente. Disponible: ${prod?.stock}`); return; }
    const existente = carrito.find(item => item.id == productoId);
    if (existente) {
      if (existente.cantidad + cantidad > prod.stock) { toast.error(`Stock insuficiente. Disponible: ${prod.stock - existente.cantidad}`); return; }
    }
    agregar(prod, cantidad);
    setCantidad(1);
    toast.success(`${prod.nombre} agregado al carrito`);
  };

  const subtotal = carrito.reduce((s, item) => s + item.precio * item.cantidad, 0);
  const descuentoMonto = subtotal * (descuentoCliente / 100);
  const total = subtotal - descuentoMonto;

  const finalizarVenta = async () => {
    if (carrito.length === 0) { toast.warning('Carrito vacío'); return; }
    setSaving(true);
    let nitCliente = null;
    if (total >= 1000) {
      nitCliente = prompt('⚠️ El monto supera Bs. 1,000.\nIngrese el NIT/C.I. del comprador:');
      if (!nitCliente) { toast.error('NIT requerido para montos > Bs. 1,000'); setSaving(false); return; }
    }
    const cliente = clientes.find(c => c.id == clienteId);
    try {
      const res = await api.post('/ventas', {
        productos_carrito: carrito, cliente_id: clienteId || null,
        cliente_nombre: cliente?.nombre || 'Cliente sin registrar',
        cliente_nit: nitCliente || cliente?.nit || 'No registrado',
        descuento_porcentaje: descuentoCliente, vendedor_nombre: user.nombre
      });
      localStorage.setItem('venta_actual_factura', JSON.stringify({
        productos: carrito.map(item => ({ nombre: item.nombre, cantidad: item.cantidad, precio: item.precio })),
        cliente_nombre: cliente?.nombre || 'Cliente sin registrar',
        cliente_nit: nitCliente || 'No registrado', total, email_cliente: cliente?.email || '',
        fecha: new Date().toISOString().split('T')[0], hora: new Date().toLocaleTimeString()
      }));
      limpiar();
      toast.success('Venta registrada exitosamente');
      window.open('/factura', '_blank', 'width=800,height=900');
      cargarDatos();
    } catch (err) { toast.error(err.response?.data?.error || 'Error al registrar venta'); }
    setSaving(false);
  };

  if (loading) return <LoadingSpinner text="Cargando panel de ventas..." />;

  const navItems = [
    { key: 'ventas', icon: 'fa-shopping-cart', label: 'Registrar Venta' },
    { key: 'productos', icon: 'fa-boxes', label: 'Consultar Productos' },
    { key: 'historial', icon: 'fa-history', label: 'Mi Historial' },
    { key: 'pedidos-link', icon: 'fa-clipboard-list', label: 'Pedidos' },
  ];

  const handleNavClick = (key) => {
    if (key === 'pedidos-link') { window.location.href = '/pedidos'; return; }
    setSection(key);
  };

  return (
    <div className="flex h-screen bg-[#020617] text-white overflow-hidden">
      <Sidebar title="Vendedor" icon="fa-store" items={navItems} user={user} onLogout={handleLogout} activeSection={section} onSectionChange={handleNavClick} collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(c => !c)} />
      <div className="flex-1 overflow-y-auto">
        <div className="sticky top-0 z-10 bg-slate-950/60 backdrop-blur-xl border-b border-white/10 p-4 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <button onClick={() => setSidebarCollapsed(c => !c)} className="text-slate-400 hover:text-white md:hidden p-1"><i className="fas fa-bars text-xl"></i></button>
            <h1 className="text-xl font-display font-bold text-white">
              {section === 'ventas' ? 'Registrar Venta' : section === 'productos' ? 'Consultar Productos' : 'Mi Historial'}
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
          {productos.filter(p => p.stock === 0).length > 0 && (
            <div className="bg-rose-500/5 border border-rose-500/10 rounded-xl p-4 mb-6">
              <h4 className="font-bold text-rose-400 mb-2"><i className="fas fa-exclamation-triangle mr-2"></i>Productos Agotados ({productos.filter(p => p.stock === 0).length})</h4>
              <div className="flex flex-wrap gap-2">
                {productos.filter(p => p.stock === 0).map(p => (
                  <span key={p.id} className="bg-slate-950/80 px-3 py-1 rounded-xl text-sm text-rose-400 font-medium">{p.nombre}</span>
                ))}
              </div>
            </div>
          )}
          {section === 'ventas' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="glass-panel rounded-xl p-6">
                <h3 className="text-xl font-bold mb-4 text-white">Agregar Productos</h3>
                <div className="bg-amber-500/5 border border-amber-500/10 rounded-xl p-3 mb-4 text-xs text-amber-400">
                  {promociones.length > 0 ? promociones.map(p => `🎉 ${p.titulo}: ${p.descripcion}`).join('\n') : 'No hay promociones activas'}
                </div>
                <select value={productoId} onChange={e => setProductoId(e.target.value)} className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 mb-4 text-sm text-white focus:outline-none">
                  <option value="">Seleccione un producto</option>
                  {productos.map(p => <option key={p.id} value={p.id}>{p.nombre} - Bs. {p.precio} (Stock: {p.stock})</option>)}
                </select>
                {selectProducto && (
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div><label className="block text-xs font-mono text-slate-400 uppercase mb-2">Precio</label><input value={`Bs. ${selectProducto.precio}`} readOnly className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white" /></div>
                    <div><label className="block text-xs font-mono text-slate-400 uppercase mb-2">Stock</label><input value={selectProducto.stock} readOnly className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white" /></div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div><label className="block text-xs font-mono text-slate-400 uppercase mb-2">Cantidad</label><input type="number" value={cantidad} onChange={e => setCantidad(parseInt(e.target.value) || 0)} min="1" max={selectProducto?.stock || 1} className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none" /></div>
                  <div><label className="block text-xs font-mono text-slate-400 uppercase mb-2">Subtotal</label><input value={selectProducto ? `Bs. ${(selectProducto.precio * cantidad).toFixed(2)}` : ''} readOnly className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white" /></div>
                </div>
                <button onClick={agregarAlCarrito} className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 text-white py-2 rounded-xl hover:shadow-lg hover:shadow-blue-500/25 text-sm font-medium cursor-pointer no-light-override">
                  <i className="fas fa-cart-plus mr-2"></i>Agregar al Carrito
                </button>
              </div>
              <div className="glass-panel rounded-xl p-6">
                <h3 className="text-xl font-bold mb-4 text-white">Carrito de Compras</h3>
                <div className="max-h-96 overflow-y-auto mb-4 space-y-2">
                  {carrito.length === 0 ? <p className="text-slate-500 text-center py-4 text-sm">Carrito vacío</p> :
                    carrito.map(item => (
                      <div key={item.id} className="flex justify-between items-center border-b border-white/5 pb-2">
                        <div><span className="font-semibold text-slate-200 text-sm">{item.nombre}</span><br /><span className="text-xs text-slate-400">{item.cantidad} x Bs. {item.precio}</span></div>
                        <div className="flex items-center">
                          <span className="font-bold text-white text-sm">Bs. {(item.precio * item.cantidad).toFixed(2)}</span>
                          <button onClick={() => eliminar(item.id)} className="ml-3 text-rose-400 hover:text-rose-300"><i className="fas fa-trash"></i></button>
                        </div>
                      </div>
                    ))
                  }
                </div>
                <div className="border-t border-white/10 pt-4 space-y-2 text-sm">
                  <div className="flex justify-between text-slate-400"><span>Subtotal:</span><span className="text-slate-200">Bs. {subtotal.toFixed(2)}</span></div>
                  <div className="flex justify-between text-slate-400"><span>Descuento:</span><span className="text-emerald-400">Bs. {descuentoMonto.toFixed(2)} ({descuentoCliente}%)</span></div>
                  <div className="flex justify-between font-bold text-base text-white"><span>Total:</span><span>Bs. {total.toFixed(2)}</span></div>
                </div>
                <select value={clienteId} onChange={e => setClienteId(e.target.value)} className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 mb-4 mt-4 text-sm text-white focus:outline-none">
                  <option value="">Cliente sin registrar</option>
                  {clientes.map(c => {
                    const años = Math.floor((Date.now() - new Date(c.fecha_registro).getTime()) / (1000 * 60 * 60 * 24 * 365));
                    let desc = 0; if (años >= 5) desc = 20; else if (años >= 3) desc = 15; else if (años >= 1) desc = 10;
                    return <option key={c.id} value={c.id}>{c.nombre} - {desc}% descuento</option>;
                  })}
                </select>
                <div className="flex space-x-2">
                  <button onClick={finalizarVenta} disabled={saving} className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 text-white py-3 rounded-xl hover:shadow-lg hover:shadow-emerald-500/25 disabled:opacity-50 text-sm font-medium cursor-pointer no-light-override">
                    {saving ? <><i className="fas fa-spinner fa-spin mr-2"></i>Procesando...</> : <><i className="fas fa-file-invoice mr-2"></i>Finalizar Venta</>}
                  </button>
                  {carrito.length > 0 && (
                    <button onClick={limpiar} className="px-4 py-3 border border-white/10 rounded-xl text-sm text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer">
                      <i className="fas fa-trash"></i>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
          {section === 'productos' && (
            <div className="glass-panel rounded-xl p-6">
              <h3 className="text-xl font-bold mb-6 text-white">Catálogo de Productos</h3>
              <DataTable
                columns={[
                  { header: 'Imagen', key: 'imagen', sortable: false, render: (p) => <img src={p.imagen || 'https://via.placeholder.com/50'} className="product-image" /> },
                  { header: 'Producto', accessor: 'nombre' },
                  { header: 'Categoría', accessor: 'categoria' },
                  { header: 'Precio', accessor: 'precio', render: (p) => `Bs. ${p.precio}` },
                  { header: 'Stock', accessor: 'stock', render: (p) => <span className={p.stock < 10 ? 'text-rose-400 font-bold' : 'text-emerald-400'}>{p.stock}</span> },
                ]}
                data={productos}
                searchPlaceholder="Buscar productos..."
                emptyMessage="No hay productos disponibles"
              />
            </div>
          )}
          {section === 'historial' && (
            <div className="glass-panel rounded-xl p-6">
              <h3 className="text-xl font-bold mb-6 text-white">Mi Historial de Ventas</h3>
              <DataTable
                columns={[
                  { header: 'ID', accessor: 'id' },
                  { header: 'Producto', accessor: 'producto_nombre' },
                  { header: 'Cantidad', accessor: 'cantidad' },
                  { header: 'Total', accessor: 'total', render: (v) => `Bs. ${v.total}` },
                  { header: 'Cliente', accessor: 'cliente', render: (v) => v.cliente || 'Sin registrar' },
                  { header: 'Fecha', accessor: 'fecha' },
                ]}
                data={ventasList}
                pageSize={15}
                searchPlaceholder="Buscar en historial..."
                emptyMessage="No hay ventas registradas"
              />
            </div>
          )}
        </div>
      </div>
      {showTour && <TourGuide rol="vendedor" onComplete={() => setShowTour(false)} />}
    </div>
  );
}

export default VendedorDashboard;
