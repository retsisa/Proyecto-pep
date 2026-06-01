require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const http = require('http');
const multer = require('multer');
const routes = require('./src/routes');
const { initSocket, emitNotificaciones } = require('./src/utils/socket');
const logger = require('./src/utils/logger');
const { notFound, errorHandler } = require('./src/middleware/errorHandler');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.random().toString(36).substring(2, 8)}${ext}`);
  }
});
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = /\.(jpg|jpeg|png|gif|webp)$/i;
    if (allowed.test(path.extname(file.originalname))) cb(null, true);
    else cb(new Error('Solo imágenes (jpg, jpeg, png, gif, webp)'));
  },
  limits: { fileSize: 5 * 1024 * 1024 }
});

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Middleware de logging de requests HTTP
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    // Solo loguear requests con errores (4xx/5xx) o requests lentos (>1s)
    if (res.statusCode >= 400 || duration > 1000) {
      logger.fromRequest(
        res.statusCode >= 500 ? 'ERROR' : res.statusCode >= 400 ? 'WARN' : 'INFO',
        `HTTP ${res.statusCode} - ${duration}ms`,
        req,
        { responseCode: res.statusCode }
      );
    }
  });
  next();
});

app.use('/uploads', express.static(uploadsDir));

app.post('/api/upload', upload.single('imagen'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No se subió ninguna imagen' });
  res.json({ ruta: `/uploads/${req.file.filename}` });
});

app.use('/api', routes);

// Endpoint para recibir logs del frontend (cliente)
app.post('/api/log-client-error', (req, res) => {
  try {
    const { level, message, meta } = req.body;
    if (!message) return res.status(400).json({ error: 'Mensaje requerido' });
    const logLevel = (level || 'ERROR').toUpperCase();
    // Registrar en carpeta frontend (level se pasa en meta para que se refleje en el log)
    logger.clientError(message, { ...meta, level: logLevel, ip: req.ip });
    res.json({ ok: true });
  } catch (e) {
    // No usamos logger aquí para evitar recursión infinita
    res.status(500).json({ ok: false });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Middleware 404 - debe ir DESPUÉS de todas las rutas
app.use(notFound);

// Middleware global de errores - DEBE ser el último middleware
app.use(errorHandler);

// Captura de excepciones no controladas (críticas)
process.on('uncaughtException', (err) => {
  logger.systemError('EXCEPCIÓN NO CONTROLADA - El proceso puede estar inestable', err, {
    tipo: 'uncaughtException',
  });
  // Dar tiempo al logger para escribir antes de salir
  setTimeout(() => process.exit(1), 1000);
});

// Captura de promesas rechazadas sin manejar
process.on('unhandledRejection', (reason, promise) => {
  logger.systemError('PROMESA RECHAZADA SIN MANEJAR', reason instanceof Error ? reason : new Error(String(reason)), {
    tipo: 'unhandledRejection',
  });
});

const io = initSocket(server);

setInterval(emitNotificaciones, 10000);

server.listen(PORT, () => {
  logger.info(`Servidor backend iniciado en puerto ${PORT}`);
  logger.info(`API disponible en http://localhost:${PORT}/api`);
  logger.info(`WebSocket disponible en ws://localhost:${PORT}`);
  logger.info(`Logs backend: logs/backend/`);
});
