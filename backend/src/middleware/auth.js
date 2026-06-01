const jwt = require('jsonwebtoken');
require('dotenv').config();
const logger = require('../utils/logger');

const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    logger.fromRequest('WARN', 'Token requerido - acceso denegado', req, {
      tipo: 'Error de Autenticación',
    });
    return res.status(401).json({ error: 'Token requerido' });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    const reason = err.name === 'TokenExpiredError' ? 'Token expirado' : err.name === 'JsonWebTokenError' ? 'Token malformado' : err.message;
    logger.fromRequest('WARN', `Autenticación fallida: ${reason}`, req, {
      stack: err.stack,
      tipo: 'Error de Autenticación',
    });
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.rol)) {
      logger.fromRequest('WARN', `Acceso denegado: ${req.user.nombre} (${req.user.rol}) intentó acceder a ruta restringida para: ${roles.join(', ')}`, req, {
        tipo: 'Error de Autorización',
      });
      return res.status(403).json({ error: 'No autorizado para esta acción' });
    }
    next();
  };
};

module.exports = { auth, authorize };
