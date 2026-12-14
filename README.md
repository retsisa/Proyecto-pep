# Sistema de Gestión Comercial — Comercializadora XYZ

Sistema web completo para la gestión de una comercializadora con **backend Node.js + Express + MySQL** y **frontend React + Vite + Tailwind CSS**.

Incluye 5 roles de usuario, facturación electrónica con IVA (13%), control de inventario con kardex y costo promedio ponderado, compras a proveedores con flujo de pago/recepción separado, pedidos de clientes con seguimiento de estados, catálogo 3D interactivo, reportes avanzados exportables a Excel/PDF, y notificaciones en tiempo real vía WebSockets (Socket.io).

---

## Requisitos Previos

| Herramienta | Versión Mínima | Verificación |
|---|---|---|
| Node.js | v18+ | `node --version` |
| npm | v9+ | `npm --version` |
| MySQL | 8.0+ | `mysql --version` |

---

## Instalación Rápida

### 1. Base de Datos

```bash
mysql -u root -p < database/schema.sql
```

> Crea la BD `comercializadora_xyz` con 14 tablas, 5 usuarios de prueba y configuraciones iniciales. Sin productos — se crean desde el panel admin.

### 2. Backend

```bash
cd backend
npm install
```

Copiar el archivo de entorno y editarlo:
```bash
copy .env.example .env
```

Editar `backend/.env` con tus credenciales:
```env
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=tu_password_mysql
DB_NAME=comercializadora_xyz
JWT_SECRET=comercializadora_xyz_secret_key_2026
JWT_EXPIRES=24h
```

```bash
npm run dev    # → http://localhost:3000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev    # → http://localhost:5173
```

### 4. Regenerar contraseñas (IMPORTANTE)

Los hashes bcrypt en `schema.sql` son placeholders. Debes regenerarlos:

```bash
cd backend
node -e "
const bcrypt = require('bcrypt');
['admin123','vendedor123','cliente123','almacen123','gerente123'].forEach(p =>
  bcrypt.hash(p, 10).then(h => console.log(p + ' -> ' + h))
);
"
```

Luego actualiza los hashes en la tabla `usuarios` de MySQL con los valores generados.

### 5. Migración (si la BD ya existía)

```sql
ALTER TABLE compras ADD COLUMN fecha_pago DATE AFTER fecha_orden;
ALTER TABLE solicitudes_reposicion ADD COLUMN proveedor_id INT AFTER stock_minimo;
```

---

## Credenciales de Prueba

| Rol | Usuario | Contraseña | Dashboard |
|---|---|---|---|
| Admin | `admin` | `admin123` | `/dashboard-admin` |
| Vendedor | `vendedor` | `vendedor123` | `/dashboard-vendedor` |
| Cliente | `cliente` | `cliente123` | `/dashboard-cliente` |
| Almacén | `almacen` | `almacen123` | `/dashboard-almacen` |
| Gerente | `gerente` | `gerente123` | `/dashboard-gerente` |

---

## Estructura del Proyecto

