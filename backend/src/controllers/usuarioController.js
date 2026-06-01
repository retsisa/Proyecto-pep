const bcrypt = require('bcrypt');
const pool = require('../config/db');

exports.listar = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM usuarios WHERE activo = 1 ORDER BY fecha_registro DESC');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.listarClientes = async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT id, nombre, email, telefono, fecha_registro FROM usuarios WHERE rol = 'cliente' AND activo = 1 ORDER BY nombre");
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.crear = async (req, res) => {
  try {
    const { nombre, email, telefono, rol, password } = req.body;
    if (!nombre || !email) return res.status(400).json({ error: 'Nombre y email son obligatorios' });
    if (!rol || !['vendedor', 'almacen', 'cliente'].includes(rol)) {
      return res.status(400).json({ error: 'Rol inválido. Solo se permite: vendedor, almacen, cliente' });
    }
    const [existing] = await pool.query('SELECT id FROM usuarios WHERE email = ? OR username = ?', [email, email]);
    if (existing.length > 0) return res.status(400).json({ error: 'El email ya está registrado' });

    const generatedPassword = password || Math.random().toString(36).substring(2, 10) + Math.floor(Math.random() * 1000);
    const hashed = await bcrypt.hash(generatedPassword, 10);
    const username = email.split('@')[0] + Math.floor(Math.random() * 1000);

    await pool.query(
      'INSERT INTO usuarios (username, password, nombre, email, telefono, rol, fecha_registro, activo) VALUES (?, ?, ?, ?, ?, ?, NOW(), 1)',
      [username, hashed, nombre, email, telefono || '', rol]
    );

    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Registrar Usuario', `Usuario ${nombre} (${rol}) creado por admin`, req.ip]);

    res.json({ message: 'Usuario registrado exitosamente', username, password: password ? undefined : generatedPassword });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.actualizar = async (req, res) => {
  try {
    const { nombre, email, telefono, rol, password } = req.body;
    if (!nombre || !email) return res.status(400).json({ error: 'Nombre y email son obligatorios' });

    const [user] = await pool.query('SELECT * FROM usuarios WHERE id = ?', [req.params.id]);
    if (user.length === 0) return res.status(404).json({ error: 'Usuario no encontrado' });
    if (['admin', 'gerente'].includes(user[0].rol)) return res.status(403).json({ error: 'No se puede modificar admin ni gerente' });
    if (rol && ['admin', 'gerente'].includes(rol)) return res.status(400).json({ error: 'No se puede asignar rol admin ni gerente' });

    if (password) {
      const hashed = await bcrypt.hash(password, 10);
      await pool.query('UPDATE usuarios SET nombre = ?, email = ?, telefono = ?, rol = ?, password = ? WHERE id = ?',
        [nombre, email, telefono || '', rol || user[0].rol, hashed, req.params.id]);
    } else {
      await pool.query('UPDATE usuarios SET nombre = ?, email = ?, telefono = ?, rol = ? WHERE id = ?',
        [nombre, email, telefono || '', rol || user[0].rol, req.params.id]);
    }

    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Actualizar Usuario', `Usuario ID ${req.params.id} actualizado`, req.ip]);

    res.json({ message: 'Usuario actualizado' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.eliminar = async (req, res) => {
  try {
    await pool.query('DELETE FROM usuarios WHERE id = ? AND rol = ?', [req.params.id, 'cliente']);
    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Eliminar Usuario', `Eliminado usuario ID ${req.params.id}`, req.ip]);
    res.json({ message: 'Usuario eliminado' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.cambiarRol = async (req, res) => {
  try {
    const { rol } = req.body;
    await pool.query('UPDATE usuarios SET rol = ? WHERE id = ?', [rol, req.params.id]);
    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [req.user.nombre, 'Cambiar Rol', `Cambiado rol usuario ID ${req.params.id} a ${rol}`, req.ip]);
    res.json({ message: 'Rol actualizado' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};
