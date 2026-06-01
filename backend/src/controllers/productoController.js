const pool = require('../config/db');

exports.listar = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM productos WHERE activo = 1 ORDER BY nombre');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.obtener = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM productos WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.crear = async (req, res) => {
  try {
    const { codigo, nombre, categoria, precio, stock_minimo, stock_maximo, imagen } = req.body;
    if (!nombre || !precio) return res.status(400).json({ error: 'Nombre y precio requeridos' });
    if (parseFloat(precio) <= 0) return res.status(400).json({ error: 'El precio debe ser mayor a 0' });

    const costo = 0;
    const stock = 0;

    const [result] = await pool.query(
      'INSERT INTO productos (codigo, nombre, categoria, precio, costo, stock, stock_minimo, stock_maximo, imagen, activo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)',
      [codigo || `P${Date.now()}`, nombre, categoria || 'General', precio, costo, stock, stock_minimo || 10, stock_maximo || 100, imagen || 'https://via.placeholder.com/100']
    );

    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Crear Producto', `Nuevo producto: ${nombre} (stock=0, costo=0)`, req.ip]);

    res.json({ message: 'Producto creado', id: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.actualizar = async (req, res) => {
  try {
    const { codigo, nombre, categoria, precio, costo, stock, stock_minimo, stock_maximo, imagen } = req.body;
    const [old] = await pool.query('SELECT precio, costo FROM productos WHERE id = ?', [req.params.id]);
    if (old.length > 0 && old[0].precio !== precio) {
      await pool.query('INSERT INTO historial_precios (producto_id, precio_anterior, precio_nuevo, usuario, fecha) VALUES (?, ?, ?, ?, NOW())',
        [req.params.id, old[0].precio, precio, req.user.nombre]);
    }
    await pool.query(
      'UPDATE productos SET codigo=?, nombre=?, categoria=?, precio=?, costo=?, stock=?, stock_minimo=?, stock_maximo=?, imagen=? WHERE id=?',
      [codigo, nombre, categoria, precio, costo, stock, stock_minimo, stock_maximo, imagen, req.params.id]
    );
    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Editar Producto', `Editado producto ID ${req.params.id}: ${nombre}`, req.ip]);
    res.json({ message: 'Producto actualizado' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.eliminar = async (req, res) => {
  try {
    const [producto] = await pool.query('SELECT nombre FROM productos WHERE id = ?', [req.params.id]);
    await pool.query('UPDATE productos SET activo = 0 WHERE id = ?', [req.params.id]);
    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Eliminar Producto', `Eliminado ${producto[0]?.nombre || 'ID ' + req.params.id}`, req.ip]);
    res.json({ message: 'Producto eliminado' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.categorias = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT DISTINCT categoria FROM productos WHERE activo = 1 ORDER BY categoria');
    res.json(rows.map(r => r.categoria));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};
