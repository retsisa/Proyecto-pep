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

function AlmacenDashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));
  const toast = useToast();
  const { dark, toggle: toggleDark } = useTheme();
  const [section, setSection] = useState('dashboard');
  const [productos, setProductos] = useState([]);
  const [movimientos, setMovimientos] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [solicitudes, setSolicitudes] = useState([]);
  const [comprasPendientes, setComprasPendientes] = useState([]);
  const [kardex, setKardex] = useState([]);
  const [kardexProducto, setKardexProducto] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem('sidebar_collapsed') === 'true');
  const [notifCount, setNotifCount] = useState(0);
  const [showNotifs, setShowNotifs] = useState(false);

  useEffect(() => {
    if (!user || user.rol !== 'almacen') { navigate('/login'); return; }
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [pRes, mRes, provRes, sRes, cpRes] = await Promise.all([
        api.get('/productos'), api.get('/inventario/movimientos'),
        api.get('/proveedores'), api.get('/solicitudes/mias'),
        api.get('/inventario/compras-pagadas-pendientes')
      ]);
      setProductos(pRes.data); setMovimientos(mRes.data);
      setProveedores(provRes.data); setSolicitudes(sRes.data);
      setComprasPendientes(cpRes.data);
    } catch (e) { toast.error('Error al cargar datos'); }
    setLoading(false);
  };

  const cargarDatosLigero = useCallback(async () => {
    try {
      const [pRes, cpRes] = await Promise.all([
        api.get('/productos'), api.get('/inventario/compras-pagadas-pendientes')
      ]);
      setProductos(pRes.data); setComprasPendientes(cpRes.data);
    } catch {}
  }, []);

  useNotifications(useCallback((data) => {
    const total = (data.solicitudes_pendientes || 0) + (data.stock_bajo || 0) + (data.pedidos_pendientes || 0);
    setNotifCount(total);
    cargarDatosLigero();
    if (data.producto && data.factura && (data.tipo === 'compra_pagada' || data.compra_pagada)) {
      toast.info(`💰 Nueva compra pagada pendiente de recepción: ${data.producto} x${data.cantidad || '?'}`, 6000);
    }
  }, [cargarDatosLigero]));

  const handleLogout = () => { localStorage.clear(); navigate('/'); };

  const recibirMercaderia = async (compraId) => {
    if (!window.confirm('¿Confirmar recepción física de la mercadería?\n\nEsto actualizará el stock del producto.')) return;
    setSaving(true);
    try {
      const res = await api.put(`/inventario/compras/${compraId}/recibir`, {});
      toast.success(`Mercadería recibida — Stock: ${res.data.stock_nuevo} | Costo prom: Bs. ${Number(res.data.costo_promedio).toFixed(2)}`);
      cargarDatos();
    } catch (err) { toast.error(err.response?.data?.error || 'Error al recibir'); }
    setSaving(false);
  };

  const crearSolicitud = async (e) => {
    e.preventDefault();
    setSaving(true);
    const data = Object.fromEntries(new FormData(e.target));
    data.cantidad = parseInt(data.cantidad);
    data.producto_id = parseInt(data.producto_id);
    if (!data.producto_id || isNaN(data.cantidad) || data.cantidad <= 0) { toast.error('Datos inválidos'); setSaving(false); return; }
    const prod = productos.find(p => p.id === data.producto_id);
    data.producto_nombre = prod?.nombre;
    data.stock_actual = prod?.stock || 0;
    data.stock_minimo = prod?.stock_minimo || 0;
    try {
      await api.post('/solicitudes', data);
      toast.success('Solicitud creada');
      cargarDatos();
      e.target.reset();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    setSaving(false);
  };

  const cargarKardex = async (productoId) => {
    if (!productoId) return;
    try {
      const res = await api.get(`/inventario/kardex/${productoId}`);
      setKardex(res.data);
    } catch (e) { toast.error('Error al cargar kardex'); }
  };

  const bajos = productos.filter(p => p.stock <= p.stock_minimo);
  const altos = productos.filter(p => p.stock >= p.stock_maximo);
  const criticos = productos.filter(p => p.stock <= p.stock_minimo);

  const estadoColor = { pendiente: 'bg-amber-100 text-amber-700', aprobada: 'bg-emerald-100 text-emerald-700', rechazada: 'bg-rose-100 text-rose-700', en_compra: 'bg-blue-100 text-blue-700', recibida: 'bg-purple-100 text-purple-700' };
  const urgenciaIcono = { baja: '🟢', media: '🟡', alta: '🔴', critica: '⚫' };

  if (loading) return <LoadingSpinner text="Cargando panel de almacén..." />;

  const sections = {
    dashboard: (
      <div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="glass-panel-glow rounded-xl p-6 stat-card"><div><p className="text-slate-400 text-xs font-mono uppercase">Total Productos</p><p className="text-2xl font-display font-bold text-white">{productos.length}</p></div></div>
          <div className="glass-panel-glow rounded-xl p-6 stat-card"><div><p className="text-slate-400 text-xs font-mono uppercase">Stock Bajo</p><p className="text-2xl font-display font-bold text-rose-400">{bajos.length}</p></div></div>
          <div className="glass-panel-glow rounded-xl p-6 stat-card"><div><p className="text-slate-400 text-xs font-mono uppercase">Stock Alto</p><p className="text-2xl font-display font-bold text-amber-400">{altos.length}</p></div></div>
          <div className="glass-panel-glow rounded-xl p-6 stat-card"><div><p className="text-slate-400 text-xs font-mono uppercase">Movimientos Hoy</p><p className="text-2xl font-display font-bold text-white">{movimientos.filter(m => m.fecha === new Date().toISOString().split('T')[0]).length}</p></div></div>
        </div>
        <div className="glass-panel rounded-xl p-6">
          <h3 className="text-lg font-bold mb-4 text-white">Últimos Movimientos</h3>
          <DataTable
            columns={[
              { header: 'Fecha', accessor: 'fecha' },
              { header: 'Producto', accessor: 'producto_nombre' },
              { header: 'Tipo', accessor: 'tipo', render: (m) => <span className={`px-2 py-1 rounded text-xs font-medium ${m.tipo === 'entrada' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>{m.tipo}</span> },
              { header: 'Cantidad', accessor: 'cantidad' },
              { header: 'Usuario', accessor: 'usuario' },
            ]}
            data={movimientos.slice(-20).reverse()}
            pageSize={10}
            emptyMessage="No hay movimientos registrados"
          />
        </div>
      </div>
    ),
    inventario: (
      <div className="glass-panel rounded-xl p-6">
        <h3 className="text-xl font-bold mb-6 text-white">Gestión de Inventario</h3>
        <DataTable
          columns={[
            { header: 'Imagen', key: 'imagen', sortable: false, render: (p) => <img src={p.imagen || 'https://via.placeholder.com/50'} className="product-image" /> },
            { header: 'Código', accessor: 'codigo', render: (p) => p.codigo || 'N/A' },
            { header: 'Producto', accessor: 'nombre' },
            { header: 'Categoría', accessor: 'categoria' },
            { header: 'Stock', accessor: 'stock', render: (p) => <span className={`font-bold ${p.stock <= p.stock_minimo ? 'text-rose-400' : p.stock >= p.stock_maximo ? 'text-amber-400' : 'text-slate-300'}`}>{p.stock}</span> },
            { header: 'Min', accessor: 'stock_minimo' },
            { header: 'Max', accessor: 'stock_maximo' },
          ]}
          data={productos}
          searchPlaceholder="Buscar productos..."
          emptyMessage="No hay productos en el inventario"
        />
      </div>
    ),
    movimientos: (
      <div className="glass-panel rounded-xl p-6">
        <h3 className="text-xl font-bold mb-6 text-white">
          <i className="fas fa-box-open mr-2 text-emerald-400"></i>Recepción de Mercadería Pendiente
        </h3>
        <p className="text-xs text-slate-400 mb-4"><i className="fas fa-info-circle mr-1"></i>Estas órdenes ya fueron pagadas por Admin. Confirme la recepción física para actualizar el stock.</p>
        {comprasPendientes.length === 0 ? (
          <div className="text-center py-12">
            <i className="fas fa-check-circle text-5xl text-emerald-400 mb-4"></i>
            <p className="text-slate-400">No hay mercadería pendiente de recepción</p>
          </div>
        ) : (
          <DataTable
            columns={[
              { header: 'ID', accessor: 'id' },
              { header: 'Producto', accessor: 'producto_nombre' },
              { header: 'Cantidad', accessor: 'cantidad' },
              { header: 'Proveedor', accessor: 'proveedor_nombre', render: (c) => c.proveedor_nombre || 'Sin asignar' },
              { header: 'Factura', accessor: 'factura_numero', render: (c) => <span className="font-mono text-xs">{c.factura_numero || '—'}</span> },
              { header: 'Origen', key: 'origen', sortable: false, render: (c) => (
                <span className={`px-2 py-1 rounded text-xs font-medium ${c.solicitud_id ? 'bg-blue-500/10 text-blue-400' : 'bg-purple-500/10 text-purple-400'}`}>
                  {c.solicitud_id ? 'Solicitud' : 'Directa'}
                </span>
              )},
              { header: 'Fecha Pago', accessor: 'fecha_pago', render: (c) => c.fecha_pago ? new Date(c.fecha_pago).toLocaleDateString() : '' },
              { header: 'Acción', key: 'accion', sortable: false, render: (c) => (
                <button onClick={() => recibirMercaderia(c.id)} disabled={saving} className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs hover:bg-emerald-700 disabled:opacity-50 cursor-pointer no-light-override">
                  <i className="fas fa-box-open mr-2"></i>Recibir Mercadería
                </button>
              )},
            ]}
            data={comprasPendientes}
            searchPlaceholder="Buscar órdenes..."
            emptyMessage="No hay órdenes pendientes de recepción"
          />
        )}
      </div>
    ),
    kardex: (
      <div className="glass-panel rounded-xl p-6">
        <h3 className="text-xl font-bold mb-6 text-white">Kardex de Productos</h3>
        <div className="mb-4">
          <select value={kardexProducto} onChange={e => { setKardexProducto(e.target.value); cargarKardex(e.target.value); }} className="w-full md:w-1/2 bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none">
            <option value="">Seleccione un producto</option>
            {productos.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </div>
        {kardexProducto && (
          <>
            {(() => { const prod = productos.find(p => p.id == kardexProducto); return prod ? (
              <div className="mb-4 p-4 bg-slate-950/50 border border-white/5 rounded-xl grid grid-cols-2 md:grid-cols-4 gap-4">
                <div><p className="text-slate-400 text-xs">Stock Actual</p><p className="font-bold text-xl text-white">{prod.stock}</p></div>
                <div><p className="text-slate-400 text-xs">Stock Mínimo</p><p className="font-bold text-white">{prod.stock_minimo}</p></div>
                <div><p className="text-slate-400 text-xs">Stock Máximo</p><p className="font-bold text-white">{prod.stock_maximo}</p></div>
                <div><p className="text-slate-400 text-xs">Valor Inventario</p><p className="font-bold text-emerald-400">Bs. {(prod.stock * prod.costo).toFixed(2)}</p></div>
              </div>
            ) : null})()}
            <DataTable
              columns={[
                { header: 'Fecha', accessor: 'fecha' },
                { header: 'Tipo', accessor: 'tipo' },
                { header: 'Entrada', accessor: 'entrada', render: (k) => <span className="text-emerald-400">{k.entrada || 0}</span> },
                { header: 'Salida', accessor: 'salida', render: (k) => <span className="text-rose-400">{k.salida || 0}</span> },
                { header: 'Saldo', accessor: 'saldo', render: (k) => <span className="font-bold text-slate-200">{k.saldo}</span> },
                { header: 'Motivo', accessor: 'motivo' },
                { header: 'Usuario', accessor: 'usuario' },
              ]}
              data={kardex}
              searchable={false}
              emptyMessage="Seleccione un producto para ver su kardex"
            />
          </>
        )}
      </div>
    ),
    alertas: (
      <div className="glass-panel rounded-xl p-6">
        <h3 className="text-xl font-bold mb-6 text-white">Alertas de Inventario</h3>
        <div className="mb-8">
          <h4 className="font-bold text-rose-400 mb-3"><i className="fas fa-exclamation-circle mr-2"></i>Stock Bajo ({bajos.length})</h4>
          {bajos.length === 0 ? <p className="text-emerald-400 text-sm">✓ No hay productos con stock bajo</p> :
            bajos.map(p => <div key={p.id} className="flex items-center justify-between bg-rose-500/5 border border-rose-500/10 p-3 rounded-xl mb-2"><div><p className="font-semibold text-slate-200">{p.nombre}</p><p className="text-xs text-slate-400">Stock: {p.stock} / Mínimo: {p.stock_minimo}</p></div></div>)
          }
        </div>
        <div>
          <h4 className="font-bold text-amber-400 mb-3"><i className="fas fa-arrow-up mr-2"></i>Stock Alto ({altos.length})</h4>
          {altos.length === 0 ? <p className="text-emerald-400 text-sm">✓ No hay productos con stock excedido</p> :
            altos.map(p => <div key={p.id} className="flex items-center justify-between bg-amber-500/5 border border-amber-500/10 p-3 rounded-xl mb-2"><div><p className="font-semibold text-slate-200">{p.nombre}</p><p className="text-xs text-slate-400">Stock: {p.stock} / Máximo: {p.stock_maximo}</p></div></div>)
          }
        </div>
      </div>
    ),
    proveedores: (
      <div className="glass-panel rounded-xl p-6">
        <h3 className="text-xl font-bold mb-6 text-white">Proveedores Registrados</h3>
        <DataTable
          columns={[
            { header: 'ID', accessor: 'id' }, { header: 'Nombre', accessor: 'nombre' },
            { header: 'Contacto', accessor: 'contacto' }, { header: 'Teléfono', accessor: 'telefono' },
            { header: 'Email', accessor: 'email' }, { header: 'Dirección', accessor: 'direccion', render: (p) => p.direccion || '-' },
          ]}
          data={proveedores}
          searchPlaceholder="Buscar proveedores..."
          emptyMessage="No hay proveedores registrados"
        />
      </div>
    ),
    solicitudes: (
      <div className="glass-panel rounded-xl p-6">
        <h3 className="text-xl font-bold mb-6 text-white">Solicitar Reposición de Productos</h3>
        <form onSubmit={crearSolicitud} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="bg-slate-950/50 border border-white/5 rounded-xl p-4">
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <select name="producto_id" required className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none" onChange={e => {
                    const prod = productos.find(p => p.id == e.target.value);
                    if (prod) { const cant = (prod.stock_minimo * 2) - prod.stock; if (cant > 0) document.getElementById('solicitud-cantidad').value = cant; }
                  }}>
                    <option value="">Seleccione producto</option>
                    {productos.map(p => <option key={p.id} value={p.id}>{p.nombre} (Stock: {p.stock})</option>)}
                  </select>
                </div>
                <div><input id="solicitud-cantidad" name="cantidad" type="number" min="1" placeholder="Cantidad" required className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" /></div>
              </div>
              <select name="motivo" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 mb-2 text-sm text-white focus:outline-none">
                <option value="stock_bajo">Stock por debajo del mínimo</option><option value="alta_demanda">Alta demanda</option>
                <option value="preventivo">Reposición preventiva</option><option value="temporada">Temporada alta</option><option value="otro">Otro</option>
              </select>
              <div className="mb-2">
                <select name="proveedor_id" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none">
                  <option value="">Seleccione proveedor</option>
                  {proveedores.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                </select>
              </div>
              <textarea name="observaciones" rows="2" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" placeholder="Observaciones..."></textarea>
              <select name="urgencia" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 mt-2 text-sm text-white focus:outline-none">
                <option value="baja">🟢 Baja</option><option value="media">🟡 Media</option><option value="alta">🔴 Alta</option><option value="critica">⚫ Crítica</option>
              </select>
              <button type="submit" disabled={saving} className="w-full bg-gradient-to-r from-amber-600 to-orange-600 text-white py-2 rounded-xl mt-4 hover:shadow-lg hover:shadow-amber-500/25 text-sm font-medium disabled:opacity-50 cursor-pointer no-light-override">
                {saving ? <><i className="fas fa-spinner fa-spin mr-2"></i>Enviando...</> : <><i className="fas fa-paper-plane mr-2"></i>Enviar Solicitud</>}
              </button>
            </div>
          </div>
          <div className="bg-rose-500/5 border border-rose-500/10 rounded-xl p-4">
            <h4 className="font-bold text-rose-400 mb-3"><i className="fas fa-exclamation-triangle mr-2"></i>Stock Crítico</h4>
            {criticos.length === 0 ? <p className="text-emerald-400 text-sm">✓ Sin productos críticos</p> :
              criticos.map(p => <div key={p.id} className="bg-slate-950/80 rounded-xl p-2 mb-2 flex justify-between items-center"><div><span className="font-semibold text-slate-200 text-sm">{p.nombre}</span><br /><span className="text-xs text-slate-400">Stock: {p.stock}</span></div></div>)
            }
          </div>
        </form>
      </div>
    ),
    ['mis-solicitudes']: (
      <div className="glass-panel rounded-xl p-6">
        <h3 className="text-xl font-bold mb-6 text-white">Mis Solicitudes</h3>
        <DataTable
          columns={[
            { header: 'ID', accessor: 'id' }, { header: 'Producto', accessor: 'producto_nombre' },
            { header: 'Cantidad', accessor: 'cantidad' },
            { header: 'Urgencia', accessor: 'urgencia', render: (s) => `${urgenciaIcono[s.urgencia] || ''} ${s.urgencia}` },
            { header: 'Estado', accessor: 'estado', render: (s) => <span className={`px-2 py-1 rounded text-xs font-medium ${estadoColor[s.estado] || ''}`}>{s.estado}</span> },
            { header: 'Fecha', accessor: 'fecha_solicitud', render: (s) => new Date(s.fecha_solicitud).toLocaleDateString() },
          ]}
          data={solicitudes}
          searchPlaceholder="Buscar solicitudes..."
          emptyMessage="No has creado solicitudes"
        />
      </div>
    )
  };

  const navItems = [
    { key: 'dashboard', icon: 'fa-tachometer-alt', label: 'Dashboard' },
    { key: 'inventario', icon: 'fa-boxes', label: 'Inventario' },
    { key: 'movimientos', icon: 'fa-exchange-alt', label: 'Movimientos' },
    { key: 'kardex', icon: 'fa-history', label: 'Kardex' },
    { key: 'alertas', icon: 'fa-bell', label: 'Alertas' },
    { key: 'proveedores', icon: 'fa-truck', label: 'Proveedores' },
    { key: 'solicitudes', icon: 'fa-clipboard-list', label: 'Solicitar Productos' },
    { key: 'mis-solicitudes', icon: 'fa-history', label: 'Mis Solicitudes' }
  ];

  return (
    <div className="flex h-screen bg-[#020617] text-white overflow-hidden">
      <Sidebar
        title="Almacén"
        icon="fa-warehouse"
        items={navItems}
        user={user}
        onLogout={handleLogout}
        activeSection={section}
        onSectionChange={setSection}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(c => !c)}
      />
      <div className="flex-1 overflow-y-auto">
        <div className="sticky top-0 z-10 bg-slate-950/60 backdrop-blur-xl border-b border-white/10 p-4 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <button onClick={() => setSidebarCollapsed(c => !c)} className="text-slate-400 hover:text-white md:hidden p-1"><i className="fas fa-bars text-xl"></i></button>
            <h1 className="text-xl font-display font-bold text-white">{section.charAt(0).toUpperCase() + section.slice(1)}</h1>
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
        <div className="p-6">{sections[section]}</div>
      </div>
    </div>
  );
}

export default AlmacenDashboard;
