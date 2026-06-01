const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
require('dotenv').config();

exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Usuario y contraseña requeridos' });

    const [rows] = await pool.query('SELECT * FROM usuarios WHERE username = ? OR email = ?', [username, username]);
    if (rows.length === 0) return res.status(401).json({ error: 'Credenciales inválidas' });

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Credenciales inválidas' });

    const token = jwt.sign(
      { id: user.id, username: user.username, nombre: user.nombre, rol: user.rol, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES || '24h' }
    );

    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [user.nombre, 'Inicio Sesión', `Usuario ${user.username} inició sesión`, req.ip]);

    res.json({ token, user: { id: user.id, username: user.username, nombre: user.nombre, rol: user.rol, email: user.email } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.register = async (req, res) => {
  try {
    const { nombre, email, telefono, password } = req.body;
    if (!nombre || !email || !password) return res.status(400).json({ error: 'Campos obligatorios: nombre, email, password' });

    const [existing] = await pool.query('SELECT id FROM usuarios WHERE email = ? OR username = ?', [email, email]);
    if (existing.length > 0) return res.status(400).json({ error: 'El email ya está registrado' });

    const hashed = await bcrypt.hash(password, 10);
    const username = email.split('@')[0] + Math.floor(Math.random() * 1000);

    const [result] = await pool.query(
      'INSERT INTO usuarios (username, password, nombre, email, telefono, rol, fecha_registro, activo) VALUES (?, ?, ?, ?, ?, ?, NOW(), 1)',
      [username, hashed, nombre, email, telefono || '', 'cliente']
    );

    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [nombre, 'Registro', `Nuevo cliente registrado: ${email}`, req.ip]);

    res.json({ message: 'Registro exitoso', id: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.perfil = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, username, nombre, email, telefono, rol, fecha_registro FROM usuarios WHERE id = ?', [req.user.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Usuario no encontrado' });

    const user = rows[0];
    const antiguedad = Math.floor((Date.now() - new Date(user.fecha_registro).getTime()) / (1000 * 60 * 60 * 24 * 365));

    const [config] = await pool.query("SELECT valor FROM configuracion WHERE clave = 'descuentos_antiguedad'");
    let descuento = 0;
    if (config.length > 0) {
      const d = JSON.parse(config[0].valor);
      if (antiguedad >= 5) descuento = d.año5 || 20;
      else if (antiguedad >= 3) descuento = d.año3 || 15;
      else if (antiguedad >= 1) descuento = d.año1 || 10;
    }

    res.json({ ...user, antiguedad, descuento });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.usuarios = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, username, nombre, email, telefono, rol, fecha_registro, activo FROM usuarios ORDER BY fecha_registro DESC');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.eliminarUsuario = async (req, res) => {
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

exports.solicitarResetPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email requerido' });
    const [rows] = await pool.query('SELECT id, nombre FROM usuarios WHERE email = ? AND activo = 1', [email]);
    if (rows.length === 0) return res.status(404).json({ error: 'No se encontró una cuenta con ese email' });
    const token = Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
    await pool.query('INSERT INTO configuracion (clave, valor) VALUES (?, ?) ON DUPLICATE KEY UPDATE valor = ?',
      [`reset_token_${rows[0].id}`, JSON.stringify({ token, email, expira: Date.now() + 3600000 }), JSON.stringify({ token, email, expira: Date.now() + 3600000 })]);
    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [rows[0].nombre, 'Solicitar Reset Password', `Solicitud de restablecimiento para ${email}`, req.ip]);
    res.json({ message: 'Si el email existe, recibirás instrucciones para restablecer tu contraseña', token });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { email, token, password } = req.body;
    if (!email || !token || !password) return res.status(400).json({ error: 'Todos los campos son requeridos' });
    if (password.length < 6) return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
    const [rows] = await pool.query('SELECT id, nombre FROM usuarios WHERE email = ? AND activo = 1', [email]);
    if (rows.length === 0) return res.status(404).json({ error: 'Usuario no encontrado' });
    const [config] = await pool.query("SELECT valor FROM configuracion WHERE clave = ?", [`reset_token_${rows[0].id}`]);
    if (config.length === 0) return res.status(400).json({ error: 'Token inválido o expirado' });
    const data = JSON.parse(config[0].valor);
    if (data.token !== token || data.expira < Date.now()) return res.status(400).json({ error: 'Token inválido o expirado' });
    const hashed = await bcrypt.hash(password, 10);
    await pool.query('UPDATE usuarios SET password = ? WHERE id = ?', [hashed, rows[0].id]);
    await pool.query("DELETE FROM configuracion WHERE clave = ?", [`reset_token_${rows[0].id}`]);
    await pool.query('INSERT INTO bitacora (fecha, usuario, accion, detalle, ip) VALUES (NOW(), ?, ?, ?, ?)',
      [rows[0].nombre, 'Reset Password', `Contraseña restablecida para ${email}`, req.ip]);
    res.json({ message: 'Contraseña restablecida exitosamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};
