const pool = require('../config/db');

exports.listar = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM promociones ORDER BY activa DESC, fecha_fin DESC');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.activas = async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM promociones WHERE activa = 1 AND fecha_fin >= CURDATE() ORDER BY fecha_fin ASC");
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.crear = async (req, res) => {
  try {
    const { titulo, descripcion, tipo, valor, productos_aplicables, todos_productos, compra_minima, cantidad_minima, fecha_inicio, fecha_fin, icono, color, stock_limitado } = req.body;
    if (!titulo || !descripcion) return res.status(400).json({ error: 'Título y descripción requeridos' });

    const [result] = await pool.query(
      'INSERT INTO promociones (titulo, descripcion, tipo, valor, productos_aplicables, todos_productos, compra_minima, cantidad_minima, fecha_inicio, fecha_fin, activa, icono, color, stock_limitado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [titulo, descripcion, tipo || 'porcentaje', valor || 0, JSON.stringify(productos_aplicables || []), todos_productos ? 1 : 0, compra_minima || 0, cantidad_minima || 1, fecha_inicio || new Date().toISOString().split('T')[0], fecha_fin || new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0], 1, icono || 'fas fa-gift', color || 'purple', stock_limitado ? 1 : 0]
    );

    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Crear Promoción', `Nueva promoción: ${titulo}`, req.ip]);

    res.json({ message: 'Promoción creada', id: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.actualizar = async (req, res) => {
  try {
    const { titulo, descripcion, tipo, valor, productos_aplicables, todos_productos, compra_minima, cantidad_minima, fecha_inicio, fecha_fin, activa, icono, color, stock_limitado } = req.body;
    await pool.query(
      'UPDATE promociones SET titulo=?, descripcion=?, tipo=?, valor=?, productos_aplicables=?, todos_productos=?, compra_minima=?, cantidad_minima=?, fecha_inicio=?, fecha_fin=?, activa=?, icono=?, color=?, stock_limitado=? WHERE id=?',
      [titulo, descripcion, tipo, valor, JSON.stringify(productos_aplicables || []), todos_productos ? 1 : 0, compra_minima, cantidad_minima, fecha_inicio, fecha_fin, activa ? 1 : 0, icono, color, stock_limitado ? 1 : 0, req.params.id]
    );
    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Editar Promoción', `Editada promoción ID ${req.params.id}`, req.ip]);
    res.json({ message: 'Promoción actualizada' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.toggle = async (req, res) => {
  try {
    const [promo] = await pool.query('SELECT activa FROM promociones WHERE id = ?', [req.params.id]);
    if (promo.length === 0) return res.status(404).json({ error: 'Promoción no encontrada' });
    const nueva = promo[0].activa ? 0 : 1;
    await pool.query('UPDATE promociones SET activa = ? WHERE id = ?', [nueva, req.params.id]);
    res.json({ message: `Promoción ${nueva ? 'activada' : 'desactivada'}`, activa: !!nueva });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.eliminar = async (req, res) => {
  try {
    await pool.query('DELETE FROM promociones WHERE id = ?', [req.params.id]);
    res.json({ message: 'Promoción eliminada' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};