```
comercializadora_xyz/
├── backend/                       # Servidor Node.js + Express + Socket.io
│   ├── server.js                  # Entry point (Express + HTTP + Socket.io + Multer)
│   ├── package.json
│   ├── .env.example               # Template de variables de entorno
│   ├── uploads/                   # Imágenes de productos subidas
│   └── src/
│       ├── config/db.js           # Pool de conexión MySQL2
│       ├── controllers/           # 9 controladores (~50 funciones)
│       │   ├── authController.js       # Login, registro, perfil, reset password
│       │   ├── productoController.js   # CRUD con historial de precios
│       │   ├── ventaController.js      # Registrar venta, factura electrónica
│       │   ├── usuarioController.js    # CRUD usuarios
│       │   ├── proveedorController.js  # CRUD proveedores
│       │   ├── promocionController.js  # CRUD promociones con toggle activar/desactivar
│       │   ├── solicitudController.js  # Crear, aprobar (con costo unitario), rechazar
│       │   ├── inventarioController.js # Kardex, movimientos, compras, pago, recepción
│       │   └── reporteController.js    # KPIs, Excel, PDF, pedidos, predicción, reportes
│       ├── middleware/
│       │   ├── auth.js            # JWT auth + authorize por roles
│       │   └── errorHandler.js    # Errores globales, Multer, 404
│       ├── routes/index.js        # 55+ endpoints REST
│       └── utils/
│           ├── socket.js          # Socket.io: rooms, broadcast, 11 eventos
│           ├── logger.js          # Logging profesional con rotación diaria
│           └── wrap.js            # Async error wrapper para Express
│
├── frontend/                      # App React + Vite + Tailwind CSS
│   ├── index.html                 # CDN FontAwesome 6.4
│   ├── package.json
│   ├── vite.config.js             # Proxy API + WebSocket
│   ├── tailwind.config.js         # Modo oscuro, animaciones, fuentes
│   ├── postcss.config.js
│   └── src/
│       ├── main.jsx               # Entry point con providers
│       ├── App.jsx                # 14 rutas con HashRouter
│       ├── data.js                # Datos del carrusel 3D y assets
│       ├── components/            # 20 componentes reutilizables
│       │   ├── Sidebar.jsx             # Glass sidebar colapsable
│       │   ├── Navbar.jsx              # Barra de navegación pública
│       │   ├── Modal.jsx               # Modal genérico glass
│       │   ├── Toast.jsx               # Sistema de notificaciones toast
│       │   ├── DataTable.jsx           # Tabla con búsqueda, paginación, ordenamiento
│       │   ├── LoadingSpinner.jsx      # Spinner animado con doble anillo
│       │   ├── EmptyState.jsx          # Estado vacío
│       │   ├── ConfirmDialog.jsx       # Diálogo de confirmación
│       │   ├── ThemeProvider.jsx       # Modo oscuro/claro persistente
│       │   ├── ErrorBoundary.jsx       # Captura errores React
│       │   ├── SocketProvider.jsx      # WebSocket client (11 eventos)
│       │   ├── NotificationPanel.jsx   # Panel de notificaciones
│       │   ├── GlobalSearch.jsx        # Búsqueda global Ctrl+K
│       │   ├── ExportModal.jsx         # Modal exportación Excel/PDF
│       │   ├── TourGuide.jsx           # Guía interactiva onboarding
│       │   ├── ProductoCard.jsx        # Tarjeta de producto
│       │   ├── PromocionCard.jsx       # Tarjeta de promoción
│       │   ├── Carrito.jsx             # Widget de carrito
│       │   ├── CajaPanel.jsx           # Control de caja
│       │   ├── ParallaxBackground.jsx   # Fondo parallax con objetos 3D
│       │   └── ThreeDCarousel.jsx      # Carrusel 3D interactivo
│       ├── pages/                  # 14 páginas
│       │   ├── Home.jsx            # Landing con catálogo 3D, parallax, promociones
│       │   ├── Login.jsx           # Login
│       │   ├── Register.jsx        # Registro de clientes
│       │   ├── RecuperarPassword.jsx # Recuperación de contraseña
│       │   ├── AdminDashboard.jsx  # KPIs, CRUDs, compras, usuarios, reportes
│       │   ├── VendedorDashboard.jsx # Punto de venta + carrito + historial
│       │   ├── ClienteDashboard.jsx  # Perfil, carrito, pedidos, compras, descuentos
│       │   ├── AlmacenDashboard.jsx  # Inventario, kardex, recepción, solicitudes
│       │   ├── GerenteDashboard.jsx  # KPIs, gráficos, predicción, reportes
│       │   ├── Pedidos.jsx          # Pedidos pendientes + Mis ventas
│       │   ├── ComprasProveedores.jsx # Pendientes pago, Por recibir, Historial
│       │   ├── SolicitudesAdmin.jsx   # Aprobar/rechazar solicitudes
│       │   ├── Factura.jsx          # Factura electrónica con QR y PDF
│       │   └── FacturaCompra.jsx    # Factura de compra
│       ├── hooks/
│       │   ├── useCarritoPersistente.js  # Carrito en localStorage
│       │   └── useKeyboardShortcuts.js   # Atajos de teclado
│       ├── services/api.js         # Axios con interceptors + manejo de errores
│       └── utils/logger.js         # Logger frontend con captura global
│
├── database/
│   └── schema.sql                  # 14 tablas + usuarios + configuraciones
│
├── .gitignore
├── README.md
└── PROGRESO.md
```

---

## Lógica de Negocio

### Flujo de Productos
1. **Admin crea producto**: solo nombre, categoría, precio, stocks mín/máx. **Costo = 0 y Stock = 0** por defecto
2. **Categoría**: Bebidas, Granos, Abarrotes, Lácteos, Limpieza, Snacks, u "Otro..." (texto libre)
3. **Costo y stock se actualizan SOLO al recibir mercadería** (nunca manualmente)
4. **Costo promedio ponderado**: al recibir, `nuevo_costo = (costo_anterior × stock_anterior + costo_compra × cantidad) / (stock_anterior + cantidad)`
5. **Historial de precios**: cada cambio de precio de venta queda registrado automáticamente

