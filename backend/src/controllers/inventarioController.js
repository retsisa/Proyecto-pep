const pool = require('../config/db');

exports.kardex = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM kardex WHERE producto_id = ? ORDER BY id ASC', [req.params.productoId]);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.movimientos = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM movimientos_inventario ORDER BY fecha DESC, hora DESC LIMIT 100');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.registrarMovimiento = async (req, res) => {
  try {
    const { producto_id, tipo, cantidad, motivo } = req.body;
    if (!producto_id || !tipo || !cantidad) return res.status(400).json({ error: 'Campos requeridos' });
    if (parseInt(cantidad) <= 0) return res.status(400).json({ error: 'La cantidad debe ser mayor a 0' });

    const [producto] = await pool.query('SELECT * FROM productos WHERE id = ?', [producto_id]);
    if (producto.length === 0) return res.status(404).json({ error: 'Producto no encontrado' });

    const stockAnterior = producto[0].stock;
    let nuevoStock = stockAnterior;

    if (tipo === 'entrada') nuevoStock = stockAnterior + cantidad;
    else if (tipo === 'salida') {
      if (cantidad > stockAnterior) return res.status(400).json({ error: 'Stock insuficiente' });
      nuevoStock = stockAnterior - cantidad;
    } else if (tipo === 'ajuste') nuevoStock = cantidad;

    await pool.query(
      'INSERT INTO movimientos_inventario (producto_id, producto_nombre, tipo, cantidad, stock_anterior, stock_nuevo, motivo, usuario, fecha, hora) VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURDATE(), CURTIME())',
      [producto_id, producto[0].nombre, tipo, cantidad, stockAnterior, nuevoStock, motivo || 'Movimiento manual', req.user.nombre]
    );

    await pool.query('UPDATE productos SET stock = ? WHERE id = ?', [nuevoStock, producto_id]);

    const [kardexRows] = await pool.query('SELECT saldo FROM kardex WHERE producto_id = ? ORDER BY id DESC LIMIT 1', [producto_id]);
    const saldoAnterior = kardexRows.length > 0 ? kardexRows[0].saldo : stockAnterior;
    const entrada = tipo === 'entrada' ? cantidad : 0;
    const salida = tipo === 'salida' ? cantidad : 0;

    await pool.query('INSERT INTO kardex (producto_id, fecha, tipo, entrada, salida, saldo, motivo, usuario) VALUES (?, CURDATE(), ?, ?, ?, ?, ?, ?)',
      [producto_id, tipo, entrada, salida, saldoAnterior + entrada - salida, motivo || `Movimiento ${tipo}`, req.user.nombre]);

    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Movimiento Inventario', `${tipo}: ${producto[0].nombre} x${cantidad}`, req.ip]);

    res.json({ message: 'Movimiento registrado', stock_nuevo: nuevoStock });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.alertas = async (req, res) => {
  try {
    const [bajos] = await pool.query('SELECT * FROM productos WHERE stock <= stock_minimo AND activo = 1');
    const [altos] = await pool.query('SELECT * FROM productos WHERE stock >= stock_maximo AND activo = 1');
    res.json({ bajos, altos });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.comprasPendientes = async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT c.*, p.nombre as proveedor_nombre FROM compras c LEFT JOIN proveedores p ON c.proveedor_id = p.id WHERE c.estado IN ('pendiente_compra', 'pendiente_recepcion') ORDER BY c.fecha_orden DESC"
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.comprasDirectasPendientes = async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT c.*, p.nombre as proveedor_nombre FROM compras c LEFT JOIN proveedores p ON c.proveedor_id = p.id WHERE c.estado = 'pendiente_compra' AND c.solicitud_id IS NULL ORDER BY c.fecha_orden DESC"
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.crearCompraDirecta = async (req, res) => {
  try {
    const { producto_id, proveedor_id, cantidad, costo_unitario } = req.body;
    if (!producto_id || !proveedor_id || !cantidad || cantidad <= 0) {
      return res.status(400).json({ error: 'Producto, proveedor y cantidad requeridos' });
    }
    const [prod] = await pool.query('SELECT * FROM productos WHERE id = ? AND activo = 1', [producto_id]);
    if (prod.length === 0) return res.status(404).json({ error: 'Producto no encontrado' });
    const [prov] = await pool.query('SELECT nombre FROM proveedores WHERE id = ?', [proveedor_id]);
    if (prov.length === 0) return res.status(404).json({ error: 'Proveedor no encontrado' });

    const costoReal = parseFloat(costo_unitario) || prod[0].costo || 0;
    const total = costoReal * parseInt(cantidad);

    const [result] = await pool.query(
      'INSERT INTO compras (producto_id, producto_nombre, cantidad, proveedor_id, proveedor_nombre, costo_unitario, total, estado, fecha_orden) VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURDATE())',
      [producto_id, prod[0].nombre, cantidad, proveedor_id, prov[0].nombre, costoReal, total, 'pendiente_compra']
    );

    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Compra Directa', `Orden directa #${result.insertId}: ${prod[0].nombre} x${cantidad} (Bs. ${costoReal} c/u)`, req.ip]);

    try {
      const { getIO } = require('../utils/socket');
      const io = getIO();
      if (io) {
        io.to('admin').emit('orden_pendiente_pago', { id: result.insertId, producto: prod[0].nombre, cantidad, proveedor: prov[0].nombre, costo_unitario: costoReal });
        io.emit('nueva_orden_pago', { id: result.insertId, producto: prod[0].nombre });
      }
    } catch {}

    res.json({ message: 'Orden de compra directa creada', id: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.comprasPagadasPendientes = async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT c.*, p.nombre as proveedor_nombre FROM compras c LEFT JOIN proveedores p ON c.proveedor_id = p.id WHERE c.estado = 'pagada' ORDER BY c.fecha_pago DESC"
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.pagarCompra = async (req, res) => {
  try {
    const { factura_numero, observaciones, proveedor_id } = req.body;
    if (!factura_numero) return res.status(400).json({ error: 'Número de factura requerido' });

    const [compra] = await pool.query('SELECT * FROM compras WHERE id = ?', [req.params.id]);
    if (compra.length === 0) return res.status(404).json({ error: 'Compra no encontrada' });

    const estadosPermitidos = ['pendiente_compra', 'pendiente_recepcion'];
    if (!estadosPermitidos.includes(compra[0].estado)) {
      return res.status(400).json({ error: `La compra ya está en estado "${compra[0].estado}"` });
    }

    let proveedorNombre = compra[0].proveedor_nombre || '';
    if (proveedor_id) {
      const [prov] = await pool.query('SELECT nombre FROM proveedores WHERE id = ?', [proveedor_id]);
      if (prov.length > 0) proveedorNombre = prov[0].nombre;
    }

    const costoReal = parseFloat(compra[0].costo_unitario) || 0;
    const total = costoReal * parseInt(compra[0].cantidad);

    await pool.query(
      'UPDATE compras SET estado = ?, factura_numero = ?, observaciones = ?, proveedor_id = ?, proveedor_nombre = ?, costo_unitario = ?, total = ?, fecha_pago = NOW() WHERE id = ?',
      ['pagada', factura_numero, observaciones || '', proveedor_id || compra[0].proveedor_id, proveedorNombre, costoReal, total, req.params.id]
    );

    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Registrar Pago', `Pago compra ID ${req.params.id} factura ${factura_numero}: Bs. ${total.toFixed(2)}`, req.ip]);

    try {
      const { getIO } = require('../utils/socket');
      const io = getIO();
      if (io) {
        io.to('almacen').emit('compra_pagada', { id: parseInt(req.params.id), producto: compra[0].producto_nombre, cantidad: compra[0].cantidad, factura: factura_numero });
        io.to('admin').emit('compra_pagada_admin', { id: parseInt(req.params.id), factura: factura_numero });
      }
    } catch {}

    res.json({ message: 'Pago registrado correctamente', compra_id: req.params.id, factura: factura_numero, total });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.confirmarRecepcion = async (req, res) => {
  try {
    const { observaciones } = req.body;

    const [compra] = await pool.query('SELECT * FROM compras WHERE id = ?', [req.params.id]);
    if (compra.length === 0) return res.status(404).json({ error: 'Compra no encontrada' });

    if (compra[0].estado !== 'pagada') {
      return res.status(400).json({ error: `La compra debe estar pagada para recibir mercadería. Estado actual: "${compra[0].estado}"` });
    }

    const cantidadComprada = parseInt(compra[0].cantidad);
    const costoNuevo = parseFloat(compra[0].costo_unitario) || 0;
    const factura = compra[0].factura_numero || '';

    const [productoAntes] = await pool.query('SELECT * FROM productos WHERE id = ?', [compra[0].producto_id]);
    const stockAnterior = productoAntes[0].stock;
    const costoAnterior = parseFloat(productoAntes[0].costo) || 0;
    const nuevoStock = stockAnterior + cantidadComprada;

    let nuevoCosto = costoAnterior;
    if (stockAnterior + cantidadComprada > 0) {
      nuevoCosto = ((costoAnterior * stockAnterior) + (costoNuevo * cantidadComprada)) / (stockAnterior + cantidadComprada);
    }

    await pool.query('UPDATE compras SET estado = ?, observaciones = ?, fecha_recepcion = NOW(), recibido_por = ? WHERE id = ?',
      ['completada', observaciones || '', req.user.nombre, req.params.id]);

    await pool.query('UPDATE productos SET stock = ?, costo = ? WHERE id = ?', [nuevoStock, nuevoCosto, compra[0].producto_id]);

    const proveedorMotivo = compra[0].proveedor_nombre ? ` (Proveedor: ${compra[0].proveedor_nombre})` : '';
    await pool.query('INSERT INTO movimientos_inventario (producto_id, producto_nombre, tipo, cantidad, stock_anterior, stock_nuevo, motivo, usuario, fecha, hora) VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURDATE(), CURTIME())',
      [compra[0].producto_id, compra[0].producto_nombre, 'entrada', cantidadComprada, stockAnterior, nuevoStock, `Recepción mercadería - Factura: ${factura}${proveedorMotivo}`, req.user.nombre]);

    const [kardexRows] = await pool.query('SELECT saldo FROM kardex WHERE producto_id = ? ORDER BY id DESC LIMIT 1', [compra[0].producto_id]);
    const saldoAnteriorKardex = kardexRows.length > 0 ? kardexRows[0].saldo : stockAnterior;
    await pool.query('INSERT INTO kardex (producto_id, fecha, tipo, entrada, salida, saldo, motivo, usuario) VALUES (?, CURDATE(), ?, ?, ?, ?, ?, ?)',
      [compra[0].producto_id, 'entrada', cantidadComprada, 0, saldoAnteriorKardex + cantidadComprada, `Recepción mercadería - Factura: ${factura}${proveedorMotivo}`, req.user.nombre]);

    if (compra[0].solicitud_id) {
      await pool.query("UPDATE solicitudes_reposicion SET estado = 'recibida', fecha_recepcion = NOW() WHERE id = ?", [compra[0].solicitud_id]);
    }

    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Recibir Mercadería Física', `Recepción compra ID ${req.params.id}: ${compra[0].producto_nombre} x${cantidadComprada} (costo prom: Bs. ${nuevoCosto.toFixed(2)})`, req.ip]);

    try {
      const { getIO } = require('../utils/socket');
      const io = getIO();
      if (io) io.to('admin').emit('mercaderia_recibida', { id: parseInt(req.params.id), producto: compra[0].producto_nombre, stock_nuevo: nuevoStock });
    } catch {}

    res.json({ message: 'Mercadería recibida — stock actualizado', producto: compra[0].producto_nombre, cantidad: cantidadComprada, stock_nuevo: nuevoStock, costo_promedio: nuevoCosto });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};
