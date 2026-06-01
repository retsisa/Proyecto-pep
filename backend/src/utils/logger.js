/**
 * SISTEMA DE LOGGING PROFESIONAL - Backend
 * ========================================
 * Escribe logs en /logs/backend/backend-YYYY-MM-DD.log
 * Soporta niveles: ERROR, WARN, INFO, DEBUG
 * Rotación diaria automática
 * Nunca rompe la aplicación si falla la escritura
 * Espejea a consola en desarrollo
 */

const fs = require('fs');
const path = require('path');

const LOG_DIR = path.join(__dirname, '..', '..', 'logs', 'backend');
const LEVELS = { ERROR: 0, WARN: 1, INFO: 2, DEBUG: 3 };
const currentLevel = LEVELS[process.env.LOG_LEVEL?.toUpperCase()] ?? LEVELS.INFO;
const isDevelopment = process.env.NODE_ENV !== 'production';

/**
 * Crea directorio recursivamente si no existe
 * Si falla, no lanza excepción (el logger nunca rompe la app)
 */
function ensureDir(dir) {
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  } catch (_) { /* silencioso */ }
}

/**
 * Retorna la ruta del archivo de log del día
 */
function getLogFile() {
  const date = new Date().toISOString().split('T')[0];
  return path.join(LOG_DIR, `backend-${date}.log`);
}

/**
 * Obtiene timestamp formateado para logs
 */
