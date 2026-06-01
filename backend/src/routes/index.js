const express = require('express');
const router = express.Router();
const { auth, authorize } = require('../middleware/auth');
const authController = require('../controllers/authController');
const productoController = require('../controllers/productoController');
const ventaController = require('../controllers/ventaController');
const usuarioController = require('../controllers/usuarioController');
const proveedorController = require('../controllers/proveedorController');
const promocionController = require('../controllers/promocionController');
const solicitudController = require('../controllers/solicitudController');
const inventarioController = require('../controllers/inventarioController');
const reporteController = require('../controllers/reporteController');
const wrap = require('../utils/wrap');
const pool = require('../config/db');
const nodemailer = require('nodemailer');

// Auth
router.post('/auth/login', authController.login);
router.post('/auth/register', authController.register);
router.get('/auth/perfil', auth, authController.perfil);
router.get('/auth/usuarios', auth, authorize('admin'), authController.usuarios);
router.delete('/auth/usuarios/:id', auth, authorize('admin'), authController.eliminarUsuario);
router.post('/auth/solicitar-reset', authController.solicitarResetPassword);
router.post('/auth/reset-password', authController.resetPassword);

// Productos
router.get('/productos', productoController.listar);
router.get('/productos/categorias', productoController.categorias);
router.get('/productos/:id', productoController.obtener);
router.post('/productos', auth, authorize('admin', 'almacen'), productoController.crear);
router.put('/productos/:id', auth, authorize('admin', 'almacen'), productoController.actualizar);
router.delete('/productos/:id', auth, authorize('admin'), productoController.eliminar);

// Ventas
router.get('/ventas', auth, ventaController.listar);
router.get('/ventas/mis-ventas', auth, authorize('vendedor'), ventaController.misVentas);
router.get('/ventas/mis-compras', auth, authorize('cliente'), ventaController.clienteCompras);
router.post('/ventas', auth, authorize('vendedor', 'admin'), ventaController.registrar);

// Usuarios (gestión admin)
router.get('/usuarios', auth, authorize('admin', 'gerente'), usuarioController.listar);
router.get('/usuarios/clientes', auth, authorize('admin', 'vendedor'), usuarioController.listarClientes);
router.post('/usuarios', auth, authorize('admin'), usuarioController.crear);
router.put('/usuarios/:id', auth, authorize('admin'), usuarioController.actualizar);
router.delete('/usuarios/:id', auth, authorize('admin'), usuarioController.eliminar);
router.put('/usuarios/:id/rol', auth, authorize('admin'), usuarioController.cambiarRol);

// Proveedores
router.get('/proveedores', proveedorController.listar);
router.post('/proveedores', auth, authorize('admin', 'almacen'), proveedorController.crear);
router.put('/proveedores/:id', auth, authorize('admin', 'almacen'), proveedorController.actualizar);
router.delete('/proveedores/:id', auth, authorize('admin'), proveedorController.eliminar);

// Promociones
router.get('/promociones', promocionController.listar);
router.get('/promociones/activas', promocionController.activas);
router.post('/promociones', auth, authorize('admin'), promocionController.crear);
router.put('/promociones/:id', auth, authorize('admin'), promocionController.actualizar);
router.put('/promociones/:id/toggle', auth, authorize('admin'), promocionController.toggle);
router.delete('/promociones/:id', auth, authorize('admin'), promocionController.eliminar);

// Solicitudes
router.get('/solicitudes', auth, authorize('admin', 'almacen'), solicitudController.listar);
router.get('/solicitudes/mias', auth, authorize('almacen'), solicitudController.mias);
router.post('/solicitudes', auth, authorize('almacen'), solicitudController.crear);
router.put('/solicitudes/:id/aprobar', auth, authorize('admin'), solicitudController.aprobar);
router.put('/solicitudes/:id/rechazar', auth, authorize('admin'), solicitudController.rechazar);

// Inventario
router.get('/inventario/kardex/:productoId', auth, inventarioController.kardex);
router.get('/inventario/movimientos', auth, inventarioController.movimientos);
router.post('/inventario/movimientos', auth, authorize('almacen', 'admin'), inventarioController.registrarMovimiento);
router.get('/inventario/alertas', auth, inventarioController.alertas);
router.get('/inventario/compras-pendientes', auth, authorize('admin', 'almacen'), inventarioController.comprasPendientes);
router.get('/inventario/compras-pagadas-pendientes', auth, authorize('admin', 'almacen'), inventarioController.comprasPagadasPendientes);
router.put('/inventario/compras/:id/pagar', auth, authorize('admin'), inventarioController.pagarCompra);
router.put('/inventario/compras/:id/recibir', auth, authorize('admin', 'almacen'), inventarioController.confirmarRecepcion);

// Compras Directas (Admin → Almacén)
router.post('/compras-directas', auth, authorize('admin'), inventarioController.crearCompraDirecta);
router.get('/compras-directas-pendientes', auth, authorize('admin', 'almacen'), inventarioController.comprasDirectasPendientes);

