import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import api from '../services/api';
import { useToast } from '../components/Toast';
import { useTheme } from '../components/ThemeProvider';
import LoadingSpinner from '../components/LoadingSpinner';
import DataTable from '../components/DataTable';
import Sidebar from '../components/Sidebar';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler);

function GerenteDashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));
  const toast = useToast();
  const { dark, toggle: toggleDark } = useTheme();
  const [section, setSection] = useState('dashboard');
  const [kpis, setKpis] = useState({});
  const [ventasMensuales, setVentasMensuales] = useState([]);
  const [topVendedores, setTopVendedores] = useState([]);
  const [ventasCategoria, setVentasCategoria] = useState([]);
  const [productosRentables, setProductosRentables] = useState([]);
  const [rankingVendedores, setRankingVendedores] = useState([]);
  const [prediccion, setPrediccion] = useState({ historico: [], prediccion: [], etiquetas_prediccion: [] });
  const [productos, setProductos] = useState([]);
  const [ventas, setVentas] = useState([]);
  const [reporteCompras, setReporteCompras] = useState({ compras: [], total_gastado: 0, compras_por_mes: [], top_proveedores: [] });
  const [loading, setLoading] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    if (!user || user.rol !== 'gerente') { navigate('/login'); return; }
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [kRes, vmRes, tvRes, vcRes, prRes, rvRes, predRes, prodRes, vRes, compRes] = await Promise.all([
        api.get('/reportes/kpis'), api.get('/reportes/ventas-mensuales'), api.get('/reportes/top-vendedores'),
        api.get('/reportes/ventas-categoria'), api.get('/reportes/productos-rentables'),
        api.get('/reportes/ranking-vendedores'), api.get('/reportes/prediccion'),
        api.get('/productos'), api.get('/ventas'), api.get('/reportes/compras')
      ]);
      setKpis(kRes.data); setVentasMensuales(vmRes.data); setTopVendedores(tvRes.data);
      setVentasCategoria(vcRes.data); setProductosRentables(prRes.data);
      setRankingVendedores(rvRes.data); setPrediccion(predRes.data);
      setProductos(prodRes.data); setVentas(vRes.data);
      setReporteCompras(compRes.data);
    } catch (e) { toast.error('Error al cargar datos'); }
    setLoading(false);
  };

  const handleLogout = () => { localStorage.clear(); navigate('/'); };

  const exportarExcel = async () => {
    try {
      const res = await api.get('/reportes/exportar-excel', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url;
      a.download = `reporte_gerencial_${new Date().toISOString().split('T')[0]}.xlsx`;
      a.click(); toast.success('Excel exportado exitosamente');
    } catch (e) { toast.error('Error al exportar Excel'); }
  };
  const exportarPDF = async () => {
    try {
      const res = await api.get('/reportes/exportar-pdf', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url;
      a.download = `reporte_gerencial_${new Date().toISOString().split('T')[0]}.pdf`;
      a.click(); toast.success('PDF exportado exitosamente');
    } catch (e) { toast.error('Error al exportar PDF'); }
  };

  const descargarReporte = async (endpoint, nombreBase) => {
    try {
      const res = await api.get(endpoint, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url;
      const ext = endpoint.endsWith('pdf') ? 'pdf' : 'xlsx';
      const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      a.download = `${nombreBase}_${ts}.${ext}`;
      a.click(); toast.success('Reporte descargado exitosamente');
    } catch (e) { toast.error('Error al descargar reporte'); }
  };

  const chartOptions = { responsive: true, maintainAspectRatio: true, plugins: { legend: { position: 'top', labels: { color: '#94a3b8' } } }, scales: { x: { ticks: { color: '#94a3b8' } }, y: { ticks: { color: '#94a3b8' } } } };

  const ventasChartData = ventasMensuales.length > 0 ? {
    labels: ventasMensuales.map(v => v.mes),
    datasets: [{ label: 'Ventas (Bs)', data: ventasMensuales.map(v => v.total), borderColor: '#818cf8', tension: 0.4 }]
  } : null;

  const topVendChartData = topVendedores.length > 0 ? {
    labels: topVendedores.map(v => v.vendedor),
    datasets: [{ label: 'Ventas (Bs)', data: topVendedores.map(v => v.total), backgroundColor: '#818cf8' }]
  } : null;

  const categoriaChartData = ventasCategoria.length > 0 ? {
    labels: ventasCategoria.map(v => v.categoria),
    datasets: [{ data: ventasCategoria.map(v => v.total), backgroundColor: ['#818cf8', '#a78bfa', '#c084fc', '#e879f9', '#fb7185', '#fb923c'] }]
  } : null;

  const prediccionChartData = prediccion.historico?.length > 0 ? {
    labels: [...(prediccion.historico || []).map(h => h.mes), ...(prediccion.etiquetas_prediccion || [])],
    datasets: [
      { label: 'Ventas Históricas', data: [...(prediccion.historico || []).map(h => h.ventas), ...Array(6).fill(null)], borderColor: '#818cf8', tension: 0.4, pointRadius: 4 },
      { label: 'Predicción', data: [...Array((prediccion.historico || []).length).fill(null), ...(prediccion.prediccion || [])], borderColor: '#fbbf24', borderDash: [5, 5], tension: 0.4, fill: true, backgroundColor: 'rgba(251, 191, 36, 0.1)', pointRadius: 4 }
    ]
  } : null;

  const comprasChartData = reporteCompras.compras_por_mes?.length > 0 ? {
    labels: reporteCompras.compras_por_mes.map(c => c.mes),
    datasets: [{ label: 'Compras (Bs)', data: reporteCompras.compras_por_mes.map(c => c.total), backgroundColor: '#fb923c' }]
  } : null;

  const topProveedoresData = reporteCompras.top_proveedores?.length > 0 ? {
    labels: reporteCompras.top_proveedores.map(p => p.proveedor_nombre),
    datasets: [{ data: reporteCompras.top_proveedores.map(p => p.total), backgroundColor: ['#fb923c', '#facc15', '#a3e635', '#34d399', '#2dd4bf'] }]
  } : null;

  if (loading) return <LoadingSpinner text="Cargando dashboard gerencial..." />;

  const bajaRotacion = (() => {
    const haceUnMes = new Date();
    haceUnMes.setMonth(haceUnMes.getMonth() - 1);
    const ventasMes = ventas.filter(v => new Date(v.fecha) >= haceUnMes);
    const conteo = {};
    ventasMes.forEach(v => { const id = v.producto_id; conteo[id] = (conteo[id] || 0) + 1; });
    return productos.filter(p => (conteo[p.id] || 0) < 5).map(p => ({ ...p, ventas_mes: conteo[p.id] || 0 }));
  })();

  const navItems = [
    { key: 'dashboard', icon: 'fa-tachometer-alt', label: 'Dashboard' },
    { key: 'analiticas', icon: 'fa-chart-pie', label: 'Analíticas' },
    { key: 'reportes', icon: 'fa-file-alt', label: 'Reportes' },
    { key: 'productividad', icon: 'fa-trophy', label: 'Productividad' },
    { key: 'compras-reporte', icon: 'fa-truck-loading', label: 'Reporte Compras' },
  ];

  return (
    <div className="flex h-screen bg-[#020617] text-white overflow-hidden">
      <Sidebar title="Gerencia" icon="fa-chart-line" items={navItems} user={user} onLogout={handleLogout} activeSection={section} onSectionChange={setSection} collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(c => !c)} />
      <div className="flex-1 overflow-y-auto">
        <div className="sticky top-0 z-10 bg-slate-950/60 backdrop-blur-xl border-b border-white/10 p-4 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <button onClick={() => setSidebarCollapsed(c => !c)} className="text-slate-400 hover:text-white md:hidden p-1"><i className="fas fa-bars text-xl"></i></button>
            <h1 className="text-xl font-display font-bold text-white">
              {section === 'dashboard' ? 'Dashboard Gerencial' : section === 'analiticas' ? 'Analíticas' : section === 'reportes' ? 'Reportes' : section === 'productividad' ? 'Productividad' : 'Reporte de Compras'}
            </h1>
          </div>
          <button onClick={toggleDark} className="text-slate-400 hover:text-white p-1.5 rounded-lg border border-white/5 cursor-pointer">
            <i className={`fas ${dark ? 'fa-sun text-amber-400' : 'fa-moon'} text-lg`}></i>
          </button>
        </div>
        <div className="p-6">
          {section === 'dashboard' && (
            <div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <div className="glass-panel-glow rounded-xl p-6"><div className="flex items-center justify-between"><div><p className="text-slate-400 text-xs font-mono uppercase">Ventas Totales</p><p className="text-2xl font-display font-bold text-white">Bs. {(kpis.ventas_totales || 0).toLocaleString()}</p></div><div className="bg-emerald-500/10 border border-emerald-500/20 rounded-full p-3"><i className="fas fa-chart-line text-emerald-400 text-xl"></i></div></div></div>
                <div className="glass-panel-glow rounded-xl p-6"><div className="flex items-center justify-between"><div><p className="text-slate-400 text-xs font-mono uppercase">Margen de Ganancia</p><p className="text-2xl font-display font-bold text-white">{kpis.margen || 0}%</p></div><div className="bg-blue-500/10 border border-blue-500/20 rounded-full p-3"><i className="fas fa-percent text-blue-400 text-xl"></i></div></div></div>
                <div className="glass-panel-glow rounded-xl p-6"><div className="flex items-center justify-between"><div><p className="text-slate-400 text-xs font-mono uppercase">Rotación de Stock</p><p className="text-2xl font-display font-bold text-white">{kpis.stock_bajo ? `${(kpis.ventas_totales / (productos.length || 1)).toFixed(1)}x` : '0x'}</p></div><div className="bg-amber-500/10 border border-amber-500/20 rounded-full p-3"><i className="fas fa-sync-alt text-amber-400 text-xl"></i></div></div></div>
                <div className="glass-panel-glow rounded-xl p-6"><div className="flex items-center justify-between"><div><p className="text-slate-400 text-xs font-mono uppercase">Ticket Promedio</p><p className="text-2xl font-display font-bold text-white">Bs. {(kpis.ticket_promedio || 0).toFixed(2)}</p></div><div className="bg-purple-500/10 border border-purple-500/20 rounded-full p-3"><i className="fas fa-receipt text-purple-400 text-xl"></i></div></div></div>
              </div>
              {bajaRotacion.length > 0 && (
                <div className="bg-orange-500/5 border border-orange-500/10 rounded-xl p-4 mt-6">
                  <h4 className="font-bold text-orange-400 mb-2"><i className="fas fa-snail mr-2"></i>Rotación Lenta (último mes) — {bajaRotacion.length} producto(s)</h4>
                  <div className="flex flex-wrap gap-2">
                    {bajaRotacion.map(p => (
                      <span key={p.id} className="bg-slate-950/80 border border-white/5 px-3 py-1 rounded-xl text-sm text-orange-400 font-medium">
                        {p.nombre} ({p.ventas_mes} ventas)
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                <div className="glass-panel rounded-xl p-6"><h3 className="text-lg font-bold mb-4 text-white">Ventas Mensuales</h3>{ventasChartData && <Line data={ventasChartData} options={chartOptions} height={200} />}</div>
                <div className="glass-panel rounded-xl p-6"><h3 className="text-lg font-bold mb-4 text-white">Top Vendedores</h3>{topVendChartData && <Bar data={topVendChartData} options={chartOptions} height={200} />}</div>
              </div>
              <div className="glass-panel rounded-xl p-6">
                <h3 className="text-lg font-bold mb-4 text-white">Productos Más Rentables</h3>
                <DataTable
                  columns={[
                    { header: 'Producto', accessor: 'nombre' },
                    { header: 'Unidades', accessor: 'unidades' },
                    { header: 'Ingresos', accessor: 'ingresos', render: (p) => `Bs. ${parseFloat(p.ingresos).toFixed(2)}` },
                    { header: 'Costo', accessor: 'costo', render: (p) => `Bs. ${parseFloat(p.costo).toFixed(2)}` },
                    { header: 'Ganancia', accessor: 'ganancia', render: (p) => <span className="text-emerald-400">Bs. {parseFloat(p.ganancia).toFixed(2)}</span> },
                    { header: 'Margen', accessor: 'margen', render: (p) => `${p.margen}%` },
                  ]}
                  data={productosRentables}
                  pageSize={10}
                  searchable={false}
                  emptyMessage="No hay datos de rentabilidad"
                />
              </div>
            </div>
          )}
          {section === 'analiticas' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="glass-panel rounded-xl p-6"><h3 className="text-lg font-bold mb-4 text-white">Ventas por Categoría</h3>{categoriaChartData && <Doughnut data={categoriaChartData} options={chartOptions} height={250} />}</div>
              <div className="glass-panel rounded-xl p-6"><h3 className="text-lg font-bold mb-4 text-white">Evolución de Stock</h3>
                <Bar data={{ labels: productos.slice(0, 10).map(p => p.nombre), datasets: [{ label: 'Stock Actual', data: productos.slice(0, 10).map(p => p.stock), backgroundColor: '#fbbf24' }] }} options={{ ...chartOptions, scales: { ...chartOptions.scales, y: { ...chartOptions.scales?.y, beginAtZero: true } } }} height={250} />
              </div>
              <div className="glass-panel rounded-xl p-6 col-span-2">
                <h3 className="text-lg font-bold mb-4 text-white">Predicción de Ventas (Próximos 6 meses)</h3>
                {prediccionChartData && <Line data={prediccionChartData} options={{ ...chartOptions, scales: { y: { beginAtZero: true, title: { display: true, text: 'Ventas (Bs.)', color: '#94a3b8' } }, x: { title: { display: true, text: 'Período', color: '#94a3b8' }, ticks: { color: '#94a3b8' } } } }} height={150} />}
                <p className="text-xs text-slate-500 mt-1">*Predicción basada en regresión lineal sobre los últimos meses</p>
              </div>
            </div>
          )}
          {section === 'reportes' && (
            <div className="glass-panel rounded-xl p-6">
              <h3 className="text-xl font-bold mb-6 text-white">Reportes Avanzados</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="glass-pill rounded-xl p-6 text-center flex flex-col">
                  <i className="fas fa-star text-4xl text-amber-400 mb-3"></i>
                  <h4 className="font-bold mb-2 text-white">Top 10 Productos</h4>
                  <p className="text-sm text-slate-400 mb-4 flex-1">Productos más vendidos con cantidad, ingresos, stock y margen de ganancia</p>
                  <div className="space-y-2 mt-auto">
                    <button onClick={() => descargarReporte('/reportes/top-productos-excel', 'top_productos')} className="w-full bg-emerald-600 text-white py-2 rounded-xl hover:bg-emerald-700 text-sm font-medium cursor-pointer no-light-override"><i className="fas fa-file-excel mr-2"></i>Exportar Excel</button>
                    <button onClick={() => descargarReporte('/reportes/top-productos-pdf', 'top_productos')} className="w-full bg-rose-600 text-white py-2 rounded-xl hover:bg-rose-700 text-sm font-medium cursor-pointer no-light-override"><i className="fas fa-file-pdf mr-2"></i>Exportar PDF</button>
                  </div>
                </div>
                <div className="glass-pill rounded-xl p-6 text-center flex flex-col">
                  <i className="fas fa-trophy text-4xl text-blue-400 mb-3"></i>
                  <h4 className="font-bold mb-2 text-white">Rendimiento de Vendedores</h4>
                  <p className="text-sm text-slate-400 mb-4 flex-1">Total ventas, monto, comisión, promedio y meta cumplida por vendedor</p>
                  <div className="space-y-2 mt-auto">
                    <button onClick={() => descargarReporte('/reportes/rendimiento-vendedores-excel', 'rendimiento_vendedores')} className="w-full bg-emerald-600 text-white py-2 rounded-xl hover:bg-emerald-700 text-sm font-medium cursor-pointer no-light-override"><i className="fas fa-file-excel mr-2"></i>Exportar Excel</button>
                    <button onClick={() => descargarReporte('/reportes/rendimiento-vendedores-pdf', 'rendimiento_vendedores')} className="w-full bg-rose-600 text-white py-2 rounded-xl hover:bg-rose-700 text-sm font-medium cursor-pointer no-light-override"><i className="fas fa-file-pdf mr-2"></i>Exportar PDF</button>
                  </div>
                </div>
                <div className="glass-pill rounded-xl p-6 text-center flex flex-col">
                  <i className="fas fa-boxes text-4xl text-orange-400 mb-3"></i>
                  <h4 className="font-bold mb-2 text-white">Inventario</h4>
                  <p className="text-sm text-slate-400 mb-4 flex-1">Estado actual del inventario con valor total, productos críticos y por categoría</p>
                  <div className="space-y-2 mt-auto">
                    <button onClick={() => descargarReporte('/reportes/inventario-excel', 'inventario')} className="w-full bg-emerald-600 text-white py-2 rounded-xl hover:bg-emerald-700 text-sm font-medium cursor-pointer no-light-override"><i className="fas fa-file-excel mr-2"></i>Exportar Excel</button>
                    <button onClick={() => descargarReporte('/reportes/inventario-pdf', 'inventario')} className="w-full bg-rose-600 text-white py-2 rounded-xl hover:bg-rose-700 text-sm font-medium cursor-pointer no-light-override"><i className="fas fa-file-pdf mr-2"></i>Exportar PDF</button>
                  </div>
                </div>
              </div>
            </div>
          )}
          {section === 'productividad' && (
            <div className="glass-panel rounded-xl p-6">
              <h3 className="text-xl font-bold mb-6 text-white">Ranking de Vendedores</h3>
              <DataTable
                columns={[
                  { header: '#', key: 'pos', sortable: false, render: (_, i) => i + 1 },
                  { header: 'Vendedor', accessor: 'nombre' },
                  { header: 'Ventas Totales', accessor: 'total', render: (v) => `Bs. ${parseFloat(v.total).toLocaleString()}` },
                  { header: 'Comisión', accessor: 'comision', render: (v) => `Bs. ${parseFloat(v.comision).toFixed(2)}` },
                  { header: 'Meta (Bs. 5000)', key: 'meta', sortable: false, render: (v) => <span className={v.total >= 5000 ? 'text-emerald-400' : 'text-rose-400'}>{v.total >= 5000 ? '✅' : '❌'} Bs. 5000</span> },
                  { header: 'Cumplimiento', accessor: 'cumplimiento', render: (v) => (
                    <div className="flex items-center space-x-2">
                      <div className="w-24 bg-white/5 rounded-full h-2"><div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${Math.min(parseFloat(v.cumplimiento), 100)}%` }}></div></div>
                      <span className="text-sm">{parseFloat(v.cumplimiento).toFixed(1)}%</span>
                    </div>
                  )},
                ]}
                data={rankingVendedores}
                pageSize={15}
                searchable={false}
                emptyMessage="No hay datos de vendedores"
              />
            </div>
          )}
          {section === 'compras-reporte' && (
            <div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="glass-panel-glow rounded-xl p-6"><div className="flex items-center justify-between"><div><p className="text-slate-400 text-xs font-mono uppercase">Total Gastado en Compras</p><p className="text-2xl font-display font-bold text-white">Bs. {(reporteCompras.total_gastado || 0).toLocaleString()}</p></div><div className="bg-orange-500/10 border border-orange-500/20 rounded-full p-3"><i className="fas fa-truck-loading text-orange-400 text-xl"></i></div></div></div>
                <div className="glass-panel-glow rounded-xl p-6"><div className="flex items-center justify-between"><div><p className="text-slate-400 text-xs font-mono uppercase">Total Compras</p><p className="text-2xl font-display font-bold text-white">{reporteCompras.compras?.length || 0}</p></div><div className="bg-blue-500/10 border border-blue-500/20 rounded-full p-3"><i className="fas fa-shopping-cart text-blue-400 text-xl"></i></div></div></div>
                <div className="glass-panel-glow rounded-xl p-6"><div className="flex items-center justify-between"><div><p className="text-slate-400 text-xs font-mono uppercase">Proveedores Activos</p><p className="text-2xl font-display font-bold text-white">{reporteCompras.top_proveedores?.length || 0}</p></div><div className="bg-emerald-500/10 border border-emerald-500/20 rounded-full p-3"><i className="fas fa-handshake text-emerald-400 text-xl"></i></div></div></div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                <div className="glass-panel rounded-xl p-6"><h3 className="text-lg font-bold mb-4 text-white">Compras por Mes</h3>{comprasChartData ? <Bar data={comprasChartData} options={chartOptions} height={200} /> : <p className="text-slate-500 text-center py-8">No hay datos de compras</p>}</div>
                <div className="glass-panel rounded-xl p-6"><h3 className="text-lg font-bold mb-4 text-white">Top 5 Proveedores (por monto)</h3>{topProveedoresData ? <Doughnut data={topProveedoresData} options={{ ...chartOptions, plugins: { ...chartOptions.plugins, legend: { position: 'bottom', labels: { color: '#94a3b8' } } } }} height={200} /> : <p className="text-slate-500 text-center py-8">No hay datos de proveedores</p>}</div>
              </div>
              <div className="glass-panel rounded-xl p-6">
                <div className="flex justify-between items-center mb-6 flex-wrap gap-2">
                  <h3 className="text-xl font-bold text-white">Historial de Compras</h3>
                  <div className="flex space-x-2">
                    <button onClick={exportarExcel} className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-emerald-700 cursor-pointer no-light-override"><i className="fas fa-file-excel mr-2"></i>Excel</button>
                    <button onClick={exportarPDF} className="bg-rose-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-rose-700 cursor-pointer no-light-override"><i className="fas fa-file-pdf mr-2"></i>PDF</button>
                  </div>
                </div>
                <DataTable
                  columns={[
                    { header: 'ID', accessor: 'id' }, { header: 'Producto', accessor: 'producto_nombre' }, { header: 'Cantidad', accessor: 'cantidad' },
                    { header: 'Total', accessor: 'total', render: (c) => `Bs. ${Number(c.total).toFixed(2)}` }, { header: 'Proveedor', accessor: 'proveedor_nombre', render: (c) => c.proveedor_nombre || 'Sin asignar' },
                    { header: 'Factura', accessor: 'factura_numero', render: (c) => c.factura_numero || 'N/A' }, { header: 'Fecha Recepción', accessor: 'fecha_recepcion', render: (c) => c.fecha_recepcion ? new Date(c.fecha_recepcion).toLocaleDateString() : 'N/A' },
                  ]}
                  data={reporteCompras.compras || []}
                  pageSize={15}
                  searchPlaceholder="Buscar compras..."
                  emptyMessage="No hay compras registradas"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default GerenteDashboard;
