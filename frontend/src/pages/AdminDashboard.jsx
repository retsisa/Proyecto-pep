import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../components/Toast';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import DataTable from '../components/DataTable';
import ConfirmDialog from '../components/ConfirmDialog';
import GlobalSearch from '../components/GlobalSearch';
import NotificationPanel from '../components/NotificationPanel';
import Sidebar from '../components/Sidebar';
import TourGuide from '../components/TourGuide';
import CajaPanel from '../components/CajaPanel';
import { useNotifications } from '../components/SocketProvider';
import { useTheme } from '../components/ThemeProvider';
import useKeyboardShortcuts from '../hooks/useKeyboardShortcuts';

function AdminDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem('user'));
  const toast = useToast();
  const [section, setSection] = useState(() => localStorage.getItem('admin_section') || 'dashboard');
  const [productos, setProductos] = useState([]);
  const [ventas, setVentas] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [promociones, setPromociones] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [logs, setLogs] = useState([]);
  const [kpis, setKpis] = useState({});
  const [modal, setModal] = useState(null);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [notifCount, setNotifCount] = useState(0);
  const [ordenesPagarCount, setOrdenesPagarCount] = useState(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem('sidebar_collapsed') === 'true');
  const [showTour, setShowTour] = useState(false);
  const [historialPrecios, setHistorialPrecios] = useState([]);
  const [showHistorialPrecios, setShowHistorialPrecios] = useState(null);
  const { dark, toggle: toggleDark } = useTheme();

  useNotifications(useCallback((data) => {
    setNotifCount(data.total);
    if (data.solicitudes_pendientes > 0 || data.stock_bajo > 0) {
      const msg = [];
      if (data.solicitudes_pendientes > 0) msg.push(`${data.solicitudes_pendientes} solicitud(es)`);
      if (data.stock_bajo > 0) msg.push(`${data.stock_bajo} producto(s) con stock bajo`);
      toast.info(`🔔 ${msg.join(' — ')}`, 6000);
    }
    if (data.tipo === 'nueva_solicitud') {
      toast.info(`📦 Nueva solicitud de reposición: ${data.producto}`, 6000);
    }
    if (data.tipo === 'orden_pendiente_pago' || data.orden_pendiente_pago) {
      setOrdenesPagarCount(prev => prev + 1);
    }
    if (data.mercaderia_recibida) {
      toast.success(`✅ Mercadería recibida: ${data.producto} — Stock actualizado`, 5000);
    }
    if (data.compra_pagada_admin) {
      setOrdenesPagarCount(prev => Math.max(0, prev - 1));
    }
  }, []));

  useKeyboardShortcuts([
    { key: 'n', action: () => { setEditId(null); setModal('producto'); }, shift: true },
    { key: 'e', action: () => { handleNavClick('reportes'); }, shift: true },
    { key: 'k', action: () => setShowSearch(s => !s) },
  ]);

  const handleNavClick = (key) => {
    if (key === 'solicitudes-link') { window.location.href = '/dashboard-solicitudes-admin'; return; }
    if (key === 'compras-link') { window.location.href = '/compras-proveedores'; return; }
    setSection(key);
    localStorage.setItem('admin_section', key);
  };

  useEffect(() => {
    const s = localStorage.getItem('admin_section');
    if (s) setSection(s);
  }, []);

  useEffect(() => {
    localStorage.setItem('sidebar_collapsed', sidebarCollapsed);
  }, [sidebarCollapsed]);

  const colores = { purple: 'from-purple-600 to-indigo-600', pink: 'from-pink-500 to-rose-500', blue: 'from-blue-600 to-cyan-500', green: 'from-emerald-600 to-teal-500', orange: 'from-orange-500 to-red-500', red: 'from-rose-600 to-red-700' };

  useEffect(() => {
    if (!user || user.rol !== 'admin') { navigate('/login'); return; }
    cargarDatos();
    const timer = setTimeout(() => setShowTour(true), 2000);
    const handler = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); setShowSearch(s => !s); } };
    window.addEventListener('keydown', handler);
    api.get('/notificaciones').then(r => setNotifCount(r.data.total)).catch(() => {});
    return () => { window.removeEventListener('keydown', handler); clearTimeout(timer); };
  }, []);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [pRes, vRes, provRes, promRes, uRes, lRes, kRes] = await Promise.all([
        api.get('/productos'), api.get('/ventas'), api.get('/proveedores'),
        api.get('/promociones'), api.get('/usuarios'), api.get('/bitacora'), api.get('/reportes/kpis')
      ]);
      setProductos(pRes.data); setVentas(vRes.data); setProveedores(provRes.data);
      setPromociones(promRes.data); setUsuarios(uRes.data); setLogs(lRes.data);
      setKpis(kRes.data);
    } catch (e) { toast.error('Error al cargar datos'); }
    setLoading(false);
  };

  const handleLogout = () => { localStorage.clear(); navigate('/'); };

  const guardarProducto = async (e) => {
    e.preventDefault();
    setSaving(true);
    const form = e.target;
    const formData = new FormData(form);
    const imagenFile = formData.get('imagen_file');
    const imagenUrl = formData.get('imagen');
    const nombre = formData.get('nombre')?.trim();
    const precio = parseFloat(formData.get('precio'));
    let categoria = formData.get('categoria');
    const categoriaOtro = formData.get('categoria_otro')?.trim();

    if (!nombre) { toast.error('El nombre es obligatorio'); setSaving(false); return; }
    if (isNaN(precio) || precio <= 0) { toast.error('El precio debe ser mayor a 0'); setSaving(false); return; }
    if (categoria === 'Otro...' && categoriaOtro) categoria = categoriaOtro;

    try {
      let imagenFinal = imagenUrl || 'https://via.placeholder.com/100';
      if (imagenFile && imagenFile.size > 0) {
        const uploadData = new FormData();
        uploadData.append('imagen', imagenFile);
        const uploadRes = await api.post('/upload', uploadData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        imagenFinal = uploadRes.data.ruta;
      }

      if (editId) {
        const data = { codigo: formData.get('codigo'), nombre, categoria, precio, imagen: imagenFinal };
        const stock = parseInt(formData.get('stock'));
        const costo = parseFloat(formData.get('costo') || 0);
        const stock_minimo = parseInt(formData.get('stock_minimo') || 10);
        const stock_maximo = parseInt(formData.get('stock_maximo') || 100);
        if (!isNaN(stock) && stock >= 0) data.stock = stock;
        if (!isNaN(costo)) data.costo = costo;
        if (!isNaN(stock_minimo)) data.stock_minimo = stock_minimo;
        if (!isNaN(stock_maximo)) data.stock_maximo = stock_maximo;
        await api.put(`/productos/${editId}`, data);
        toast.success('Producto actualizado');
      } else {
        const data = {
          codigo: formData.get('codigo'), nombre, categoria, precio,
          stock_minimo: parseInt(formData.get('stock_minimo') || 10),
          stock_maximo: parseInt(formData.get('stock_maximo') || 100),
          imagen: imagenFinal
        };
        await api.post('/productos', data);
        toast.success('Producto creado (costo=0, stock=0 — se actualizarán al recibir mercadería)');
      }
      setModal(null); setEditId(null); cargarDatos();
    } catch (err) { toast.error(err.response?.data?.error || 'Error al guardar'); }
    setSaving(false);
  };

  const eliminarProducto = async (id) => {
    try {
      await api.delete(`/productos/${id}`);
      toast.success('Producto eliminado');
      cargarDatos();
    } catch (err) { toast.error(err.response?.data?.error || 'Error al eliminar'); }
    setConfirmDelete(null);
  };

  const guardarProveedor = async (e) => {
    e.preventDefault();
    setSaving(true);
    const data = Object.fromEntries(new FormData(e.target));
    if (!data.nombre?.trim()) { toast.error('El nombre es obligatorio'); setSaving(false); return; }
    try {
      if (editId) { await api.put(`/proveedores/${editId}`, data); toast.success('Proveedor actualizado'); }
      else { await api.post('/proveedores', data); toast.success('Proveedor creado'); }
      setModal(null); setEditId(null); cargarDatos();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    setSaving(false);
  };

  const guardarPromocion = async (e) => {
    e.preventDefault();
    setSaving(true);
    const form = new FormData(e.target);
    const data = Object.fromEntries(form);
    data.productos_aplicables = form.getAll('productos_aplicables').map(Number);
    data.todos_productos = form.get('todos_productos') === 'on';
    data.activa = form.get('activa') === 'on';
    data.stock_limitado = form.get('stock_limitado') === 'on';
    data.valor = parseFloat(data.valor);
    data.compra_minima = parseFloat(data.compra_minima || 0);
    data.cantidad_minima = parseInt(data.cantidad_minima || 1);
    if (!data.titulo?.trim()) { toast.error('El título es obligatorio'); setSaving(false); return; }
    if (isNaN(data.valor) || data.valor < 0) { toast.error('El valor debe ser positivo'); setSaving(false); return; }
    try {
      if (editId) { await api.put(`/promociones/${editId}`, data); toast.success('Promoción actualizada'); }
      else { await api.post('/promociones', data); toast.success('Promoción creada'); }
      setModal(null); setEditId(null); cargarDatos();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    setSaving(false);
  };

  const togglePromocion = async (id) => {
    await api.put(`/promociones/${id}/toggle`);
    toast.success('Estado de promoción cambiado');
    cargarDatos();
  };
  const eliminarPromocion = async (id) => {
    if (!confirm('¿Eliminar promoción?')) return;
    await api.delete(`/promociones/${id}`);
    toast.success('Promoción eliminada');
    cargarDatos();
  };

  const guardarConfig = async () => {
    const valor = {
      año1: parseFloat(document.getElementById('descuento-1')?.value || 10),
      año3: parseFloat(document.getElementById('descuento-3')?.value || 15),
      año5: parseFloat(document.getElementById('descuento-5')?.value || 20)
    };
    await api.post('/configuracion', { clave: 'descuentos_antiguedad', valor });
    const comision = parseFloat(document.getElementById('comision-vendedor')?.value || 5);
    await api.post('/configuracion', { clave: 'comision_vendedor', valor: { porcentaje: comision } });
    toast.success('Configuración guardada');
  };

  const exportarExcel = async () => {
    try {
      const res = await api.get('/reportes/exportar-excel', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url;
      a.download = `reporte_ventas_${new Date().toISOString().split('T')[0]}.xlsx`;
      a.click(); toast.success('Excel exportado exitosamente');
    } catch (e) { toast.error('Error al exportar Excel'); }
  };
  const exportarPDF = async () => {
    try {
      const res = await api.get('/reportes/exportar-pdf', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url;
      a.download = `reporte_ventas_${new Date().toISOString().split('T')[0]}.pdf`;
      a.click(); toast.success('PDF exportado exitosamente');
    } catch (e) { toast.error('Error al exportar PDF'); }
  };

  const handleImageFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => setPreviewImage(ev.target.result);
      reader.readAsDataURL(file);
    } else { setPreviewImage(null); }
  };

  const cargarHistorialPrecios = async (productoId, productoNombre) => {
    try {
      const res = await api.get(`/historial-precios/${productoId}`);
      setHistorialPrecios(res.data);
      setShowHistorialPrecios(productoNombre);
    } catch (e) { toast.error('Error al cargar historial'); }
  };

  const handleProductoDoubleClick = (row) => {
    cargarHistorialPrecios(row.id, row.nombre);
  };

  const guardarCompraDirecta = async (e) => {
    e.preventDefault();
    setSaving(true);
    const form = e.target;
    const producto_id = parseInt(form.producto_id.value);
    const proveedor_id = parseInt(form.proveedor_id.value);
    const cantidad = parseInt(form.cantidad.value);
    const costo_unitario = parseFloat(form.costo_unitario.value);
    if (!producto_id || !proveedor_id || !cantidad || cantidad <= 0) {
      toast.error('Complete todos los campos'); setSaving(false); return;
    }
    try {
      await api.post('/compras-directas', { producto_id, proveedor_id, cantidad, costo_unitario: costo_unitario || 0 });
      toast.success('Orden de compra directa creada — pendiente de recepción');
      form.reset();
      cargarDatos();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    setSaving(false);
  };

  const guardarUsuario = async (e) => {
    e.preventDefault();
    setSaving(true);
    const form = e.target;
    const data = {
      nombre: form.nombre.value.trim(),
      email: form.email.value.trim(),
      telefono: form.telefono.value.trim(),
      rol: form.rol.value,
      password: form.password.value || null
    };
    if (!data.nombre || !data.email) { toast.error('Nombre y email son obligatorios'); setSaving(false); return; }
    if (!data.rol) { toast.error('Seleccione un rol'); setSaving(false); return; }
    if (['admin', 'gerente'].includes(data.rol)) { toast.error('No se puede registrar admin ni gerente por esta vía'); setSaving(false); return; }
    try {
      if (editId) {
        await api.put(`/usuarios/${editId}`, data);
        toast.success('Usuario actualizado');
      } else {
        await api.post('/usuarios', data);
        toast.success('Usuario registrado exitosamente');
      }
      setModal(null); setEditId(null); cargarDatos();
    } catch (err) { toast.error(err.response?.data?.error || 'Error al guardar usuario'); }
    setSaving(false);
  };

  const promoCard = (p, inactive) => (
    <div key={p.id} className={`glass-panel rounded-xl overflow-hidden ${inactive ? 'opacity-50' : ''}`}>
      <div className={`bg-gradient-to-r ${colores[p.color] || colores.purple} p-4 text-white no-light-override`}>
        <div className="flex justify-between items-start">
          <div><i className={`${p.icono || 'fas fa-gift'} text-2xl mr-2`}></i><h4 className="font-bold text-lg">{p.titulo}</h4></div>
          <span className="bg-white/20 px-2 py-1 rounded text-sm">{inactive ? 'Inactiva' : p.tipo === 'porcentaje' ? p.valor + '%' : p.tipo === 'fijo' ? 'Bs. ' + p.valor : p.tipo === '2x1' ? '2x1' : 'Volumen'}</span>
        </div>
      </div>
      <div className="p-4">
        <p className="text-slate-300 text-sm mb-3">{p.descripcion}</p>
        <div className="text-xs text-slate-500 mb-3">
          <p><i className="far fa-calendar-alt mr-1"></i>{p.fecha_inicio ? new Date(p.fecha_inicio).toLocaleDateString() : ''} → {p.fecha_fin ? new Date(p.fecha_fin).toLocaleDateString() : ''}</p>
          {p.compra_minima > 0 && <p><i className="fas fa-coins mr-1"></i>Compra mínima: Bs. {p.compra_minima}</p>}
          {p.cantidad_minima > 1 && <p><i className="fas fa-box mr-1"></i>Cantidad mínima: {p.cantidad_minima}</p>}
        </div>
        <div className="flex justify-end space-x-2">
          <button onClick={() => { setEditId(p.id); setModal('promocion'); }} className="text-blue-400 hover:text-blue-300 text-xs"><i className="fas fa-edit"></i> Editar</button>
          <button onClick={() => togglePromocion(p.id)} className={inactive ? "text-emerald-400 hover:text-emerald-300 text-xs" : "text-amber-400 hover:text-amber-300 text-xs"}><i className={`fas ${inactive ? 'fa-play' : 'fa-pause'}`}></i> {inactive ? 'Activar' : 'Desactivar'}</button>
          <button onClick={() => eliminarPromocion(p.id)} className="text-rose-400 hover:text-rose-300 text-xs"><i className="fas fa-trash"></i> Eliminar</button>
        </div>
      </div>
    </div>
  );

  if (loading) return <LoadingSpinner text="Cargando panel de administración..." />;

  const sections = {
    dashboard: (
      <div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="glass-panel-glow rounded-xl p-6 stat-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs font-mono uppercase tracking-wider">Ventas del Mes</p>
                <p className="text-2xl font-display font-bold text-white">Bs. {(kpis.ventas_mes || 0).toLocaleString()}</p>
                <p className="text-emerald-400 text-xs mt-2"><i className="fas fa-arrow-up"></i> {kpis.variacion_mensual || 0}% vs mes anterior</p>
              </div>
              <div className="bg-purple-500/10 border border-purple-500/20 rounded-full p-3"><i className="fas fa-chart-line text-purple-400 text-xl"></i></div>
            </div>
          </div>
          <div className="glass-panel-glow rounded-xl p-6 stat-card">
            <div className="flex items-center justify-between">
              <div><p className="text-slate-400 text-xs font-mono uppercase tracking-wider">Total Productos</p><p className="text-2xl font-display font-bold text-white">{kpis.total_productos || 0}</p></div>
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-full p-3"><i className="fas fa-boxes text-blue-400 text-xl"></i></div>
            </div>
          </div>
          <div className="glass-panel-glow rounded-xl p-6 stat-card">
            <div className="flex items-center justify-between">
              <div><p className="text-slate-400 text-xs font-mono uppercase tracking-wider">Usuarios Registrados</p><p className="text-2xl font-display font-bold text-white">{kpis.total_usuarios || 0}</p></div>
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-full p-3"><i className="fas fa-users text-emerald-400 text-xl"></i></div>
            </div>
          </div>
          <div className="glass-panel-glow rounded-xl p-6 stat-card">
            <div className="flex items-center justify-between">
              <div><p className="text-slate-400 text-xs font-mono uppercase tracking-wider">Stock Bajo</p><p className="text-2xl font-display font-bold text-white">{kpis.stock_bajo || 0}</p></div>
              <div className="bg-rose-500/10 border border-rose-500/20 rounded-full p-3"><i className="fas fa-exclamation-triangle text-rose-400 text-xl"></i></div>
            </div>
          </div>
        </div>
        <div className="glass-panel rounded-xl p-6 mb-8">
          <h3 className="text-lg font-bold mb-4 text-white"><i className="fas fa-bell text-rose-400 mr-2"></i>Alertas de Stock Bajo</h3>
          {productos.filter(p => p.stock <= p.stock_minimo).length === 0 ? <p className="text-emerald-400 text-sm">✓ No hay productos con stock bajo</p> :
            productos.filter(p => p.stock <= p.stock_minimo).map(p => (
              <div key={p.id} className="flex items-center justify-between bg-rose-500/5 border border-rose-500/10 p-3 rounded-xl mb-2">
                <div className="flex items-center space-x-3">
                  <img src={p.imagen || 'https://via.placeholder.com/40'} className="w-10 h-10 rounded object-cover" />
                  <div><p className="font-semibold text-slate-200">{p.nombre}</p><p className="text-xs text-slate-400">Stock: {p.stock} (Mín: {p.stock_minimo})</p></div>
                </div>
              </div>
            ))
          }
        </div>
      </div>
    ),
    productos: (
      <div className="glass-panel rounded-xl p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-white">Gestión de Productos</h3>
          <button onClick={() => { setEditId(null); setModal('producto'); }} className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-4 py-2 rounded-xl hover:shadow-lg hover:shadow-purple-500/25 text-sm font-medium cursor-pointer no-light-override"><i className="fas fa-plus mr-2"></i>Nuevo Producto</button>
        </div>
        <DataTable
          columns={[
            { header: 'Imagen', key: 'imagen', sortable: false, render: (p) => <img src={p.imagen || 'https://via.placeholder.com/50'} className="product-image" /> },
            { header: 'Código', accessor: 'codigo', render: (p) => p.codigo || 'N/A' },
            { header: 'Producto', accessor: 'nombre' },
            { header: 'Categoría', accessor: 'categoria' },
            { header: 'Precio', accessor: 'precio', render: (p) => `Bs. ${p.precio}` },
            { header: 'Costo', accessor: 'costo', render: (p) => `Bs. ${p.costo || 0}` },
            { header: 'Stock', accessor: 'stock', render: (p) => <span className={p.stock <= p.stock_minimo ? 'text-rose-400 font-bold' : ''}>{p.stock}</span> },
            { header: 'Min/Max', key: 'limites', sortable: false, render: (p) => <span className="text-xs text-slate-400">{p.stock_minimo}/{p.stock_maximo}</span> },
            { header: 'Acciones', key: 'acciones', sortable: false, render: (p) => (
              <div className="flex space-x-2">
                <button onClick={() => { setEditId(p.id); setModal('producto'); }} className="text-blue-400 hover:text-blue-300"><i className="fas fa-edit"></i></button>
                <button onClick={() => setConfirmDelete({ type: 'producto', id: p.id, nombre: p.nombre })} className="text-rose-400 hover:text-rose-300"><i className="fas fa-trash"></i></button>
              </div>
            )},
          ]}
          data={productos}
          searchPlaceholder="Buscar productos..."
          emptyMessage="No hay productos registrados"
          onRowDoubleClick={handleProductoDoubleClick}
        />
        <p className="text-xs text-slate-500 mt-2"><i className="fas fa-info-circle mr-1"></i>Doble clic en una fila para ver historial de precios</p>
      </div>
    ),
    usuarios: (
      <div className="glass-panel rounded-xl p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-white">Gestión de Usuarios</h3>
          <button onClick={() => setModal('registrar-usuario')} className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-4 py-2 rounded-xl hover:shadow-lg hover:shadow-purple-500/25 text-sm font-medium cursor-pointer no-light-override"><i className="fas fa-user-plus mr-2"></i>Registrar Usuario</button>
        </div>
        <DataTable
          columns={[
            { header: 'ID', accessor: 'id' },
            { header: 'Nombre', accessor: 'nombre' },
            { header: 'Email', accessor: 'email' },
            { header: 'Teléfono', accessor: 'telefono', render: (u) => u.telefono || '-' },
            { header: 'Rol', accessor: 'rol' },
            { header: 'Fecha Registro', accessor: 'fecha_registro', render: (u) => new Date(u.fecha_registro).toLocaleDateString() },
            { header: 'Acciones', key: 'acciones', sortable: false, render: (u) => (
              <div className="flex space-x-2">
                {u.rol !== 'admin' && u.rol !== 'gerente' && (
                  <button onClick={() => { setEditId(u.id); setModal('editar-usuario'); }} className="text-blue-400 hover:text-blue-300"><i className="fas fa-edit"></i></button>
                )}
                {u.rol === 'cliente' && (
                  <button onClick={() => api.delete(`/usuarios/${u.id}`).then(cargarDatos)} className="text-rose-400 hover:text-rose-300"><i className="fas fa-trash"></i></button>
                )}
              </div>
            )},
          ]}
          data={usuarios}
          searchPlaceholder="Buscar usuarios..."
          emptyMessage="No hay usuarios registrados"
        />
      </div>
    ),
    ventas: (
      <div className="glass-panel rounded-xl p-6">
        <h3 className="text-xl font-bold mb-6 text-white">Reporte de Ventas</h3>
        <DataTable
          columns={[
            { header: 'Producto', accessor: 'producto_nombre' },
            { header: 'Cantidad', accessor: 'cantidad' },
            { header: 'Precio Unitario', accessor: 'precio_unitario', render: (v) => `Bs. ${Number(v.precio_unitario).toFixed(2)}` },
            { header: 'Total', accessor: 'total', render: (v) => `Bs. ${Number(v.total).toFixed(2)}` },
            { header: 'Vendedor', accessor: 'vendedor' },
            { header: 'Fecha', accessor: 'fecha', render: (v) => {
              if (!v.fecha) return '';
              const d = new Date(v.fecha);
              return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
            }},
          ]}
          data={ventas}
          pageSize={15}
          searchPlaceholder="Buscar ventas..."
          emptyMessage="No hay ventas registradas"
        />
        <div className="mt-4 text-right text-lg font-bold text-white">
          Total General: Bs. {ventas.reduce((s, v) => s + (Number(v.total) || 0), 0).toFixed(2)}
        </div>
      </div>
    ),
    reportes: (
      <div className="glass-panel rounded-xl p-6">
        <h3 className="text-xl font-bold mb-6 text-white">Exportar Reportes</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-pill rounded-xl p-6 text-center">
            <i className="fas fa-file-excel text-4xl text-emerald-400 mb-3"></i>
            <h4 className="font-bold mb-2 text-white">Exportar a Excel</h4>
            <p className="text-sm text-slate-400 mb-4">Exporta todos los datos de ventas a un archivo Excel</p>
            <button onClick={exportarExcel} className="bg-emerald-600 text-white px-6 py-2 rounded-xl hover:bg-emerald-700 text-sm font-medium cursor-pointer no-light-override"><i className="fas fa-download mr-2"></i>Exportar Excel</button>
          </div>
          <div className="glass-pill rounded-xl p-6 text-center">
            <i className="fas fa-file-pdf text-4xl text-rose-400 mb-3"></i>
            <h4 className="font-bold mb-2 text-white">Exportar a PDF</h4>
            <p className="text-sm text-slate-400 mb-4">Exporta el reporte de ventas a un archivo PDF</p>
            <button onClick={exportarPDF} className="bg-rose-600 text-white px-6 py-2 rounded-xl hover:bg-rose-700 text-sm font-medium cursor-pointer no-light-override"><i className="fas fa-download mr-2"></i>Exportar PDF</button>
          </div>
        </div>
      </div>
    ),
    proveedores: (
      <div className="glass-panel rounded-xl p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-white">Gestión de Proveedores</h3>
          <button onClick={() => { setEditId(null); setModal('proveedor'); }} className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-medium cursor-pointer no-light-override"><i className="fas fa-plus mr-2"></i>Nuevo Proveedor</button>
        </div>
        <DataTable
          columns={[
            { header: 'ID', accessor: 'id' },
            { header: 'Nombre', accessor: 'nombre' },
            { header: 'Contacto', accessor: 'contacto' },
            { header: 'Teléfono', accessor: 'telefono' },
            { header: 'Email', accessor: 'email' },
            { header: 'Dirección', accessor: 'direccion', render: (p) => p.direccion || '-' },
            { header: 'Acciones', key: 'acciones', sortable: false, render: (p) => (
              <div className="flex space-x-2">
                <button onClick={() => { setEditId(p.id); setModal('proveedor'); }} className="text-blue-400 hover:text-blue-300"><i className="fas fa-edit"></i></button>
                <button onClick={() => api.delete(`/proveedores/${p.id}`).then(cargarDatos)} className="text-rose-400 hover:text-rose-300"><i className="fas fa-trash"></i></button>
              </div>
            )},
          ]}
          data={proveedores}
          searchPlaceholder="Buscar proveedores..."
          emptyMessage="No hay proveedores registrados"
        />
      </div>
    ),
    logs: (
      <div className="glass-panel rounded-xl p-6">
        <h3 className="text-xl font-bold mb-6 text-white">Registro de Actividades</h3>
        <DataTable
          columns={[
            { header: 'Fecha/Hora', accessor: 'fecha', render: (l) => new Date(l.fecha).toLocaleString() },
            { header: 'Usuario', accessor: 'usuario' },
            { header: 'Acción', accessor: 'accion' },
            { header: 'Detalle', accessor: 'detalle' },
            { header: 'IP', accessor: 'ip' },
          ]}
          data={logs}
          pageSize={15}
          searchPlaceholder="Buscar en bitácora..."
          emptyMessage="No hay registros de actividad"
        />
      </div>
    ),
    configuracion: (
      <div className="glass-panel rounded-xl p-6">
        <h3 className="text-xl font-bold mb-6 text-white">Configuración del Sistema</h3>
        <div className="space-y-6">
          <div>
            <h4 className="font-bold text-lg mb-3 text-white">Descuentos por Antigüedad</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div><label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Descuento 1 año (%)</label><input type="number" id="descuento-1" defaultValue={10} className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none" /></div>
              <div><label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Descuento 3 años (%)</label><input type="number" id="descuento-3" defaultValue={15} className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none" /></div>
              <div><label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Descuento 5 años (%)</label><input type="number" id="descuento-5" defaultValue={20} className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none" /></div>
            </div>
          </div>
          <div className="border-t border-white/10 pt-6">
            <h4 className="font-bold text-lg mb-3 text-white">Comisión de Vendedores</h4>
            <div className="max-w-xs">
              <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Porcentaje de comisión (%)</label>
              <input type="number" id="comision-vendedor" defaultValue={5} min="0" max="100" step="0.1" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none" />
            </div>
          </div>
          <button onClick={guardarConfig} className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-6 py-2 rounded-xl hover:shadow-lg hover:shadow-purple-500/25 text-sm font-medium cursor-pointer no-light-override">Guardar Configuración</button>
        </div>
      </div>
    ),
    ['compras-directas']: (
      <div className="glass-panel rounded-xl p-6">
        <h3 className="text-xl font-bold mb-6 text-white">
          <i className="fas fa-truck-loading mr-2 text-purple-400"></i>Compras Directas a Proveedores
        </h3>
        <form onSubmit={guardarCompraDirecta} className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Producto</label>
              <select name="producto_id" required className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none">
                <option value="">Seleccione producto</option>
                {productos.map(p => <option key={p.id} value={p.id}>{p.nombre} (Stock: {p.stock})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Proveedor</label>
              <select name="proveedor_id" required className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none">
                <option value="">Seleccione proveedor</option>
                {proveedores.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Cantidad</label>
                <input name="cantidad" type="number" min="1" required className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none" />
              </div>
              <div>
                <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Costo Unit. (Bs.)</label>
                <input name="costo_unitario" type="number" step="0.01" min="0" placeholder="Opcional" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" />
              </div>
            </div>
            <button type="submit" disabled={saving} className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-2 rounded-xl hover:shadow-lg hover:shadow-purple-500/25 text-sm font-medium disabled:opacity-50 cursor-pointer no-light-override">
              {saving ? <><i className="fas fa-spinner fa-spin mr-2"></i>Creando...</> : <><i className="fas fa-paper-plane mr-2"></i>Crear Orden de Compra</>}
            </button>
          </div>
          <div className="bg-slate-950/50 border border-white/5 rounded-xl p-6">
            <h4 className="font-bold text-lg mb-3 text-white"><i className="fas fa-info-circle mr-2"></i>Información</h4>
            <ul className="text-xs text-slate-400 space-y-2">
              <li><i className="fas fa-check-circle text-emerald-400 mr-1"></i> La orden se enviará al almacén como pendiente.</li>
              <li><i className="fas fa-check-circle text-emerald-400 mr-1"></i> El stock se actualizará cuando almacén confirme la recepción.</li>
              <li><i className="fas fa-check-circle text-emerald-400 mr-1"></i> El costo unitario se usará para el costo promedio ponderado.</li>
              <li><i className="fas fa-check-circle text-emerald-400 mr-1"></i> Si no ingresa costo, se usará el costo actual del producto.</li>
            </ul>
          </div>
        </form>
      </div>
    ),
    promociones: (
      <div className="glass-panel rounded-xl p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-white">Gestión de Promociones</h3>
          <button onClick={() => { setEditId(null); setModal('promocion'); }} className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-medium cursor-pointer no-light-override"><i className="fas fa-plus mr-2"></i>Nueva Promoción</button>
        </div>
        <div className="mb-8"><h4 className="font-bold text-lg mb-3 text-emerald-400">Promociones Activas</h4><div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {promociones.filter(p => p.activa).length === 0 ? <p className="text-slate-500">No hay promociones activas</p> : promociones.filter(p => p.activa).map(p => promoCard(p))}
        </div></div>
        <div><h4 className="font-bold text-lg mb-3 text-slate-500">Promociones Inactivas</h4><div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {promociones.filter(p => !p.activa).length === 0 ? <p className="text-slate-500">No hay promociones inactivas</p> : promociones.filter(p => !p.activa).map(p => promoCard(p, true))}
        </div></div>
      </div>
    )
  };

  const renderModal = () => {
    if (!modal) return null;
    const item = editId ? (modal === 'producto' ? productos.find(p => p.id === editId) : modal === 'proveedor' ? proveedores.find(p => p.id === editId) : promociones.find(p => p.id === editId)) : null;

    const CategoriaSelect = ({ defaultValue, editMode }) => {
      const cats = ['Bebidas', 'Granos', 'Abarrotes', 'Lácteos', 'Limpieza', 'Snacks'];
      const isOtro = defaultValue && !cats.includes(defaultValue);
      const [cat, setCat] = useState(isOtro ? 'Otro...' : defaultValue);
      return (
        <>
          <select name="categoria" value={cat} onChange={e => setCat(e.target.value)} className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none">
            {cats.map(c => <option key={c} value={c}>{c}</option>)}
            <option value="Otro...">Otro...</option>
          </select>
          {cat === 'Otro...' && (
            <input name="categoria_otro" defaultValue={isOtro ? defaultValue : ''} placeholder="Nueva categoría" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" />
          )}
        </>
      );
    };

    if (modal === 'producto') return (
      <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
        <div className="glass-panel-glow rounded-2xl p-6 w-full max-w-md max-h-screen overflow-y-auto">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-bold text-white">{editId ? 'Editar Producto' : 'Nuevo Producto'}</h3>
            <button onClick={() => { setModal(null); setPreviewImage(null); }} className="text-slate-400 hover:text-white p-1 cursor-pointer"><i className="fas fa-times text-xl"></i></button>
          </div>
          <form onSubmit={guardarProducto}>
            <div className="space-y-3">
              <input name="codigo" defaultValue={item?.codigo || ''} placeholder="Código" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" />
              <input name="nombre" defaultValue={item?.nombre || ''} placeholder="Nombre *" required className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" />
              <CategoriaSelect defaultValue={item?.categoria || 'Bebidas'} editMode={!!editId} />
              <input name="precio" type="number" step="0.01" min="0.01" defaultValue={item?.precio || ''} placeholder="Precio Venta *" required className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" />
              {editId && (
                <>
                  <input name="costo" type="number" step="0.01" min="0" defaultValue={item?.costo || 0} placeholder="Costo" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" />
                  <input name="stock" type="number" min="0" defaultValue={item?.stock || 0} placeholder="Stock" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" />
                </>
              )}
              {!editId && <p className="text-xs text-slate-500"><i className="fas fa-info-circle mr-1"></i>Costo y stock inician en 0. Se actualizarán al recibir mercadería.</p>}
              <input name="stock_minimo" type="number" min="0" defaultValue={item?.stock_minimo || 10} placeholder="Stock Mínimo" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" />
              <input name="stock_maximo" type="number" min="0" defaultValue={item?.stock_maximo || 100} placeholder="Stock Máximo" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" />
              <div className="border-t border-white/10 pt-3">
                <p className="text-sm font-medium mb-2 text-slate-300">Imagen del Producto</p>
                <div className="space-y-2">
                  <input name="imagen" defaultValue={item?.imagen || ''} placeholder="URL de imagen (Opción A)" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" onChange={e => { if (e.target.value) setPreviewImage(null); }} />
                  <div className="flex items-center space-x-2"><span className="text-slate-500 text-xs">— o —</span></div>
                  <div className="border-2 border-dashed border-white/10 rounded-xl p-4 text-center hover:border-purple-500/50 transition cursor-pointer" onClick={() => document.getElementById('imagen-file-input').click()}>
                    <i className="fas fa-cloud-upload-alt text-3xl text-slate-500 mb-2"></i>
                    <p className="text-xs text-slate-500">Arrastra o haz clic para subir imagen (Opción B)</p>
                    <input id="imagen-file-input" name="imagen_file" type="file" accept="image/*" className="hidden" onChange={handleImageFileChange} />
                  </div>
                  {previewImage && (
                    <div className="mt-2 text-center">
                      <img src={previewImage} alt="Vista previa" className="w-24 h-24 object-cover rounded-lg border border-white/10 mx-auto" />
                      <button type="button" onClick={() => { setPreviewImage(null); document.getElementById('imagen-file-input').value = ''; }} className="text-xs text-rose-400 mt-1">Quitar imagen</button>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              <button type="button" onClick={() => { setModal(null); setPreviewImage(null); }} className="px-4 py-2 border border-white/10 rounded-xl text-sm text-slate-300 hover:bg-white/5 cursor-pointer">Cancelar</button>
              <button type="submit" disabled={saving} className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-sm hover:shadow-lg hover:shadow-purple-500/25 disabled:opacity-50 cursor-pointer no-light-override">
                {saving ? <><i className="fas fa-spinner fa-spin mr-2"></i>Guardando...</> : 'Guardar'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );

    if (modal === 'proveedor') return (
      <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
        <div className="glass-panel-glow rounded-2xl p-6 w-full max-w-md">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-bold text-white">{editId ? 'Editar Proveedor' : 'Nuevo Proveedor'}</h3>
            <button onClick={() => setModal(null)} className="text-slate-400 hover:text-white p-1 cursor-pointer"><i className="fas fa-times text-xl"></i></button>
          </div>
          <form onSubmit={guardarProveedor}>
            <div className="space-y-3">
              <input name="nombre" defaultValue={item?.nombre || ''} placeholder="Empresa *" required className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" />
              <input name="contacto" defaultValue={item?.contacto || ''} placeholder="Contacto" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" />
              <input name="telefono" defaultValue={item?.telefono || ''} placeholder="Teléfono" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" />
              <input name="email" defaultValue={item?.email || ''} placeholder="Email" type="email" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" />
              <input name="direccion" defaultValue={item?.direccion || ''} placeholder="Dirección" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" />
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              <button type="button" onClick={() => setModal(null)} className="px-4 py-2 border border-white/10 rounded-xl text-sm text-slate-300 hover:bg-white/5 cursor-pointer">Cancelar</button>
              <button type="submit" disabled={saving} className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-sm hover:shadow-lg hover:shadow-purple-500/25 disabled:opacity-50 cursor-pointer no-light-override">
                {saving ? <><i className="fas fa-spinner fa-spin mr-2"></i>Guardando...</> : 'Guardar'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );

    if (modal === 'promocion') return (
      <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
        <div className="glass-panel-glow rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-bold text-white">{editId ? 'Editar Promoción' : 'Nueva Promoción'}</h3>
            <button onClick={() => setModal(null)} className="text-slate-400 hover:text-white p-1 cursor-pointer"><i className="fas fa-times text-xl"></i></button>
          </div>
          <form onSubmit={guardarPromocion}>
            <div className="space-y-4">
              <div><label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Título</label><input name="titulo" defaultValue={item?.titulo || ''} className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none" required /></div>
              <div><label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Descripción</label><textarea name="descripcion" defaultValue={item?.descripcion || ''} rows="3" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none" required></textarea></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Tipo</label>
                  <select name="tipo" defaultValue={item?.tipo || 'porcentaje'} className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none">
                    <option value="porcentaje">Descuento %</option><option value="fijo">Descuento Fijo (Bs)</option><option value="2x1">2x1</option><option value="volumen">Descuento por Volumen</option>
                  </select>
                </div>
                <div><label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Valor</label><input name="valor" type="number" step="0.01" min="0" defaultValue={item?.valor || ''} className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none" /></div>
              </div>
              <div><label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Productos Aplicables</label>
                <select name="productos_aplicables" multiple className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 h-32 text-sm text-white focus:outline-none">
                  {productos.map(p => <option key={p.id} value={p.id} selected={item?.productos_aplicables?.includes(p.id)}>{p.nombre} - Bs. {p.precio}</option>)}
                </select>
                <p className="text-xs text-slate-500 mt-1">Ctrl+Click para múltiples</p>
                <label className="flex items-center mt-2 text-slate-300 text-sm"><input name="todos_productos" type="checkbox" defaultChecked={item?.todos_productos} className="mr-2 accent-purple-500" /> Aplicar a todos los productos</label>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Compra Mínima (Bs)</label><input name="compra_minima" type="number" min="0" defaultValue={item?.compra_minima || 0} className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none" /></div>
                <div><label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Cantidad Mínima</label><input name="cantidad_minima" type="number" min="1" defaultValue={item?.cantidad_minima || 1} className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Fecha Inicio</label><input name="fecha_inicio" type="date" defaultValue={item?.fecha_inicio ? new Date(item.fecha_inicio).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]} className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none" /></div>
                <div><label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Fecha Fin</label><input name="fecha_fin" type="date" defaultValue={item?.fecha_fin ? new Date(item.fecha_fin).toISOString().split('T')[0] : new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0]} className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Icono</label>
                  <select name="icono" defaultValue={item?.icono || 'fas fa-gift'} className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none">
                    <option value="fas fa-gift">Regalo</option><option value="fas fa-tags">Etiquetas</option><option value="fas fa-award">Premio</option><option value="fas fa-star">Estrella</option><option value="fas fa-fire">Fuego</option><option value="fas fa-percent">Porcentaje</option>
                  </select>
                </div>
                <div><label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Color</label>
                  <select name="color" defaultValue={item?.color || 'purple'} className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none">
                    <option value="purple">Púrpura</option><option value="pink">Rosa</option><option value="blue">Azul</option><option value="green">Verde</option><option value="orange">Naranja</option><option value="red">Rojo</option>
                  </select>
                </div>
              </div>
              <div className="flex space-x-4 text-slate-300 text-sm">
                <label className="flex items-center"><input name="activa" type="checkbox" defaultChecked={item ? item.activa : true} className="mr-2 accent-purple-500" /> Activa</label>
                <label className="flex items-center"><input name="stock_limitado" type="checkbox" defaultChecked={item?.stock_limitado} className="mr-2 accent-purple-500" /> Stock limitado</label>
              </div>
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              <button type="button" onClick={() => setModal(null)} className="px-4 py-2 border border-white/10 rounded-xl text-sm text-slate-300 hover:bg-white/5 cursor-pointer">Cancelar</button>
              <button type="submit" disabled={saving} className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-sm hover:shadow-lg hover:shadow-purple-500/25 disabled:opacity-50 cursor-pointer no-light-override">
                {saving ? <><i className="fas fa-spinner fa-spin mr-2"></i>Guardando...</> : 'Guardar'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );

    if (modal === 'registrar-usuario' || modal === 'editar-usuario') {
      const u = editId ? usuarios.find(us => us.id === editId) : null;
      return (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="glass-panel-glow rounded-2xl p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-white">{editId ? 'Editar Usuario' : 'Registrar Usuario'}</h3>
              <button onClick={() => { setModal(null); setEditId(null); }} className="text-slate-400 hover:text-white p-1 cursor-pointer"><i className="fas fa-times text-xl"></i></button>
            </div>
            <form onSubmit={guardarUsuario}>
              <div className="space-y-3">
                <input name="nombre" defaultValue={u?.nombre || ''} placeholder="Nombre completo *" required className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" />
                <input name="email" defaultValue={u?.email || ''} placeholder="Email *" type="email" required className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" />
                <input name="telefono" defaultValue={u?.telefono || ''} placeholder="Teléfono" className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" />
                <select name="rol" defaultValue={u?.rol || 'vendedor'} required className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white focus:outline-none">
                  <option value="">Seleccione rol</option>
                  <option value="vendedor">Vendedor</option>
                  <option value="almacen">Almacén</option>
                  <option value="cliente">Cliente</option>
                </select>
                <input name="password" type="text" placeholder={editId ? 'Nueva contraseña (dejar vacío para no cambiar)' : 'Contraseña (dejar vacío para auto-generar)'} className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 text-sm text-white placeholder-slate-500 focus:outline-none" />
                {!editId && <p className="text-xs text-slate-500">Si no ingresa contraseña, se generará una automática</p>}
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button type="button" onClick={() => { setModal(null); setEditId(null); }} className="px-4 py-2 border border-white/10 rounded-xl text-sm text-slate-300 hover:bg-white/5 cursor-pointer">Cancelar</button>
                <button type="submit" disabled={saving} className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-sm hover:shadow-lg hover:shadow-purple-500/25 disabled:opacity-50 cursor-pointer no-light-override">
                  {saving ? <><i className="fas fa-spinner fa-spin mr-2"></i>Guardando...</> : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      );
    }

    return null;
  };

  const navItems = [
    { key: 'dashboard', icon: 'fa-tachometer-alt', label: 'Dashboard', badge: 0 },
    { key: 'productos', icon: 'fa-boxes', label: 'Productos', badge: 0 },
    { key: 'usuarios', icon: 'fa-users', label: 'Usuarios', badge: 0 },
    { key: 'ventas', icon: 'fa-chart-line', label: 'Ventas', badge: 0 },
    { key: 'reportes', icon: 'fa-file-alt', label: 'Reportes', badge: 0 },
    { key: 'proveedores', icon: 'fa-truck', label: 'Proveedores', badge: 0 },
    { key: 'logs', icon: 'fa-history', label: 'Bitácora', badge: 0 },
    { key: 'configuracion', icon: 'fa-cog', label: 'Configuración', badge: 0 },
    { key: 'promociones', icon: 'fa-tags', label: 'Promociones', badge: 0 },
    { key: 'solicitudes-link', icon: 'fa-clipboard-list', label: 'Solicitudes', badge: notifCount },
    { key: 'compras-link', icon: 'fa-truck-loading', label: 'Compras', badge: ordenesPagarCount },
    { key: 'compras-directas', icon: 'fa-cart-plus', label: 'Compras Directas', badge: 0 }
  ];

  return (
    <div className="flex h-screen bg-[#020617] text-white overflow-hidden">
      <Sidebar
        title="Admin Panel"
        icon="fa-store"
        items={navItems}
        user={user}
        onLogout={handleLogout}
        activeSection={section}
        onSectionChange={handleNavClick}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(c => !c)}
      />
      <div className="flex-1 overflow-y-auto">
        <div className="sticky top-0 z-10 bg-slate-950/60 backdrop-blur-xl border-b border-white/10 p-4 flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <button onClick={() => setSidebarCollapsed(c => !c)} className="text-slate-400 hover:text-white lg:hidden p-1"><i className="fas fa-bars text-xl"></i></button>
            <button onClick={() => setShowSearch(true)} className="hidden md:flex items-center space-x-2 text-slate-400 hover:text-white border border-white/10 rounded-xl px-3 py-1.5 text-sm cursor-pointer">
              <i className="fas fa-search"></i>
              <span>Buscar...</span>
              <kbd className="ml-4 text-[10px] font-mono bg-white/5 px-1.5 py-0.5 rounded text-slate-500">Ctrl+K</kbd>
            </button>
            <h1 className="text-xl font-display font-bold text-white md:ml-0 ml-2">{section.charAt(0).toUpperCase() + section.slice(1).replace('-link', '')}</h1>
          </div>
          <div className="flex items-center space-x-4">
            <button onClick={() => setShowSearch(true)} className="md:hidden text-slate-400 hover:text-white"><i className="fas fa-search text-lg"></i></button>
            <button onClick={toggleDark} className="text-slate-400 hover:text-white p-1.5 rounded-lg border border-white/5 cursor-pointer"><i className={`fas ${dark ? 'fa-sun text-amber-400' : 'fa-moon'} text-lg`}></i></button>
            <div className="relative">
              <button onClick={() => setShowNotifs(s => !s)} className="text-slate-400 hover:text-white relative p-1">
                <i className="fas fa-bell text-lg"></i>
                {notifCount > 0 && <span className="absolute -top-2 -right-2 bg-rose-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">{notifCount > 9 ? '9+' : notifCount}</span>}
              </button>
              {showNotifs && <NotificationPanel onClose={() => setShowNotifs(false)} />}
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-tr from-purple-600 to-indigo-600 rounded-full flex items-center justify-center text-white text-xs font-bold"><i className="fas fa-user"></i></div>
              <span className="text-sm font-medium text-slate-300 hidden sm:block">{user?.nombre}</span>
            </div>
          </div>
        </div>
        <div className="p-6">{sections[section]}</div>
      </div>
      {renderModal()}
      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => eliminarProducto(confirmDelete.id)}
        title="Eliminar Producto"
        message={`¿Estás seguro de eliminar "${confirmDelete?.nombre}"?`}
        confirmText="Eliminar"
        variant="danger"
      />
      {showSearch && <GlobalSearch onClose={() => setShowSearch(false)} />}
      {showTour && <TourGuide rol="admin" onComplete={() => setShowTour(false)} />}
      {showHistorialPrecios && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md flex items-center justify-center z-50 p-4" onClick={() => setShowHistorialPrecios(null)}>
          <div className="glass-panel-glow rounded-2xl p-6 w-full max-w-lg max-h-[70vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-white">
                <i className="fas fa-chart-line mr-2 text-purple-400"></i>Historial de Precios
                <span className="text-sm font-normal text-slate-400 ml-2">{showHistorialPrecios}</span>
              </h3>
              <button onClick={() => setShowHistorialPrecios(null)} className="text-slate-400 hover:text-white p-1 cursor-pointer"><i className="fas fa-times text-xl"></i></button>
            </div>
            {historialPrecios.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <i className="fas fa-history text-3xl mb-2 block text-slate-600"></i>
                <p>Sin cambios de precio registrados</p>
              </div>
            ) : (
              <table className="w-full">
                <thead><tr className="border-b border-white/10 bg-white/[0.02]">
                  <th className="px-3 py-2 text-left text-[10px] font-mono text-slate-400 uppercase">Fecha</th>
                  <th className="px-3 py-2 text-left text-[10px] font-mono text-slate-400 uppercase">Anterior</th>
                  <th className="px-3 py-2 text-left text-[10px] font-mono text-slate-400 uppercase">Nuevo</th>
                  <th className="px-3 py-2 text-left text-[10px] font-mono text-slate-400 uppercase">Usuario</th>
                </tr></thead>
                <tbody className="divide-y divide-white/5">
                  {historialPrecios.map((h, i) => (
                    <tr key={i} className="hover:bg-white/[0.01]">
                      <td className="px-3 py-2 text-sm text-slate-300">{new Date(h.fecha).toLocaleDateString()}</td>
                      <td className="px-3 py-2 text-sm text-rose-400">Bs. {h.precio_anterior}</td>
                      <td className="px-3 py-2 text-sm text-emerald-400">Bs. {h.precio_nuevo}</td>
                      <td className="px-3 py-2 text-sm text-slate-400">{h.usuario}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
