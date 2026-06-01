const pool = require('../config/db');
const { getIO } = require('../utils/socket');

exports.listar = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM solicitudes_reposicion ORDER BY fecha_solicitud DESC');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.mias = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM solicitudes_reposicion WHERE solicitante = ? ORDER BY fecha_solicitud DESC', [req.user.nombre]);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.crear = async (req, res) => {
  try {
    const { producto_id, producto_nombre, cantidad, stock_actual, stock_minimo, proveedor_id, motivo, observaciones, urgencia } = req.body;
    if (!producto_id || !cantidad) return res.status(400).json({ error: 'Producto y cantidad requeridos' });

    const [result] = await pool.query(
      'INSERT INTO solicitudes_reposicion (producto_id, producto_nombre, cantidad, stock_actual, stock_minimo, proveedor_id, motivo, observaciones, urgencia, estado, solicitante, fecha_solicitud) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())',
      [producto_id, producto_nombre, cantidad, stock_actual || 0, stock_minimo || 0, proveedor_id || null, motivo || 'stock_bajo', observaciones || '', urgencia || 'media', 'pendiente', req.user.nombre]
    );

    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Crear Solicitud', `Solicitud reposición: ${producto_nombre} x${cantidad}`, req.ip]);

    try {
      const io = getIO();
      if (io) {
        io.to('admin').emit('nueva_solicitud', { id: result.insertId, producto: producto_nombre, cantidad, solicitante: req.user.nombre });
        io.emit('notificaciones_parcial', { tipo: 'nueva_solicitud', id: result.insertId, producto: producto_nombre });
      }
    } catch {}

    res.json({ message: 'Solicitud creada', id: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.aprobar = async (req, res) => {
  try {
    const { cantidad_aprobada, costo_unitario } = req.body;
    if (!cantidad_aprobada || parseInt(cantidad_aprobada) <= 0) {
      return res.status(400).json({ error: 'Cantidad a aprobar requerida' });
    }
    if (!costo_unitario || parseFloat(costo_unitario) <= 0) {
      return res.status(400).json({ error: 'Costo unitario de compra requerido' });
    }
    const costo = parseFloat(costo_unitario);
    const cantidad = parseInt(cantidad_aprobada);

    await pool.query(
      'UPDATE solicitudes_reposicion SET estado = ?, cantidad_aprobada = ?, fecha_respuesta = NOW(), responsable = ? WHERE id = ?',
      ['aprobada', cantidad, req.user.nombre, req.params.id]
    );

    const [solicitud] = await pool.query('SELECT * FROM solicitudes_reposicion WHERE id = ?', [req.params.id]);
    if (solicitud.length > 0) {
      const sol = solicitud[0];
      let proveedorNombre = null;
      if (sol.proveedor_id) {
        const [prov] = await pool.query('SELECT nombre FROM proveedores WHERE id = ?', [sol.proveedor_id]);
        if (prov.length > 0) proveedorNombre = prov[0].nombre;
      }
      await pool.query(
        'INSERT INTO compras (solicitud_id, producto_id, producto_nombre, cantidad, proveedor_id, proveedor_nombre, costo_unitario, total, estado, fecha_orden) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())',
        [req.params.id, sol.producto_id, sol.producto_nombre, cantidad, sol.proveedor_id || null, proveedorNombre, costo, costo * cantidad, 'pendiente_compra']
      );
    }

    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Aprobar Solicitud', `Aprobada solicitud ID ${req.params.id}: ${solicitud[0]?.producto_nombre} x${cantidad} a Bs. ${costo} c/u`, req.ip]);

    try {
      const io = getIO();
      if (io) {
        io.to('admin').emit('orden_pendiente_pago', { id: parseInt(req.params.id), producto: solicitud[0]?.producto_nombre, cantidad, costo_unitario: costo });
      }
    } catch {}

    res.json({ message: 'Solicitud aprobada — orden de compra generada' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.rechazar = async (req, res) => {
  try {
    const { motivo_rechazo } = req.body;
    await pool.query(
      'UPDATE solicitudes_reposicion SET estado = ?, motivo_rechazo = ?, fecha_respuesta = NOW(), responsable = ? WHERE id = ?',
      ['rechazada', motivo_rechazo || 'Sin motivo', req.user.nombre, req.params.id]
    );
    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Rechazar Solicitud', `Rechazada solicitud ID ${req.params.id}`, req.ip]);
    res.json({ message: 'Solicitud rechazada' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};