### Flujo de Compras a Proveedores (3 estados)
```
Solicitud/Almacén o Compra Directa/Admin → orden creada (pendiente_compra)
                                                    ↓
                                          Admin PAGA → registra factura → estado = pagada
                                                    ↓ (WebSocket notifica a Almacén)
                                          Almacén RECIBE físicamente → stock += cantidad
                                                    ↓                  → costo actualizado
                                                    ↓                  → kardex + movimientos
                                          estado = completada → Historial
```

### Flujo de Ventas (Vendedor)
1. Vendedor agrega productos al carrito (persiste en localStorage)
2. Selecciona cliente → descuento automático por antigüedad (1 año=10%, 3=15%, 5=20%)
3. Finaliza venta → se usa el **precio actual de la BD** (no el del carrito)
4. Se genera factura electrónica con IVA 13%, código de control, código de barras
5. Opciones: imprimir, descargar PDF, enviar por email
6. Stock se descuenta automáticamente, se registra en kardex

### Flujo de Pedidos (Cliente → Vendedor)
1. Cliente arma carrito en la landing page (persiste en localStorage)
2. Cliente finaliza pedido → estado = `pendiente`
3. Vendedor ve pedidos pendientes → botón "Registrar Venta"
4. Al registrar, se convierte en venta normal (factura, stock, kardex)
5. Cliente recibe notificación de cambio de estado en tiempo real

### Solicitudes de Reposición (Almacén → Admin)
1. Almacén crea solicitud: producto, cantidad, proveedor, urgencia
2. Admin recibe notificación WebSocket en tiempo real
3. Admin aprueba: define cantidad y **costo unitario de compra** (requerido)
4. Se genera orden en `compras` con el proveedor seleccionado
5. El proveedor puede modificarse al momento de pagar

### Niveles de Cliente (Fidelización)
- **Bronce** (1 año): 10% descuento
- **Plata** (3 años): 15% descuento
- **Oro** (5 años): 20% descuento
- Descuentos configurables desde Admin → Configuración
- Aplicados automáticamente por el vendedor al seleccionar cliente

### IVA
- 13% aplicado en facturación (Ley 843, Bolivia)
- Para montos ≥ Bs. 1,000 se requiere NIT/C.I. del comprador
- Consumos < Bs. 300 llevan leyenda fiscal

---

## Roles y Permisos

| Rol | Funciones principales |
|---|---|
| **Admin** | Dashboard KPIs, CRUD productos/proveedores/promociones, gestión usuarios, compras directas, registro de pagos, reportes, bitácora, configuración |
| **Vendedor** | Punto de venta con carrito, pedidos de clientes, historial de ventas |
| **Cliente** | Perfil, carrito de compras, realizar pedidos, historial de compras, seguimiento de pedidos |
| **Almacén** | Inventario, kardex, recepción de mercadería, solicitudes de reposición, alertas de stock |
| **Gerente** | KPIs gerenciales, gráficos Chart.js, predicción de ventas, ranking vendedores, reportes avanzados Excel/PDF, reporte de compras |

---

## API Endpoints (55+)

### Autenticación
| Método | Ruta | Auth |
|--------|------|------|
| POST | `/api/auth/login` | — |
| POST | `/api/auth/register` | — |
| GET | `/api/auth/perfil` | Token |
| POST | `/api/auth/solicitar-reset` | — |
| POST | `/api/auth/reset-password` | — |

### Productos
| Método | Ruta | Auth |
|--------|------|------|
| GET | `/api/productos` | — |
| POST | `/api/productos` | admin, almacen |
| PUT | `/api/productos/:id` | admin, almacen |
| DELETE | `/api/productos/:id` | admin |