function timestamp() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const ms = String(now.getMilliseconds()).padStart(3, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ` +
         `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}.${ms}`;
}

/**
 * Sanitiza objetos sensibles antes de loguear (contraseñas, tokens)
 */
function sanitize(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  const clean = { ...obj };
  const sensitive = ['password', 'password_confirm', 'token', 'secret', 'api_key', 'apikey'];
  for (const key of sensitive) {
    if (clean[key]) clean[key] = '***REDACTED***';
  }
  // Redactar authorization header
  if (clean.authorization) clean.authorization = '***REDACTED***';
  if (clean.cookie) clean.cookie = '***REDACTED***';
  return clean;
}

/**
 * Extrae información de archivo y línea desde el stack trace del error
 */
function extractSourceLocation(stack) {
  if (!stack) return { file: null, line: null };
  // Busca la primera línea de stack que referencia un archivo del proyecto
  const lines = stack.split('\n');
  for (const line of lines) {
    const match = line.match(/\((.+?):(\d+):(\d+)\)/) || line.match(/at (.+?):(\d+):(\d+)/);
    if (match) {
      const filePath = match[1] || match[0];
      // Extraer solo el nombre del archivo de la ruta completa
      const fileName = filePath.replace(/\\/g, '/').split('/').pop() || filePath;
      return { file: fileName, line: parseInt(match[2]) || null };
    }
  }
  return { file: null, line: null };
}

/**
 * Formatea una entrada de log según el formato obligatorio
 */
function formatLog(level, message, meta = {}) {
  const SEP = '='.repeat(55);
  let entry = `\n${SEP}\n`;
  entry += `[${timestamp()}] ${level} EN BACKEND\n`;
  entry += `${SEP}\n`;

  if (meta.endpoint) {
    entry += `Endpoint: ${meta.method || '?'} ${meta.endpoint}\n`;
  }
  if (message) {
    entry += `Mensaje: ${message}\n`;
  }
  if (meta.stack) {
    entry += `Stack: ${meta.stack.split('\n').slice(0, 8).join('\n    ')}\n`;
  }
  if (meta.usuario) {
    entry += `Usuario: ${meta.usuario}`;
    if (meta.userId) entry += ` (ID: ${meta.userId})`;
    entry += '\n';
  }
  if (meta.ip) {
    entry += `IP: ${meta.ip}\n`;
  }
  if (meta.body && typeof meta.body === 'object' && Object.keys(meta.body).length > 0) {
    entry += `Body: ${JSON.stringify(sanitize(meta.body))}\n`;
  }
  if (meta.query && typeof meta.query === 'object' && Object.keys(meta.query).length > 0) {
    entry += `Query: ${JSON.stringify(sanitize(meta.query))}\n`;
  }
  if (meta.params && typeof meta.params === 'object' && Object.keys(meta.params).length > 0) {
    entry += `Params: ${JSON.stringify(sanitize(meta.params))}\n`;
  }
  if (meta.file) {
    entry += `Archivo: ${meta.file}`;
    if (meta.line) entry += `:${meta.line}`;
    entry += '\n';
  }
  if (meta.severity) {
    entry += `Severidad: ${meta.severity}\n`;
  }
  if (meta.tipo) {
    entry += `Tipo: ${meta.tipo}\n`;
  }
  if (meta.responseCode) {
    entry += `Código HTTP: ${meta.responseCode}\n`;
  }
  entry += `${SEP}\n`;
  return entry;
}

/**
 * Escribe la entrada de log al archivo del día
 * Garantiza: nunca lanza excepción, nunca rompe la app
 */
function write(level, message, meta = {}) {
  // Respetar nivel de log configurado
  if (LEVELS[level] > currentLevel) return;

  meta.severity = level;
  const entry = formatLog(level, message, meta);

  // Escribir a archivo (con fallback silencioso)
  try {
    ensureDir(LOG_DIR);
    fs.appendFileSync(getLogFile(), entry, 'utf8');
  } catch (_) {
    // Si no se puede escribir a archivo, intentar al menos la consola
    try {
      // eslint-disable-next-line no-console
      console.error('[LOGGER] No se pudo escribir al archivo de log');
    } catch (__) { /* desesperado */ }
  }

  // En desarrollo, espejear a consola para debugging rápido
  if (isDevelopment) {
    try {
      const consoleMethod = level === 'ERROR' ? 'error' : level === 'WARN' ? 'warn' : 'log';
      // eslint-disable-next-line no-console
      console[consoleMethod](`[${level}] ${message}${meta.file ? ` (${meta.file}:${meta.line || '?'})` : ''}`);
    } catch (_) { /* silencioso */ }
  }
}

/**
 * Logger público
 * ==============
 * Niveles: error(), warn(), info(), debug()
 *
 * logger.error(message, meta)
 * logger.warn(message, meta)
 * logger.info(message, meta)
 * logger.debug(message, meta)
 *
 * logger.fromRequest(level, message, req, extraMeta)
 *   Extrae automáticamente contexto del request (endpoint, method, ip, user, body, etc.)
 */
const logger = {
  error: (message, meta = {}) => write('ERROR', message, meta),
  warn: (message, meta = {}) => write('WARN', message, meta),
  info: (message, meta = {}) => write('INFO', message, meta),
  debug: (message, meta = {}) => write('DEBUG', message, meta),

  /**
   * Registra un error con contexto completo del request HTTP
   * Uso: logger.fromRequest('ERROR', 'Error al procesar venta', req, { stack: err.stack })
   */
  fromRequest: (level, message, req, extra = {}) => {
    const meta = {
      ...extra,
      endpoint: req.originalUrl || req.url,
      method: req.method,
      ip: req.ip ||
          (req.headers && req.headers['x-forwarded-for']) ||
          (req.connection && req.connection.remoteAddress) ||
          'desconocida',
      body: req.body,
      query: req.query,
      params: req.params,
      usuario: req.user?.nombre || null,
      userId: req.user?.id || null,
    };

    // Extraer archivo/línea del stack trace
    if (extra.stack) {
      const { file, line } = extractSourceLocation(extra.stack);
      if (file) {
        meta.file = file;
        meta.line = line;
      }
    }

    write(level, message, meta);
  },

  /**
   * Registra un error que NO proviene de un request HTTP
   * (ej: proceso batch, cron, socket)
   */
  systemError: (message, error, context = {}) => {
    const meta = {
      ...context,
      stack: error?.stack || null,
      tipo: 'Error del Sistema',
    };
    if (error?.stack) {
      const { file, line } = extractSourceLocation(error.stack);
      if (file) { meta.file = file; meta.line = line; }
    }
    write('ERROR', message, meta);
  },

  /**
   * Registra errores provenientes del frontend
   * Escribe en: /logs/frontend/frontend-YYYY-MM-DD.log
   */
  clientError: (message, meta = {}) => {
    const CLIENT_LOG_DIR = path.join(__dirname, '..', '..', 'logs', 'frontend');
    const date = new Date().toISOString().split('T')[0];
    const logFile = path.join(CLIENT_LOG_DIR, `frontend-${date}.log`);
    const SEP = '='.repeat(55);
    let entry = `\n${SEP}\n`;
    entry += `[${timestamp()}] ${meta.level || 'ERROR'} EN FRONTEND\n`;
    entry += `${SEP}\n`;
    if (message) entry += `Mensaje: ${message}\n`;
    if (meta.stack) entry += `Stack: ${meta.stack.split('\n').slice(0, 8).join('\n    ')}\n`;
    if (meta.url) entry += `URL: ${meta.url}\n`;
    if (meta.component) entry += `Componente: ${meta.component}\n`;
    if (meta.browser) entry += `Navegador: ${meta.browser}\n`;
    if (meta.os) entry += `SO: ${meta.os}\n`;
    if (meta.usuario) entry += `Usuario: ${meta.usuario}\n`;
    if (meta.accion) entry += `Acción: ${meta.accion}\n`;
    if (meta.response) entry += `Respuesta: ${meta.response}\n`;
    if (meta.statusCode) entry += `Código HTTP: ${meta.statusCode}\n`;
    if (meta.requestPayload) entry += `Payload: ${meta.requestPayload}\n`;
    entry += `${SEP}\n`;

    try {
      ensureDir(CLIENT_LOG_DIR);
      fs.appendFileSync(logFile, entry, 'utf8');
    } catch (_) { /* Nunca romper la app */ }

    if (isDevelopment) {
      try {
        // eslint-disable-next-line no-console
        console.log(`[CLIENT ${meta.level || 'ERROR'}] ${message}`);
      } catch (_) { /* Silencioso */ }
    }
  },
};

module.exports = logger;
