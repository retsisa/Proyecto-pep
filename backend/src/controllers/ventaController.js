const pool = require('../config/db');

exports.listar = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM ventas ORDER BY created_at DESC');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.misVentas = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM ventas WHERE vendedor_id = ? ORDER BY created_at DESC', [req.user.id]);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.clienteCompras = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM ventas WHERE cliente_id = ? ORDER BY created_at DESC', [req.user.id]);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.registrar = async (req, res) => {
  try {
    const { productos_carrito, cliente_id, cliente_nombre, cliente_nit, descuento_porcentaje, vendedor_nombre } = req.body;
    if (!productos_carrito || productos_carrito.length === 0) return res.status(400).json({ error: 'Carrito vacío' });

    const ventasRegistradas = [];
    let totalGeneral = 0;
    let subtotalGeneral = 0;

    for (const item of productos_carrito) {
      const [producto] = await pool.query('SELECT * FROM productos WHERE id = ? AND activo = 1', [item.id]);
      if (producto.length === 0) continue;
      if (producto[0].stock < item.cantidad) {
        return res.status(400).json({ error: `Stock insuficiente para ${producto[0].nombre}` });
      }

      const subtotal = item.cantidad * producto[0].precio;
      subtotalGeneral += subtotal;
      totalGeneral += subtotal;

      await pool.query(
        'INSERT INTO ventas (producto_id, producto_nombre, cantidad, precio_unitario, subtotal, total, descuento, descuento_porcentaje, vendedor, vendedor_id, cliente, cliente_id, cliente_nit, fecha, hora) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURDATE(), CURTIME())',
        [item.id, producto[0].nombre, item.cantidad, producto[0].precio, subtotal, subtotal, 0, descuento_porcentaje || 0, vendedor_nombre || req.user.nombre, req.user.id, cliente_nombre || 'Cliente sin registrar', cliente_id || null, cliente_nit || 'No registrado']
      );

      await pool.query('UPDATE productos SET stock = stock - ? WHERE id = ?', [item.cantidad, item.id]);

      const [kardexRows] = await pool.query('SELECT saldo FROM kardex WHERE producto_id = ? ORDER BY id DESC LIMIT 1', [item.id]);
      const saldoAnterior = kardexRows.length > 0 ? kardexRows[0].saldo : producto[0].stock + item.cantidad;
      await pool.query('INSERT INTO kardex (producto_id, fecha, tipo, entrada, salida, saldo, motivo, usuario) VALUES (?, CURDATE(), ?, ?, ?, ?, ?, ?)',
        [item.id, 'salida', 0, item.cantidad, saldoAnterior - item.cantidad, `Venta - ${cliente_nombre || 'Sin registrar'}`, req.user.nombre]);

      ventasRegistradas.push({ producto: producto[0].nombre, cantidad: item.cantidad, subtotal });
    }

    const iva = subtotalGeneral * 0.13;
    const totalConIva = subtotalGeneral + iva;

    const facturaNum = `001-${String(Math.floor(Math.random() * 999)).padStart(3, '0')}`;
    await pool.query(
      'INSERT INTO facturas (tipo, numero_factura, codigo_control, cliente_nombre, cliente_nit, vendedor, productos, subtotal, iva, total, fecha, hora) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURDATE(), CURTIME())',
      ['venta', facturaNum, `CTRL-${Math.random().toString(36).substring(2, 10).toUpperCase()}`, cliente_nombre || 'Cliente sin registrar', cliente_nit || 'No registrado', vendedor_nombre || req.user.nombre, JSON.stringify(productos_carrito), subtotalGeneral, iva, totalConIva]
    );

    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Registrar Venta', `Venta registrada: Bs. ${totalConIva.toFixed(2)}`, req.ip]);

    res.json({
      message: 'Venta registrada exitosamente',
      factura: facturaNum,
      total: totalConIva,
      iva,
      subtotal: subtotalGeneral,
      ventas: ventasRegistradas
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};
