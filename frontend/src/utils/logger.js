/**
 * SISTEMA DE LOGGING - Frontend
 * =========================================
 * Captura TODOS los errores del navegador y los envía al backend
 * para ser escritos en /logs/frontend/frontend-YYYY-MM-DD.log
 *
 * Funcionalidades:
 *   - Captura errores JavaScript (window.onerror)
 *   - Captura promesas rechazadas (window.onunhandledrejection)
 *   - Captura errores de React (ErrorBoundary)
 *   - Envía logs al endpoint POST /api/log-client-error
 *   - Nunca rompe la aplicación si falla el envío
 *   - Cola de logs pendientes si el backend no está disponible
 */

const API_URL = '/api/log-client-error';
const MAX_QUEUE = 50;

let pendingQueue = [];
let sending = false;

// Obtener usuario autenticado
function getCurrentUser() {
  try {
    const user = JSON.parse(localStorage.getItem('user'));
    return user ? `${user.nombre} (${user.rol}, ID: ${user.id})` : 'No autenticado';
  } catch (_) {
    return 'Error al leer usuario';
  }
}

// Detectar navegador y SO
function getClientInfo() {
  try {
    const ua = navigator.userAgent;
    let browser = 'Desconocido';
    if (ua.includes('Firefox')) browser = 'Firefox';
    else if (ua.includes('Edg')) browser = 'Edge';
    else if (ua.includes('Chrome')) browser = 'Chrome';
    else if (ua.includes('Safari')) browser = 'Safari';
    
    let os = 'Desconocido';
    if (ua.includes('Windows')) os = 'Windows';
    else if (ua.includes('Mac')) os = 'macOS';
    else if (ua.includes('Linux')) os = 'Linux';
    else if (ua.includes('Android')) os = 'Android';
    else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
    
    return { browser, os, userAgent: ua };
  } catch (_) {
    return { browser: 'Desconocido', os: 'Desconocido', userAgent: 'Desconocido' };
  }
}

// Enviar log al backend (con cola de reintentos)
async function sendToServer(logEntry) {
  // Agregar a la cola
  if (pendingQueue.length < MAX_QUEUE) {
    pendingQueue.push(logEntry);
  }

  // Si ya está enviando, esperar
  if (sending) return;
  sending = true;

  while (pendingQueue.length > 0) {
    const entry = pendingQueue[0];
    try {
      await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
        // Timeout corto para no bloquear
        signal: AbortSignal.timeout ? AbortSignal.timeout(3000) : undefined,
      });
      pendingQueue.shift(); // Eliminar de la cola si se envió con éxito
    } catch (_) {
      // El backend no está disponible - mantener en cola para reintentar
      break;
    }
  }

  // Limitar cola si crece demasiado
  if (pendingQueue.length > MAX_QUEUE) {
    pendingQueue = pendingQueue.slice(-MAX_QUEUE);
  }

  sending = false;
}

// Flush de cola pendiente cada 30 segundos
setInterval(() => {
  if (pendingQueue.length > 0 && !sending) {
    sendToServer({});
  }
}, 30000);

/**
 * Envía un error al servidor de logs
 * @param {string} level - ERROR, WARN, INFO
 * @param {string} message - Mensaje descriptivo
 * @param {object} meta - Metadatos adicionales
 */
function logToServer(level, message, meta = {}) {
  const { browser, os, userAgent } = getClientInfo();
  
  const logEntry = {
    level,
    message,
    meta: {
      url: window.location.href,
      usuario: getCurrentUser(),
      browser,
      os,
      ...meta,
    },
  };

  // Enviar de forma asíncrona (no bloquea la UI)
  sendToServer(logEntry).catch(() => {});

  // También mostrar en consola en desarrollo
  if (import.meta.env.DEV) {
    const consoleFn = level === 'ERROR' ? 'error' : level === 'WARN' ? 'warn' : 'log';
    // eslint-disable-next-line no-console
    console[consoleFn](
      `[${level}] ${message}`,
      meta.stack ? `\n${meta.stack}` : '',
      meta.component ? `\nComponente: ${meta.component}` : ''
    );
  }
}

/**
 * Configurar captura global de errores JavaScript
 */
function setupGlobalErrorHandlers() {
  // Capturar errores JS no capturados
  window.onerror = (message, source, lineno, colno, error) => {
    logToServer('ERROR', message || 'Error JavaScript no capturado', {
      stack: error?.stack || `at ${source}:${lineno}:${colno}`,
      component: 'window.onerror',
      file: source,
      line: lineno,
      type: 'JavaScript Error',
    });
    // Devolver false para que el navegador también muestre el error en consola
    return false;
  };

  // Capturar promesas rechazadas sin .catch()
  window.onunhandledrejection = (event) => {
    const reason = event.reason;
    logToServer('ERROR', reason?.message || 'Promesa rechazada sin manejar', {
      stack: reason?.stack || null,
      component: 'window.onunhandledrejection',
      type: 'Unhandled Promise Rejection',
    });
  };

  // Capturar errores de carga de recursos (imágenes, scripts, etc.)
  window.addEventListener('error', (event) => {
    // Solo capturar errores de recursos (no errores JS, ya capturados arriba)
    if (event.target !== window && (event.target.tagName === 'IMG' || event.target.tagName === 'SCRIPT' || event.target.tagName === 'LINK')) {
      logToServer('ERROR', `Error al cargar recurso: ${event.target.src || event.target.href || 'desconocido'}`, {
        component: 'Resource Load',
        type: 'Error de Carga',
        resource: event.target.src || event.target.href,
        tagName: event.target.tagName,
      });
    }
  }, true);
}

/**
 * Inicializar el sistema de logging del frontend
 * Llamar UNA vez al iniciar la aplicación (en main.jsx)
 * Protegido contra doble inicialización (React StrictMode, HMR)
 */
let loggerInitialized = false;

export function initFrontendLogger() {
  if (loggerInitialized) return;
  loggerInitialized = true;
  setupGlobalErrorHandlers();
  logToServer('INFO', 'Frontend logger inicializado');
}

/**
 * Logger para uso en componentes y servicios
 */
const frontendLogger = {
  error: (message, meta = {}) => logToServer('ERROR', message, meta),
  warn: (message, meta = {}) => logToServer('WARN', message, meta),
  info: (message, meta = {}) => logToServer('INFO', message, meta),
};

export default frontendLogger;
