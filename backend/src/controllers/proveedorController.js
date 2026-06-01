const pool = require('../config/db');

exports.listar = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM proveedores WHERE activo = 1 ORDER BY nombre');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.crear = async (req, res) => {
  try {
    const { nombre, contacto, telefono, email, direccion } = req.body;
    if (!nombre) return res.status(400).json({ error: 'Nombre requerido' });
    const [result] = await pool.query(
      'INSERT INTO proveedores (nombre, contacto, telefono, email, direccion, activo) VALUES (?, ?, ?, ?, ?, 1)',
      [nombre, contacto || '', telefono || '', email || '', direccion || '']
    );
    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Crear Proveedor', `Nuevo proveedor: ${nombre}`, req.ip]);
    res.json({ message: 'Proveedor creado', id: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.actualizar = async (req, res) => {
  try {
    const { nombre, contacto, telefono, email, direccion } = req.body;
    await pool.query('UPDATE proveedores SET nombre=?, contacto=?, telefono=?, email=?, direccion=? WHERE id=?',
      [nombre, contacto, telefono, email, direccion, req.params.id]);
    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Editar Proveedor', `Editado proveedor ID ${req.params.id}`, req.ip]);
    res.json({ message: 'Proveedor actualizado' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.eliminar = async (req, res) => {
  try {
    await pool.query('UPDATE proveedores SET activo = 0 WHERE id = ?', [req.params.id]);
    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Eliminar Proveedor', `Eliminado proveedor ID ${req.params.id}`, req.ip]);
    res.json({ message: 'Proveedor eliminado' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};
