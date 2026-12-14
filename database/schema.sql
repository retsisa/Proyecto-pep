-- ============================================================
-- SISTEMA COMERCIAL - COMERCIALIZADORA XYZ
-- Esquema completo de base de datos MySQL
-- ============================================================

CREATE DATABASE IF NOT EXISTS comercializadora_xyz;
USE comercializadora_xyz;

-- ============================================================
-- 1. TABLA: usuarios
-- ============================================================
CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(100),
    telefono VARCHAR(20),
    rol ENUM('admin', 'vendedor', 'cliente', 'almacen', 'gerente') NOT NULL DEFAULT 'vendedor',
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    activo TINYINT(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 2. TABLA: productos
-- ============================================================
CREATE TABLE IF NOT EXISTS productos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(50) NOT NULL UNIQUE,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    categoria VARCHAR(100),
    precio DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    costo DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    stock INT NOT NULL DEFAULT 0,
    stock_minimo INT NOT NULL DEFAULT 0,
    stock_maximo INT NOT NULL DEFAULT 0,
    imagen VARCHAR(255),
    activo TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 3. TABLA: proveedores
-- ============================================================
CREATE TABLE IF NOT EXISTS proveedores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    contacto VARCHAR(100),
    telefono VARCHAR(20),
    email VARCHAR(100),
    direccion TEXT,
    activo TINYINT(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 4. TABLA: promociones
-- ============================================================
CREATE TABLE IF NOT EXISTS promociones (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(200) NOT NULL,
    descripcion TEXT,
    tipo ENUM('porcentaje', 'fijo', '2x1', 'volumen') NOT NULL DEFAULT 'porcentaje',
    valor DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    productos_aplicables JSON,
    todos_productos TINYINT(1) DEFAULT 0,
    compra_minima DECIMAL(10,2) DEFAULT 0.00,
    cantidad_minima INT DEFAULT 0,
    fecha_inicio DATETIME NOT NULL,
    fecha_fin DATETIME NOT NULL,
    activa TINYINT(1) DEFAULT 1,
    icono VARCHAR(100),
    color VARCHAR(20),
    stock_limitado TINYINT(1) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 5. TABLA: ventas
-- ============================================================
CREATE TABLE IF NOT EXISTS ventas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    producto_id INT,
    producto_nombre VARCHAR(150),
    cantidad INT NOT NULL DEFAULT 1,
    precio_unitario DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    subtotal DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    descuento DECIMAL(10,2) DEFAULT 0.00,
    descuento_porcentaje DECIMAL(5,2) DEFAULT 0.00,
    vendedor VARCHAR(100),
    vendedor_id INT,
    cliente VARCHAR(100),
    cliente_id INT,
    cliente_nit VARCHAR(30),
    fecha DATE NOT NULL,
    hora TIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 6. TABLA: movimientos_inventario
-- ============================================================
CREATE TABLE IF NOT EXISTS movimientos_inventario (
    id INT AUTO_INCREMENT PRIMARY KEY,
    producto_id INT,
    producto_nombre VARCHAR(150),
    tipo ENUM('entrada', 'salida', 'ajuste') NOT NULL,
    cantidad INT NOT NULL,
    stock_anterior INT NOT NULL DEFAULT 0,
    stock_nuevo INT NOT NULL DEFAULT 0,
    motivo TEXT,
    usuario VARCHAR(100),
    fecha DATE NOT NULL,
    hora TIME NOT NULL,
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 7. TABLA: kardex
-- ============================================================
CREATE TABLE IF NOT EXISTS kardex (
    id INT AUTO_INCREMENT PRIMARY KEY,
    producto_id INT NOT NULL,
    fecha DATETIME NOT NULL,
    tipo VARCHAR(50) NOT NULL,
    entrada DECIMAL(10,2) DEFAULT 0.00,
    salida DECIMAL(10,2) DEFAULT 0.00,
    saldo DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    motivo TEXT,
    usuario VARCHAR(100),
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 8. TABLA: solicitudes_reposicion
-- ============================================================
CREATE TABLE IF NOT EXISTS solicitudes_reposicion (
    id INT AUTO_INCREMENT PRIMARY KEY,
    producto_id INT,
    producto_nombre VARCHAR(150),
    cantidad INT NOT NULL DEFAULT 0,
    stock_actual INT NOT NULL DEFAULT 0,
    stock_minimo INT NOT NULL DEFAULT 0,
    proveedor_id INT,
    motivo TEXT,
    observaciones TEXT,
    urgencia ENUM('baja', 'media', 'alta', 'critica') NOT NULL DEFAULT 'media',
    estado ENUM('pendiente', 'aprobada', 'rechazada', 'en_compra', 'recibida') NOT NULL DEFAULT 'pendiente',
    solicitante VARCHAR(100),
    fecha_solicitud TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_respuesta DATETIME,
    responsable VARCHAR(100),
    cantidad_aprobada INT,
    motivo_rechazo TEXT,
    fecha_recepcion DATETIME,
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 9. TABLA: compras
-- ============================================================
CREATE TABLE IF NOT EXISTS compras (
    id INT AUTO_INCREMENT PRIMARY KEY,
    solicitud_id INT,
    producto_id INT,
    producto_nombre VARCHAR(150),
    cantidad INT NOT NULL DEFAULT 0,
    proveedor_id INT,
    proveedor_nombre VARCHAR(150),
    factura_numero VARCHAR(50),
    costo_unitario DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    estado VARCHAR(50) DEFAULT 'pendiente',
    fecha_orden DATE,
    fecha_pago DATE,
    fecha_recepcion DATE,
    recibido_por VARCHAR(100),
    observaciones TEXT,
    FOREIGN KEY (solicitud_id) REFERENCES solicitudes_reposicion(id) ON DELETE SET NULL,
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE SET NULL,
    FOREIGN KEY (proveedor_id) REFERENCES proveedores(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 10. TABLA: pedidos
-- ============================================================
CREATE TABLE IF NOT EXISTS pedidos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cliente_id INT,
    cliente_nombre VARCHAR(150),
    productos JSON NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    iva DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    estado VARCHAR(50) DEFAULT 'pendiente',
    fecha DATE NOT NULL,
    hora TIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cliente_id) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 11. TABLA: configuracion
-- ============================================================
CREATE TABLE IF NOT EXISTS configuracion (
    id INT AUTO_INCREMENT PRIMARY KEY,
    clave VARCHAR(100) NOT NULL UNIQUE,
    valor JSON NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 12. TABLA: bitacora
-- ============================================================
CREATE TABLE IF NOT EXISTS bitacora (
    id INT AUTO_INCREMENT PRIMARY KEY,
    fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    usuario VARCHAR(100),
    accion VARCHAR(255) NOT NULL,
    detalle TEXT,
    ip VARCHAR(45)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 13. TABLA: facturas
-- ============================================================
CREATE TABLE IF NOT EXISTS facturas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tipo ENUM('venta', 'compra') NOT NULL,
    numero_factura VARCHAR(50) NOT NULL,
    codigo_control VARCHAR(100),
    cliente_nombre VARCHAR(150),
    cliente_nit VARCHAR(30),
    vendedor VARCHAR(100),
    productos JSON,
    subtotal DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    iva DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    fecha DATE NOT NULL,
    hora TIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 14. TABLA: historial_precios
-- ============================================================
CREATE TABLE IF NOT EXISTS historial_precios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    producto_id INT NOT NULL,
    precio_anterior DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    precio_nuevo DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    usuario VARCHAR(100),
    fecha DATETIME NOT NULL,
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- INSERTS: DATOS DE PRUEBA
-- ============================================================
-- IMPORTANTE: Si la base de datos ya existe, ejecutar manualmente:
--   ALTER TABLE compras ADD COLUMN fecha_pago DATE AFTER fecha_orden;
--   ALTER TABLE solicitudes_reposicion ADD COLUMN proveedor_id INT AFTER stock_minimo;
-- ============================================================

-- --------------------------------------------------
-- 5 USUARIOS PREDEFINIDOS
-- --------------------------------------------------
INSERT INTO usuarios (username, password, nombre, email, telefono, rol, activo) VALUES
('admin', '$2b$10$abcdefghijklmnopqrstuvABCDEFGHIJKLMNOPQRSTUVWXYZ123456', 'Administrador del Sistema', 'admin@comercializadora.xyz', '70123456', 'admin', 1),
('vendedor', '$2b$10$bcdefghijklmnopqrstuvwBCDEFGHIJKLMNOPQRSTUVWXYZ1234567', 'Carlos Vendedor', 'vendedor@comercializadora.xyz', '71234567', 'vendedor', 1),
('cliente', '$2b$10$cdefghijklmnopqrstuvwxCDEFGHIJKLMNOPQRSTUVWXYZ12345678', 'María Cliente', 'cliente@comercializadora.xyz', '72345678', 'cliente', 1),
('almacen', '$2b$10$defghijklmnopqrstuvwxyDEFGHIJKLMNOPQRSTUVWXYZ123456789', 'Pedro Almacén', 'almacen@comercializadora.xyz', '73456789', 'almacen', 1),
('gerente', '$2b$10$efghijklmnopqrstuvwxyzEFGHIJKLMNOPQRSTUVWXYZ1234567890', 'Laura Gerente', 'gerente@comercializadora.xyz', '74567890', 'gerente', 1);

-- --------------------------------------------------
-- CONFIGURACION DEL SISTEMA
-- --------------------------------------------------
INSERT INTO configuracion (clave, valor) VALUES
('descuentos_tiempo_cliente', '{"1": 10, "3": 15, "5": 20}'),
('comision_vendedor', '{"porcentaje": 5}');