// Reportes
router.get('/reportes/kpis', reporteController.kpis);
router.get('/reportes/ventas-mensuales', reporteController.ventasMensuales);
router.get('/reportes/top-vendedores', reporteController.topVendedores);
router.get('/reportes/ventas-categoria', reporteController.ventasCategoria);
router.get('/reportes/productos-rentables', reporteController.productosRentables);
router.get('/reportes/ranking-vendedores', reporteController.rankingVendedores);
router.get('/reportes/prediccion', reporteController.prediccion);
router.get('/reportes/exportar-excel', auth, reporteController.exportarExcel);
router.get('/reportes/exportar-pdf', auth, reporteController.exportarPDF);

// Reporte de compras
router.get('/reportes/compras', auth, authorize('gerente', 'admin'), reporteController.reporteCompras);

// Reportes avanzados (Excel + PDF)
router.get('/reportes/top-productos-excel', auth, authorize('admin', 'gerente'), reporteController.topProductosExcel);
router.get('/reportes/top-productos-pdf', auth, authorize('admin', 'gerente'), reporteController.topProductosPDF);
router.get('/reportes/rendimiento-vendedores-excel', auth, authorize('admin', 'gerente'), reporteController.rendimientoVendedoresExcel);
router.get('/reportes/rendimiento-vendedores-pdf', auth, authorize('admin', 'gerente'), reporteController.rendimientoVendedoresPDF);
router.get('/reportes/inventario-excel', auth, authorize('admin', 'gerente'), reporteController.inventarioExcel);
router.get('/reportes/inventario-pdf', auth, authorize('admin', 'gerente'), reporteController.inventarioPDF);

// Bitácora
router.get('/bitacora', auth, authorize('admin'), reporteController.bitacora);

// Configuración
router.post('/configuracion', auth, authorize('admin'), reporteController.configuracion);
router.get('/configuracion/:clave', reporteController.obtenerConfiguracion);

// Facturas
router.get('/facturas/ultima/:tipo', auth, reporteController.ultimaFactura);

// Búsqueda global
router.get('/buscar', auth, reporteController.buscarGlobal);

// Notificaciones
router.get('/notificaciones', auth, reporteController.notificaciones);

// Pedidos
router.get('/pedidos', auth, authorize('vendedor', 'admin', 'cliente'), reporteController.pedidos);
router.post('/pedidos', auth, authorize('vendedor', 'cliente', 'admin'), reporteController.crearPedido);
router.put('/pedidos/:id/estado', auth, authorize('vendedor', 'admin'), reporteController.cambiarEstadoPedido);

// Historial de precios
router.get('/historial-precios/:productoId', auth, wrap(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM historial_precios WHERE producto_id = ? ORDER BY fecha DESC LIMIT 20', [req.params.productoId]);
  res.json(rows);
}));

// Caja
router.post('/caja/apertura', auth, authorize('vendedor', 'admin'), wrap(async (req, res) => {
  const { monto_inicial } = req.body;
  await pool.query("UPDATE configuracion SET valor = ? WHERE clave = 'caja_abierta'", [JSON.stringify({ abierta: true, monto_inicial, vendedor: req.user.nombre, apertura: new Date().toISOString(), facturas: [] })]);
  await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)', [req.user.nombre, 'Apertura Caja', `Caja abierta con Bs. ${monto_inicial}`, req.ip]);
  res.json({ message: 'Caja abierta' });
}));

router.post('/caja/cierre', auth, authorize('vendedor', 'admin'), wrap(async (req, res) => {
  const { monto_final } = req.body;
  const [config] = await pool.query("SELECT valor FROM configuracion WHERE clave = 'caja_abierta'");
  if (config.length === 0) return res.status(400).json({ error: 'No hay caja abierta' });
  const caja = JSON.parse(config[0].valor);
  await pool.query("UPDATE configuracion SET valor = ? WHERE clave = 'caja_abierta'", [JSON.stringify({ ...caja, abierta: false, monto_final, cierre: new Date().toISOString() })]);
  await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)', [req.user.nombre, 'Cierre Caja', `Caja cerrada. Final: Bs. ${monto_final}`, req.ip]);
  res.json({ message: 'Caja cerrada', caja: { ...caja, monto_final } });
}));

router.get('/caja/estado', auth, wrap(async (req, res) => {
  const [config] = await pool.query("SELECT valor FROM configuracion WHERE clave = 'caja_abierta'");
  res.json(config.length > 0 ? JSON.parse(config[0].valor) : { abierta: false });
}));

// Enviar factura por email
router.post('/enviar-factura-email', auth, wrap(async (req, res) => {
  const { email_cliente, asunto, cuerpo, pdf_base64 } = req.body;
  if (!email_cliente) return res.status(400).json({ error: 'Email del cliente requerido' });
  let transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: { user: process.env.SMTP_USER || '', pass: process.env.SMTP_PASS || '' }
  });
  await transporter.sendMail({
    from: `"Comercializadora XYZ" <${process.env.SMTP_USER || 'noreply@comercializadora.xyz'}>`,
    to: email_cliente,
    subject: asunto || 'Factura Comercializadora XYZ',
    text: cuerpo || 'Adjuntamos su factura electrónica.',
    attachments: pdf_base64 ? [{ filename: 'factura.pdf', content: Buffer.from(pdf_base64, 'base64'), encoding: 'base64' }] : []
  });
  await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)', [req.user.nombre, 'Enviar Factura', `Factura enviada a ${email_cliente}`, req.ip]);
  res.json({ message: 'Factura enviada exitosamente' });
}));

module.exports = router;
