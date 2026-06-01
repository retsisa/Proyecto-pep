const pool = require('../config/db');
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const { getIO } = require('../utils/socket');

exports.kpis = async (req, res) => {
  try {
    const [ventas] = await pool.query('SELECT COUNT(*) as total_ventas, COALESCE(SUM(total),0) as total FROM ventas');
    const [totales] = await pool.query('SELECT COALESCE(SUM(m.cantidad * p.precio),0) as ingresos, COALESCE(SUM(m.cantidad * p.costo),0) as costos FROM movimientos_inventario m JOIN productos p ON m.producto_id = p.id WHERE m.tipo = ?', ['salida']);
    const [productosRows] = await pool.query('SELECT COUNT(*) as total FROM productos WHERE activo = 1');
    const [usuariosRows] = await pool.query("SELECT COUNT(*) as total FROM usuarios WHERE activo = 1 AND rol = 'cliente'");
    const [stockBajo] = await pool.query('SELECT COUNT(*) as total FROM productos WHERE stock <= stock_minimo AND activo = 1');
    const [ventasMes] = await pool.query("SELECT COALESCE(SUM(total),0) as total FROM ventas WHERE MONTH(fecha) = MONTH(CURDATE()) AND YEAR(fecha) = YEAR(CURDATE())");
    const [ventasMesAnt] = await pool.query("SELECT COALESCE(SUM(total),0) as total FROM ventas WHERE MONTH(fecha) = MONTH(CURDATE() - INTERVAL 1 MONTH) AND YEAR(fecha) = YEAR(CURDATE() - INTERVAL 1 MONTH)");

    const ingresos = totales[0].ingresos || 0;
    const costos = totales[0].costos || 0;
    const margen = ingresos > 0 ? ((ingresos - costos) / ingresos * 100).toFixed(1) : 0;

    const ticketPromedio = ventas[0].total_ventas > 0 ? ventas[0].total / ventas[0].total_ventas : 0;
    const variacion = ventasMesAnt[0].total > 0 ? ((ventasMes[0].total - ventasMesAnt[0].total) / ventasMesAnt[0].total * 100).toFixed(1) : 0;

    res.json({
      ventas_totales: ventas[0].total,
      total_ventas_count: ventas[0].total_ventas,
      ingresos, costos, margen: parseFloat(margen),
      total_productos: productosRows[0].total,
      total_usuarios: usuariosRows[0].total,
      stock_bajo: stockBajo[0].total,
      ventas_mes: ventasMes[0].total,
      variacion_mensual: parseFloat(variacion),
      ticket_promedio: ticketPromedio
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.ventasMensuales = async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT DATE_FORMAT(fecha, '%Y-%m') as mes, SUM(total) as total, COUNT(*) as cantidad FROM ventas GROUP BY mes ORDER BY mes");
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.topVendedores = async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT vendedor, COUNT(*) as ventas, SUM(total) as total FROM ventas GROUP BY vendedor ORDER BY total DESC LIMIT 10");
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.ventasCategoria = async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT p.categoria, COUNT(*) as cantidad, SUM(v.total) as total FROM ventas v JOIN productos p ON v.producto_id = p.id GROUP BY p.categoria ORDER BY total DESC");
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.productosRentables = async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT v.producto_nombre as nombre, SUM(v.cantidad) as unidades, SUM(v.subtotal) as ingresos, SUM(v.cantidad * p.costo) as costo FROM ventas v JOIN productos p ON v.producto_id = p.id GROUP BY v.producto_id ORDER BY (SUM(v.subtotal) - SUM(v.cantidad * p.costo)) DESC LIMIT 10");
    res.json(rows.map(r => ({ ...r, ganancia: r.ingresos - r.costo, margen: r.ingresos > 0 ? ((r.ingresos - r.costo) / r.ingresos * 100).toFixed(1) : 0 })));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.rankingVendedores = async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT vendedor as nombre, COUNT(*) as ventas, SUM(total) as total FROM ventas GROUP BY vendedor ORDER BY total DESC");
    let comisionPct = 5;
    try {
      const [cfg] = await pool.query("SELECT valor FROM configuracion WHERE clave = 'comision_vendedor'");
      if (cfg.length > 0) {
        const c = JSON.parse(cfg[0].valor);
        if (c.porcentaje) comisionPct = parseFloat(c.porcentaje);
      }
    } catch {}
    res.json(rows.map(r => ({
      ...r,
      comision: r.total * (comisionPct / 100),
      cumplimiento: (r.total / 5000) * 100,
      meta: 5000,
      promedio_venta: r.ventas > 0 ? r.total / r.ventas : 0
    })));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.prediccion = async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT DATE_FORMAT(fecha, '%Y-%m') as mes, SUM(total) as ventas FROM ventas GROUP BY mes ORDER BY mes");
    const datos = rows.map((r, i) => ({ mes: r.mes, ventas: r.ventas, x: i }));
    const n = datos.length;
    if (n < 2) {
      const fallbackValue = rows.length > 0 ? rows[0].ventas : 0;
      return res.json({ historico: rows, prediccion: Array(6).fill(fallbackValue), etiquetas_prediccion: Array(6).fill('-') });
    }
    const sumX = datos.reduce((a, d) => a + d.x, 0);
    const sumY = datos.reduce((a, d) => a + d.ventas, 0);
    const sumXY = datos.reduce((a, d) => a + d.x * d.ventas, 0);
    const sumX2 = datos.reduce((a, d) => a + d.x * d.x, 0);
    const m = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const b = (sumY - m * sumX) / n;

    const prediccion = [];
    for (let i = 0; i < 6; i++) {
      prediccion.push(Math.max(0, m * (n + i) + b));
    }

    const ultimoMes = rows[rows.length - 1]?.mes || new Date().toISOString().slice(0, 7);
    let [year, month] = ultimoMes.split('-').map(Number);
    const etiquetas = [];
    for (let i = 0; i < 6; i++) {
      month++;
      if (month > 12) { month = 1; year++; }
      etiquetas.push(`${year}-${String(month).padStart(2, '0')}`);
    }

    res.json({ historico: rows, prediccion, etiquetas_prediccion: etiquetas });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.exportarExcel = async (req, res) => {
  try {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Reporte Ventas');

    const [ventas] = await pool.query('SELECT * FROM ventas ORDER BY created_at DESC LIMIT 1000');

    sheet.columns = [
      { header: 'ID', key: 'id', width: 10 },
      { header: 'Producto', key: 'producto_nombre', width: 30 },
      { header: 'Cantidad', key: 'cantidad', width: 10 },
      { header: 'Precio Unit.', key: 'precio_unitario', width: 15 },
      { header: 'Subtotal', key: 'subtotal', width: 15 },
      { header: 'Total', key: 'total', width: 15 },
      { header: 'Vendedor', key: 'vendedor', width: 20 },
      { header: 'Cliente', key: 'cliente', width: 20 },
      { header: 'Fecha', key: 'fecha', width: 15 }
    ];

    ventas.forEach(v => sheet.addRow(v));
    sheet.getRow(1).font = { bold: true };

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=reporte_ventas_${new Date().toISOString().split('T')[0]}.xlsx`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.exportarPDF = async (req, res) => {
  try {
    const [ventas] = await pool.query('SELECT * FROM ventas ORDER BY created_at DESC LIMIT 50');
    const [kpis] = await pool.query('SELECT COALESCE(SUM(total),0) as total FROM ventas');

    const doc = new PDFDocument({ margin: 30, size: 'A4' });
    const chunks = [];

    // Acumular PDF en buffer (sin pipe directo a response)
    doc.on('data', chunk => chunks.push(chunk));

    doc.fontSize(20).font('Helvetica-Bold').text('Comercializadora XYZ', { align: 'center' });
    doc.fontSize(12).font('Helvetica').text('Reporte de Ventas', { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).text(`Generado: ${new Date().toLocaleString()}`, { align: 'right' });
    const totalVentas = (kpis.length > 0 && kpis[0].total != null) ? kpis[0].total : 0;
    doc.text(`Ventas Totales: Bs. ${Number(totalVentas).toFixed(2)}`, { align: 'right' });
    doc.moveDown();

    const tableTop = doc.y;
    const headers = ['Producto', 'Cant.', 'Total', 'Vendedor', 'Fecha'];
    const colWidths = [80, 30, 50, 60, 60];
    let y = tableTop;

    doc.font('Helvetica-Bold').fontSize(9);
    headers.forEach((h, i) => {
      doc.text(h, 30 + colWidths.slice(0, i).reduce((a, w) => a + w, 0), y, { width: colWidths[i], align: i === 2 ? 'right' : 'left' });
    });
    y += 15;

    doc.font('Helvetica').fontSize(8);
    ventas.forEach(v => {
      if (y > 750) { doc.addPage(); y = 30; }
      const row = [v.producto_nombre || '', String(v.cantidad || 0), `Bs. ${Number(v.total || 0).toFixed(2)}`, v.vendedor || '', v.fecha || ''];
      row.forEach((cell, i) => {
        doc.text(cell, 30 + colWidths.slice(0, i).reduce((a, w) => a + w, 0), y, { width: colWidths[i], align: i === 2 ? 'right' : 'left' });
      });
      y += 12;
    });

    doc.end();

    // Esperar a que el PDF termine de generarse completamente en memoria
    await new Promise((resolve, reject) => {
      doc.on('end', resolve);
      doc.on('error', reject);
    });

    // Enviar el PDF al cliente solo cuando esté completo
    const pdfBuffer = Buffer.concat(chunks);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=reporte_ventas_${new Date().toISOString().split('T')[0]}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    // Solo responde con JSON si no se enviaron headers (PDF no empezó a enviarse)
    if (!res.headersSent) {
      console.error(error);
      res.status(500).json({ error: 'Error al generar PDF' });
    } else {
      console.error('Error en PDF después de headers enviados:', error.message);
    }
  }
};

exports.bitacora = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM bitacora ORDER BY fecha DESC LIMIT 200');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.configuracion = async (req, res) => {
  try {
    const { clave, valor } = req.body;
    await pool.query('INSERT INTO configuracion (clave, valor) VALUES (?, ?) ON DUPLICATE KEY UPDATE valor = ?', [clave, JSON.stringify(valor), JSON.stringify(valor)]);
    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Configuración', `Actualizada configuración: ${clave}`, req.ip]);
    res.json({ message: 'Configuración guardada' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.obtenerConfiguracion = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM configuracion WHERE clave = ?', [req.params.clave]);
    res.json(rows.length > 0 ? JSON.parse(rows[0].valor) : {});
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.ultimaFactura = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM facturas WHERE tipo = ? ORDER BY id DESC LIMIT 1', [req.params.tipo || 'venta']);
    res.json(rows[0] || null);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.buscarGlobal = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 2) return res.json({ productos: [], clientes: [], ventas: [] });
    const term = `%${q}%`;
    const [productos] = await pool.query('SELECT id, nombre, categoria, precio, stock, imagen FROM productos WHERE activo = 1 AND (nombre LIKE ? OR codigo LIKE ? OR categoria LIKE ?) LIMIT 10', [term, term, term]);
    const [clientes] = await pool.query("SELECT id, nombre, email, telefono FROM usuarios WHERE activo = 1 AND rol = 'cliente' AND (nombre LIKE ? OR email LIKE ?) LIMIT 10", [term, term]);
    const [ventas] = await pool.query('SELECT id, producto_nombre, cantidad, total, vendedor, fecha FROM ventas WHERE producto_nombre LIKE ? OR vendedor LIKE ? OR cliente LIKE ? LIMIT 10', [term, term, term]);
    res.json({ productos, clientes, ventas });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.notificaciones = async (req, res) => {
  try {
    const [solicitudesPendientes] = await pool.query("SELECT COUNT(*) as total FROM solicitudes_reposicion WHERE estado = 'pendiente'");
    const [stockBajo] = await pool.query('SELECT COUNT(*) as total FROM productos WHERE stock <= stock_minimo AND activo = 1');
    const [solicitudes] = await pool.query("SELECT id, producto_nombre, solicitante, urgencia, fecha_solicitud FROM solicitudes_reposicion WHERE estado = 'pendiente' ORDER BY fecha_solicitud DESC LIMIT 5");
    const [bajoDetalle] = await pool.query('SELECT id, nombre, stock, stock_minimo FROM productos WHERE stock <= stock_minimo AND activo = 1 ORDER BY stock ASC LIMIT 5');
    res.json({
      total: solicitudesPendientes[0].total + stockBajo[0].total,
      solicitudes_pendientes: solicitudesPendientes[0].total,
      stock_bajo: stockBajo[0].total,
      solicitudes,
      productos_bajos: bajoDetalle
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.pedidos = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM pedidos ORDER BY created_at DESC');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.crearPedido = async (req, res) => {
  try {
    const { cliente_id, cliente_nombre, productos, subtotal, iva, total } = req.body;
    if (!cliente_id || !productos || productos.length === 0) return res.status(400).json({ error: 'Datos incompletos' });

    const [result] = await pool.query(
      'INSERT INTO pedidos (cliente_id, cliente_nombre, productos, subtotal, iva, total, estado, fecha, hora) VALUES (?, ?, ?, ?, ?, ?, ?, CURDATE(), CURTIME())',
      [cliente_id, cliente_nombre, JSON.stringify(productos), subtotal, iva, total, 'pendiente']
    );

    for (const item of productos) {
      await pool.query('UPDATE productos SET stock = stock - ? WHERE id = ?', [item.cantidad, item.id]);
    }

    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Crear Pedido', `Pedido #${result.insertId} - ${cliente_nombre}: Bs. ${total}`, req.ip]);

    try { const io = getIO(); if (io) io.emit('pedido_creado', { id: result.insertId, cliente_nombre, total }); } catch {}

    res.json({ message: 'Pedido creado', id: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.cambiarEstadoPedido = async (req, res) => {
  try {
    const { estado } = req.body;
    const estadosValidos = ['pendiente', 'aprobado', 'despachado', 'entregado', 'cancelado', 'completado'];
    if (!estado || !estadosValidos.includes(estado)) return res.status(400).json({ error: 'Estado no válido' });

    await pool.query('UPDATE pedidos SET estado = ? WHERE id = ?', [estado, req.params.id]);

    try {
      const [pedido] = await pool.query('SELECT cliente_id FROM pedidos WHERE id = ?', [req.params.id]);
      const io = getIO();
      if (io && pedido.length > 0) {
        io.to(`user_${pedido[0].cliente_id}`).emit('pedido_actualizado', { pedido_id: parseInt(req.params.id), estado });
        io.emit('pedido_estado_cambiado', { pedido_id: parseInt(req.params.id), estado });
      }
    } catch {}

    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Cambiar Estado Pedido', `Pedido #${req.params.id} → ${estado}`, req.ip]);

    res.json({ message: `Pedido #${req.params.id} actualizado a ${estado}` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.reporteCompras = async (req, res) => {
  try {
    const [compras] = await pool.query(
      `SELECT c.id, c.producto_nombre, c.cantidad, c.total, c.proveedor_nombre, c.factura_numero,
              c.fecha_recepcion, c.recibido_por, c.estado
       FROM compras c
       WHERE c.estado = 'completada'
       ORDER BY c.fecha_recepcion DESC`
    );

    const [totalGastado] = await pool.query("SELECT COALESCE(SUM(total),0) as total FROM compras WHERE estado = 'completada'");
    const [comprasPorMes] = await pool.query(
      "SELECT DATE_FORMAT(fecha_recepcion, '%Y-%m') as mes, COUNT(*) as cantidad, COALESCE(SUM(total),0) as total FROM compras WHERE estado = 'completada' AND fecha_recepcion IS NOT NULL GROUP BY mes ORDER BY mes"
    );
    const [topProveedores] = await pool.query(
      "SELECT proveedor_nombre, COUNT(*) as compras, COALESCE(SUM(total),0) as total FROM compras WHERE estado = 'completada' AND proveedor_nombre IS NOT NULL GROUP BY proveedor_nombre ORDER BY total DESC LIMIT 5"
    );

    res.json({
      compras,
      total_gastado: totalGastado[0].total,
      compras_por_mes: comprasPorMes,
      top_proveedores: topProveedores
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

// ============ REPORTES AVANZADOS (EXCEL + PDF) ============

function getTimestamp() {
  const now = new Date();
  const d = now.toISOString().split('T')[0];
  const t = now.toTimeString().split(' ')[0].replace(/:/g, '');
  return `${d}_${t}`;
}

// --- Reporte 1: Top Productos ---
exports.topProductosExcel = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT v.producto_nombre as producto, SUM(v.cantidad) as cantidad_vendida,
              SUM(v.subtotal) as ingreso_total, p.stock as stock_actual,
              ROUND(((SUM(v.subtotal) - SUM(v.cantidad * p.costo)) / NULLIF(SUM(v.subtotal), 0)) * 100, 1) as margen_ganancia
       FROM ventas v JOIN productos p ON v.producto_id = p.id
       GROUP BY v.producto_id ORDER BY cantidad_vendida DESC LIMIT 10`
    );

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Top Productos');
    ws.columns = [
      { header: 'Producto', key: 'producto', width: 30 },
      { header: 'Cantidad Vendida', key: 'cantidad_vendida', width: 18 },
      { header: 'Ingreso Total (Bs.)', key: 'ingreso_total', width: 20 },
      { header: 'Stock Actual', key: 'stock_actual', width: 15 },
      { header: 'Margen de Ganancia (%)', key: 'margen_ganancia', width: 22 },
    ];
    rows.forEach(r => {
      const row = ws.addRow(r);
      row.getCell('ingreso_total').numFmt = '"Bs." #,##0.00';
      row.getCell('margen_ganancia').numFmt = '0.0"%"';
    });
    ws.getRow(1).font = { bold: true };
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF6366F1' } };
    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    const ts = getTimestamp();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=top_productos_${ts}.xlsx`);
    await wb.xlsx.write(res);
    res.end();
  } catch (e) { console.error(e); res.status(500).json({ error: 'Error' }); }
};

exports.topProductosPDF = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT v.producto_nombre as producto, SUM(v.cantidad) as cantidad_vendida,
              SUM(v.subtotal) as ingreso_total, p.stock as stock_actual,
              ROUND(((SUM(v.subtotal) - SUM(v.cantidad * p.costo)) / NULLIF(SUM(v.subtotal), 0)) * 100, 1) as margen_ganancia
       FROM ventas v JOIN productos p ON v.producto_id = p.id
       GROUP BY v.producto_id ORDER BY cantidad_vendida DESC LIMIT 10`
    );

    const doc = new PDFDocument({ margin: 30, size: 'A4' });
    const chunks = [];
    doc.on('data', c => chunks.push(c));
    doc.fontSize(18).font('Helvetica-Bold').text('Comercializadora XYZ', { align: 'center' });
    doc.fontSize(14).text('Top 10 Productos', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(9).font('Helvetica').text(`Generado: ${new Date().toLocaleString()}`, { align: 'right' });
    doc.moveDown();

    const headers = ['Producto', 'Cant. Vendida', 'Ingreso (Bs.)', 'Stock', 'Margen'];
    const widths = [100, 65, 80, 45, 60];
    let y = doc.y;
    doc.font('Helvetica-Bold').fontSize(8);
    headers.forEach((h, i) => doc.text(h, 30 + widths.slice(0, i).reduce((a, w) => a + w, 0), y, { width: widths[i] }));
    y += 14;
    doc.font('Helvetica').fontSize(8);
    rows.forEach(r => {
      if (y > 740) { doc.addPage(); y = 30; }
      const row = [r.producto || '', String(r.cantidad_vendida || 0), `Bs. ${Number(r.ingreso_total || 0).toFixed(2)}`, String(r.stock_actual || 0), `${r.margen_ganancia || 0}%`];
      row.forEach((c, i) => doc.text(c, 30 + widths.slice(0, i).reduce((a, w) => a + w, 0), y, { width: widths[i] }));
      y += 12;
    });

    doc.end();
    await new Promise(r => doc.on('end', r));
    const ts = getTimestamp();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=top_productos_${ts}.pdf`);
    res.send(Buffer.concat(chunks));
  } catch (e) { console.error(e); if (!res.headersSent) res.status(500).json({ error: 'Error' }); }
};

// --- Reporte 2: Rendimiento de Vendedores ---
exports.rendimientoVendedoresExcel = async (req, res) => {
  try {
    let comisionPct = 5;
    try {
      const [cfg] = await pool.query("SELECT valor FROM configuracion WHERE clave = 'comision_vendedor'");
      if (cfg.length > 0) { const c = JSON.parse(cfg[0].valor); if (c.porcentaje) comisionPct = parseFloat(c.porcentaje); }
    } catch {}

    const [rows] = await pool.query(
      `SELECT vendedor, COUNT(*) as total_ventas, SUM(total) as monto_vendido,
              ROUND(SUM(total) / NULLIF(COUNT(*), 0), 2) as promedio_venta
       FROM ventas GROUP BY vendedor ORDER BY monto_vendido DESC`
    );

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Rendimiento Vendedores');
    ws.columns = [
      { header: 'Vendedor', key: 'vendedor', width: 25 },
      { header: 'Total Ventas (#)', key: 'total_ventas', width: 18 },
      { header: 'Monto Vendido (Bs.)', key: 'monto_vendido', width: 22 },
      { header: 'Comisión (Bs.)', key: 'comision', width: 18 },
      { header: 'Promedio Venta (Bs.)', key: 'promedio_venta', width: 20 },
      { header: 'Meta Cumplida', key: 'meta_cumplida', width: 16 },
    ];
    rows.forEach(r => {
      const comision = r.monto_vendido * (comisionPct / 100);
      const meta = r.monto_vendido >= 5000;
      const row = ws.addRow({
        ...r, comision, meta_cumplida: meta ? 'Sí' : 'No'
      });
      row.getCell('monto_vendido').numFmt = '"Bs." #,##0.00';
      row.getCell('comision').numFmt = '"Bs." #,##0.00';
      row.getCell('promedio_venta').numFmt = '"Bs." #,##0.00';
      if (meta) {
        row.eachCell(c => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } }; });
      }
    });
    ws.getRow(1).font = { bold: true };
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF10B981' } };
    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    const ts = getTimestamp();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=rendimiento_vendedores_${ts}.xlsx`);
    await wb.xlsx.write(res);
    res.end();
  } catch (e) { console.error(e); res.status(500).json({ error: 'Error' }); }
};

exports.rendimientoVendedoresPDF = async (req, res) => {
  try {
    let comisionPct = 5;
    try {
      const [cfg] = await pool.query("SELECT valor FROM configuracion WHERE clave = 'comision_vendedor'");
      if (cfg.length > 0) { const c = JSON.parse(cfg[0].valor); if (c.porcentaje) comisionPct = parseFloat(c.porcentaje); }
    } catch {}

    const [rows] = await pool.query(
      `SELECT vendedor, COUNT(*) as total_ventas, SUM(total) as monto_vendido,
              ROUND(SUM(total) / NULLIF(COUNT(*), 0), 2) as promedio_venta
       FROM ventas GROUP BY vendedor ORDER BY monto_vendido DESC`
    );

    const doc = new PDFDocument({ margin: 30, size: 'A4' });
    const chunks = [];
    doc.on('data', c => chunks.push(c));
    doc.fontSize(18).font('Helvetica-Bold').text('Comercializadora XYZ', { align: 'center' });
    doc.fontSize(14).text('Rendimiento de Vendedores', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(9).font('Helvetica').text(`Generado: ${new Date().toLocaleString()}`, { align: 'right' });
    doc.fontSize(9).text(`Comisión: ${comisionPct}%`, { align: 'right' });
    doc.moveDown();

    const headers = ['Vendedor', 'Ventas', 'Monto (Bs.)', 'Comisión', 'Promedio', 'Meta'];
    const widths = [75, 40, 65, 55, 50, 55];
    let y = doc.y;
    doc.font('Helvetica-Bold').fontSize(7);
    headers.forEach((h, i) => doc.text(h, 30 + widths.slice(0, i).reduce((a, w) => a + w, 0), y, { width: widths[i] }));
    y += 14;
    doc.font('Helvetica').fontSize(7);
    const totalVentas = rows.reduce((s, r) => s + Number(r.total_ventas), 0);
    const totalMonto = rows.reduce((s, r) => s + Number(r.monto_vendido), 0);
    rows.forEach(r => {
      if (y > 740) { doc.addPage(); y = 30; }
      const comision = Number(r.monto_vendido) * (comisionPct / 100);
      const meta = Number(r.monto_vendido) >= 5000 ? 'Sí' : 'No';
      const row = [r.vendedor, String(r.total_ventas), `Bs. ${Number(r.monto_vendido).toFixed(2)}`, `Bs. ${comision.toFixed(2)}`, `Bs. ${Number(r.promedio_venta).toFixed(2)}`, meta];
      row.forEach((c, i) => doc.text(c, 30 + widths.slice(0, i).reduce((a, w) => a + w, 0), y, { width: widths[i] }));
      y += 12;
    });
    y += 10;
    doc.font('Helvetica-Bold').fontSize(8);
    doc.text(`Total Ventas: ${totalVentas} | Monto Total: Bs. ${totalMonto.toFixed(2)} | Vendedores: ${rows.length}`, 30, y);
    if (rows.length > 0) doc.text(`Vendedor Estrella: ${rows[0].vendedor} (Bs. ${Number(rows[0].monto_vendido).toFixed(2)})`, 30, y + 14);

    doc.end();
    await new Promise(r => doc.on('end', r));
    const ts = getTimestamp();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=rendimiento_vendedores_${ts}.pdf`);
    res.send(Buffer.concat(chunks));
  } catch (e) { console.error(e); if (!res.headersSent) res.status(500).json({ error: 'Error' }); }
};

// --- Reporte 3: Inventario ---
exports.inventarioExcel = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT nombre as producto, categoria, stock as stock_actual, stock_minimo, stock_maximo,
              (stock * costo) as valor_inventario
       FROM productos WHERE activo = 1 ORDER BY categoria, stock ASC`
    );
    const valorTotal = rows.reduce((s, r) => s + (Number(r.valor_inventario) || 0), 0);

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Inventario');
    ws.columns = [
      { header: 'Producto', key: 'producto', width: 28 },
      { header: 'Categoría', key: 'categoria', width: 18 },
      { header: 'Stock Actual', key: 'stock_actual', width: 15 },
      { header: 'Stock Mínimo', key: 'stock_minimo', width: 15 },
      { header: 'Stock Máximo', key: 'stock_maximo', width: 15 },
      { header: 'Estado', key: 'estado', width: 15 },
      { header: 'Valor Inventario (Bs.)', key: 'valor_inventario', width: 22 },
    ];
    rows.forEach(r => {
      let estado = 'Normal';
      if (r.stock_actual > r.stock_maximo) estado = 'Exceso';
      else if (r.stock_actual < r.stock_minimo * 0.5) estado = 'Crítico';
      else if (r.stock_actual < r.stock_minimo) estado = 'Bajo';
      const row = ws.addRow({ ...r, estado, valor_inventario: Number(r.valor_inventario) || 0 });
      row.getCell('valor_inventario').numFmt = '"Bs." #,##0.00';
      if (estado === 'Crítico') row.eachCell(c => { c.font = { color: { argb: 'FF991B1B' }, bold: true }; });
      else if (estado === 'Bajo') row.eachCell(c => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } }; });
    });
    ws.addRow({});
    const totalRow = ws.addRow({ producto: 'VALOR TOTAL DEL INVENTARIO', valor_inventario: valorTotal });
    totalRow.font = { bold: true };
    totalRow.getCell('valor_inventario').numFmt = '"Bs." #,##0.00';
    ws.getRow(1).font = { bold: true };
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF59E0B' } };
    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ws.autoFilter = 'A1:G1';

    const ts = getTimestamp();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=inventario_${ts}.xlsx`);
    await wb.xlsx.write(res);
    res.end();
  } catch (e) { console.error(e); res.status(500).json({ error: 'Error' }); }
};

exports.inventarioPDF = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT nombre as producto, categoria, stock as stock_actual, stock_minimo, stock_maximo,
              (stock * costo) as valor_inventario
       FROM productos WHERE activo = 1 ORDER BY categoria, stock ASC`
    );
    const valorTotal = rows.reduce((s, r) => s + (Number(r.valor_inventario) || 0), 0);

    const doc = new PDFDocument({ margin: 25, size: 'A4' });
    const chunks = [];
    doc.on('data', c => chunks.push(c));
    doc.fontSize(18).font('Helvetica-Bold').text('Comercializadora XYZ', { align: 'center' });
    doc.fontSize(14).text('Reporte de Inventario', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(9).font('Helvetica').text(`Generado: ${new Date().toLocaleString()}`, { align: 'right' });
    doc.fontSize(9).text(`Valor Total: Bs. ${valorTotal.toFixed(2)}`, { align: 'right' });
    doc.moveDown();

    const criticos = rows.filter(r => r.stock_actual < r.stock_minimo * 0.5);
    if (criticos.length > 0) {
      doc.fontSize(10).font('Helvetica-Bold').fillColor('red').text('PRODUCTOS CRÍTICOS', { underline: true });
      doc.moveDown(0.3);
      criticos.forEach(p => {
        doc.fontSize(8).font('Helvetica').fillColor('red').text(`${p.producto} - Stock: ${p.stock_actual} (Mín: ${p.stock_minimo})`);
      });
      doc.moveDown();
    }

    const headers = ['Producto', 'Cat.', 'Stock', 'Mín', 'Máx', 'Estado', 'Valor (Bs.)'];
    const widths = [75, 45, 35, 30, 30, 40, 55];
    let y = doc.y;
    doc.font('Helvetica-Bold').fontSize(7).fillColor('black');
    headers.forEach((h, i) => doc.text(h, 25 + widths.slice(0, i).reduce((a, w) => a + w, 0), y, { width: widths[i] }));
    y += 14;
    doc.font('Helvetica').fontSize(7);
    rows.forEach(r => {
      if (y > 740) { doc.addPage(); y = 30; }
      let estado = 'Normal';
      if (r.stock_actual > r.stock_maximo) estado = 'Exceso';
      else if (r.stock_actual < r.stock_minimo * 0.5) estado = 'Crítico';
      else if (r.stock_actual < r.stock_minimo) estado = 'Bajo';
      const color = estado === 'Crítico' ? 'red' : estado === 'Bajo' ? 'orange' : 'black';
      doc.fillColor(color);
      const row = [r.producto, r.categoria || '', String(r.stock_actual), String(r.stock_minimo), String(r.stock_maximo), estado, `Bs. ${Number(r.valor_inventario || 0).toFixed(2)}`];
      row.forEach((c, i) => doc.text(c, 25 + widths.slice(0, i).reduce((a, w) => a + w, 0), y, { width: widths[i] }));
      y += 11;
    });

    doc.end();
    await new Promise(r => doc.on('end', r));
    const ts = getTimestamp();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=inventario_${ts}.pdf`);
    res.send(Buffer.concat(chunks));
  } catch (e) { console.error(e); if (!res.headersSent) res.status(500).json({ error: 'Error' }); }
};
