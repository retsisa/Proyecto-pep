const mysql = require('mysql2/promise');
require('dotenv').config();

const logger = require('../utils/logger');

const pool = mysql.createPool({
  //host: process.env.DB_HOST || 'localhost',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 3306,
  ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'comercializadora_xyz',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Capturar errores de conexión en el pool
pool.on('error', (err) => {
  logger.systemError('Error en pool de base de datos MySQL', err, {
    tipo: 'Error de Base de Datos',
  });
});

// Verificar conexión al iniciar (no bloquea el arranque si falla)
pool.getConnection()
  .then((conn) => {
    logger.info('Conexión a MySQL establecida correctamente');
    conn.release();
  })
  .catch((err) => {
    logger.systemError('No se pudo conectar a MySQL al iniciar', err, {
      tipo: 'Error de Base de Datos',
    });
  });

module.exports = pool;
