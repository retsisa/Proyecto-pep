/**
 * UTILIDAD PARA WRAPPEAR CONTROLADORES ASÍNCRONOS
 * =============================================
 * Captura automáticamente errores en handlers de Express y:
 *   1. Registra el error con contexto completo del request
 *   2. Pasa el error al middleware de errores global (next)
 * 
 * Uso:
 *   const wrapped = wrap(controllerFunction);
 *   router.get('/ruta', wrapped);
 * 
 * Alternativa inline:
 *   router.get('/ruta', wrap(async (req, res) => { ... }));
 */

const logger = require('./logger');

/**
 * Envuelve un handler de Express para capturar errores automáticamente
 * @param {Function} fn - Handler de Express (req, res, next) => {}
 * @returns {Function} Handler envuelto con captura de errores
 */
function wrap(fn) {
  return function wrappedHandler(req, res, next) {
    // Ejecutar el handler y capturar cualquier error (síncrono o asíncrono)
    try {
      const result = fn(req, res, next);

      // Si el handler retorna una promesa, capturar rechazos
      if (result && typeof result.catch === 'function') {
        result.catch((err) => {
          logger.fromRequest('ERROR', err.message || 'Error en controlador', req, {
            stack: err.stack,
            tipo: 'Error de Controlador (Async)',
          });
          next(err);
        });
      }
    } catch (err) {
      // Error síncrono
      logger.fromRequest('ERROR', err.message || 'Error en controlador', req, {
        stack: err.stack,
        tipo: 'Error de Controlador (Sync)',
      });
      next(err);
    }
  };
}

module.exports = wrap;
