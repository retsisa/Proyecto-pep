/**
 * MIDDLEWARE GLOBAL DE MANEJO DE ERRORES
 * ======================================
 * Captura TODOS los errores que llegan a Express (via next(err))
 * Registra con contexto completo del request en los logs
 * Responde al cliente con mensajes seguros (sin detalles internos)
 */

const logger = require('../utils/logger');

/**
 * Middleware 404 - Ruta no encontrada
 */
function notFound(req, res, next) {
  const err = new Error(`Ruta no encontrada: ${req.method} ${req.originalUrl}`);
  err.status = 404;
  err.code = 'NOT_FOUND';
  next(err);
}

/**
 * Middleware global de errores (4 parámetros = Express lo reconoce como error handler)
 */
function errorHandler(err, req, res, _next) {
  // Determinar código de estado
  const statusCode = err.status || err.statusCode || 500;
  const isOperational = statusCode < 500;

  // Construir contexto para el log
  const errorTypeMap = {
    400: 'Error de Validación',
    401: 'Error de Autenticación',
    403: 'Error de Autorización',
    404: 'Ruta no Encontrada',
    409: 'Conflicto',
    422: 'Error de Validación',
    429: 'Rate Limit Excedido',
    500: 'Error Interno del Servidor',
    502: 'Bad Gateway',
    503: 'Servicio No Disponible',
  };

  const errorType = errorTypeMap[statusCode] || 
    (err.code === 'NOT_FOUND' ? 'Ruta no Encontrada' : 'Error del Servidor');

  // Registrar en el log
  const level = isOperational ? 'WARN' : 'ERROR';
  logger.fromRequest(level, err.message || 'Error no especificado', req, {
    stack: err.stack,
    tipo: errorType,
    responseCode: statusCode,
  });

  // Responder al cliente (NUNCA exponer stack trace o detalles internos)
  if (err.name === 'MulterError') {
    return res.status(400).json({ error: err.message });
  }
  if (err.message?.includes('Solo imágenes')) {
    return res.status(400).json({ error: err.message });
  }
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: err.message });
  }

  // Errores operacionales: mostrar mensaje al cliente
  if (isOperational) {
    return res.status(statusCode).json({ error: err.message });
  }

  // Error interno: mensaje genérico (el detalle ya está en los logs)
  res.status(500).json({ error: 'Error interno del servidor' });
}

module.exports = { notFound, errorHandler };
