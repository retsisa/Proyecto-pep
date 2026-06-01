const { Server } = require('socket.io');
const pool = require('../config/db');
const logger = require('./logger');

let io;

function initSocket(server) {
  io = new Server(server, {
    cors: { origin: '*', methods: ['GET', 'POST'] }
  });

  io.on('connection', (socket) => {
    logger.info('Cliente WebSocket conectado', { socketId: socket.id });

    socket.on('join', (rol) => { socket.join(rol); logger.debug(`Socket ${socket.id} joined room ${rol}`); });
    socket.on('join-user', (userId) => { socket.join(`user_${userId}`); logger.debug(`Socket ${socket.id} joined user room user_${userId}`); });

    socket.on('disconnect', () => {
      logger.debug('Cliente WebSocket desconectado', { socketId: socket.id });
    });
  });

  return io;
}

function getIO() { return io; }

async function emitNotificaciones() {
  if (!io) return;
  try {
    const [sols] = await pool.query("SELECT COUNT(*) as total FROM solicitudes_reposicion WHERE estado = 'pendiente'");
    const [stock] = await pool.query('SELECT COUNT(*) as total FROM productos WHERE stock <= stock_minimo AND activo = 1');
    const [pedidosPend] = await pool.query("SELECT COUNT(*) as total FROM pedidos WHERE estado = 'pendiente'");
    const [ordenesPago] = await pool.query("SELECT COUNT(*) as total FROM compras WHERE estado = 'pendiente_compra'");
    const [solicitudes] = await pool.query("SELECT id, producto_nombre, solicitante, urgencia, fecha_solicitud FROM solicitudes_reposicion WHERE estado = 'pendiente' ORDER BY fecha_solicitud DESC LIMIT 5");
    const [bajos] = await pool.query('SELECT id, nombre, stock, stock_minimo FROM productos WHERE stock <= stock_minimo AND activo = 1 ORDER BY stock ASC LIMIT 5');
    const [pedidosList] = await pool.query("SELECT id, cliente_nombre, total, fecha FROM pedidos WHERE estado = 'pendiente' ORDER BY created_at DESC LIMIT 5");
    const [promocionesActivas] = await pool.query("SELECT id, titulo, descripcion FROM promociones WHERE activa = 1 AND fecha_inicio <= NOW() AND fecha_fin >= NOW() LIMIT 3");

    const data = {
      total: sols[0].total + stock[0].total + pedidosPend[0].total,
      solicitudes_pendientes: sols[0].total,
      stock_bajo: stock[0].total,
      pedidos_pendientes: pedidosPend[0].total,
      ordenes_pendientes_pago: ordenesPago[0].total,
      solicitudes: solicitudes,
      productos_bajos: bajos,
      pedidos: pedidosList,
      promociones: promocionesActivas
    };

    io.emit('notificaciones', data);
  } catch (e) {
    logger.systemError('Error al emitir notificaciones WebSocket', e, {
      tipo: 'Error de WebSocket',
    });
  }
}

function emitirPedidoActualizado(pedidoId, clienteId, nuevoEstado) {
  if (!io) return;
  io.to(`user_${clienteId}`).emit('pedido_actualizado', { pedido_id: pedidoId, estado: nuevoEstado });
  io.emit('notificaciones_parcial', { tipo: 'pedido_actualizado', pedido_id: pedidoId, cliente_id: clienteId, estado: nuevoEstado });
}

module.exports = { initSocket, getIO, emitNotificaciones, emitirPedidoActualizado };