### Inventario y Compras (flujo principal)
| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/compras-directas` | Admin crea orden directa |
| GET | `/api/inventario/compras-pendientes` | Órdenes pendientes de pago |
| PUT | `/api/inventario/compras/:id/pagar` | Admin registra factura |
| GET | `/api/inventario/compras-pagadas-pendientes` | Órdenes pagadas listas para recibir |
| PUT | `/api/inventario/compras/:id/recibir` | Almacén recibe → stock + costo actualizados |

### Reportes Avanzados
| Método | Ruta | Formato |
|--------|------|---------|
| GET | `/api/reportes/top-productos-excel` | Excel |
| GET | `/api/reportes/top-productos-pdf` | PDF |
| GET | `/api/reportes/rendimiento-vendedores-excel` | Excel |
| GET | `/api/reportes/rendimiento-vendedores-pdf` | PDF |
| GET | `/api/reportes/inventario-excel` | Excel |
| GET | `/api/reportes/inventario-pdf` | PDF |

> Ver `backend/src/routes/index.js` para la lista completa de 55+ endpoints.

---

## Base de Datos — 14 Tablas

| # | Tabla | Descripción |
|---|---|---|
| 1 | `usuarios` | 5 roles: admin, vendedor, cliente, almacen, gerente |
| 2 | `productos` | costo=0, stock=0 al crear. Se actualizan por recepción |
| 3 | `proveedores` | Datos de proveedores |
| 4 | `promociones` | Tipos: porcentaje, fijo, 2x1, volumen |
| 5 | `ventas` | Registro de ventas con facturación |
| 6 | `movimientos_inventario` | Entrada/salida/ajuste con stock anterior/nuevo |
| 7 | `kardex` | Valorizado: entrada, salida, saldo |
| 8 | `solicitudes_reposicion` | Incluye `proveedor_id`. Estados: pendiente → aprobada → recibida |
| 9 | `compras` | Incluye `fecha_pago`. Estados: pendiente_compra → pagada → completada |
| 10 | `pedidos` | Productos en JSON. Estados: pendiente → completado |
| 11 | `configuracion` | Descuentos antigüedad, comisión vendedor |
| 12 | `bitacora` | Auditoría completa de acciones |
| 13 | `facturas` | Electrónicas (venta y compra) |
| 14 | `historial_precios` | Registro automático de cambios de precio |

---

## Características Técnicas

- **Catálogo 3D interactivo** en la landing page con carrusel cilíndrico, modo grid 2D, y fondo parallax con objetos flotantes
- **WebSockets (Socket.io)**: 11 eventos en tiempo real entre Admin ↔ Almacén ↔ Vendedor ↔ Cliente
- **Costo promedio ponderado**: actualización automática al recibir mercadería
- **Buscador global** (Ctrl+K): búsqueda en productos, clientes, ventas con debounce 300ms
- **Modo oscuro/claro**: persistente con glassmorphism, detección de preferencia del sistema, CSS optimizado para ambos modos
- **DataTable avanzada**: búsqueda, paginación, ordenamiento, vista tarjetas/grid, doble click
- **Reportes Excel/PDF**: generados en backend (ExcelJS, PDFKit), 3 tipos de reportes avanzados
- **Sistema de logging**: rotación diaria, sanitización de datos sensibles, captura frontend + backend
- **Carrito persistente**: localStorage (vendedor y cliente)
- **Tour guiado**: al primer login de cada rol
- **Factura electrónica**: código de barras, QR, envío por email, descarga PDF
- **Subida de imágenes**: URL o archivo con drag & drop, previsualización

---

## Dependencias

### Backend (`npm install`)
```
express, mysql2, bcrypt, jsonwebtoken, cors, dotenv, multer,
socket.io, nodemailer, exceljs, pdfkit, nodemon
```

### Frontend (`npm install`)
```
react, react-dom, react-router-dom, axios, chart.js,
react-chartjs-2, socket.io-client, html2canvas, jspdf,
lucide-react, motion, vite, tailwindcss, postcss, autoprefixer
```

---

## Puertos

| Servicio | Puerto | Configuración |
|---|---|---|
| Backend | 3000 | `backend/.env` → `PORT` |
| Frontend | 5173 | `frontend/vite.config.js` → `server.port` |
| MySQL | 3306 | `backend/.env` → `DB_HOST` |

---

## Solución de Problemas

| Error | Solución |
|---|---|
| `ECONNREFUSED :3306` | MySQL no está corriendo: `net start MySQL80` |
| `Route.post() requires a callback` | Controlador no exporta la función. Verificar `controllers/` |
| Login falla | Regenerar hashes bcrypt (ver paso 4 de instalación) |
| `bcrypt.node` error en Windows | `npm rebuild bcrypt --build-from-source` |
| Puerto en uso | `netstat -ano \| findstr :3000` → `taskkill /PID <PID> /F` |
| WebSocket no conecta | Verificar `vite.config.js` proxy con `ws: true` |
| `fecha_pago` no existe | Ejecutar migración SQL (ver paso 5) |
| Imágenes no se ven en 3D | Verificar que las imágenes estén en `frontend/src/assets/images/` |
| Modo claro ilegible | Limpiar caché del navegador (Ctrl+Shift+R) |
"Fase2_SIGC-PC" 
