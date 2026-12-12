-- ======================================================
-- Tienda Online — esquema de base de datos
-- ======================================================
-- "colores" queda en una sola columna JSONB porque su forma
-- (nombre, código, arreglo de imágenes, arreglo de tallas con
-- stock) es exactamente la misma estructura anidada que ya
-- usaba assets/js/productos.js. Guardarla tal cual evita tener
-- que hacer JOINs entre 3-4 tablas solo para armar un producto,
-- y el resto del sitio (app.js, catalogo.js, carrito.js...)
-- sigue recibiendo el mismo formato de siempre.

CREATE TABLE IF NOT EXISTS productos (
    id          SERIAL PRIMARY KEY,
    nombre      TEXT NOT NULL,
    categoria   TEXT NOT NULL,
    marca       TEXT NOT NULL,
    codigo      TEXT,
    precio      NUMERIC NOT NULL,
    descuento   NUMERIC NOT NULL DEFAULT 0,
    descripcion TEXT,
    material    TEXT,
    nuevo       BOOLEAN NOT NULL DEFAULT false,
    oferta      BOOLEAN NOT NULL DEFAULT false,
    vendido     BOOLEAN NOT NULL DEFAULT false,
    estrellas   INTEGER NOT NULL DEFAULT 5,
    colores     JSONB NOT NULL DEFAULT '[]'::jsonb,
    creado_en   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Suscriptores del formulario "Recibe nuestras promociones" del inicio.
-- El email es único para no guardar el mismo correo repetido si alguien
-- se suscribe más de una vez sin querer.
CREATE TABLE IF NOT EXISTS suscriptores (
    id          SERIAL PRIMARY KEY,
    email       TEXT NOT NULL UNIQUE,
    creado_en   TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Intentos de login fallidos, para bloquear temporalmente después de
-- varios seguidos (protección contra que alguien intente adivinar la
-- contraseña a la fuerza). Se guarda por IP, no por usuario -- no hay
-- "usuarios" individuales en este sistema, solo dos contraseñas de rol.
CREATE TABLE IF NOT EXISTS intentos_login (
    id          SERIAL PRIMARY KEY,
    ip          TEXT NOT NULL,
    creado_en   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Bitácora: qué hizo quién (admin o superusuario) sobre los productos.
-- Solo el superusuario puede leerla (ver lib/auth.js -> esSuperusuario).
CREATE TABLE IF NOT EXISTS bitacora (
    id               SERIAL PRIMARY KEY,
    rol              TEXT NOT NULL,          -- 'admin' o 'superusuario'
    accion           TEXT NOT NULL,          -- 'crear' | 'editar' | 'eliminar'
    producto_id      INTEGER,
    producto_nombre  TEXT,
    detalles         TEXT,                   -- resumen legible de qué cambió
    creado_en        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Pedidos: se guarda un registro cada vez que alguien le da a "Finalizar
-- pedido por WhatsApp" en el carrito (ver assets/js/carrito.js). No
-- reemplaza el pedido real por WhatsApp, es solo para poder ver después
-- qué se pidió y cuánto, sin depender de revisar el chat.
CREATE TABLE IF NOT EXISTS pedidos (
    id          SERIAL PRIMARY KEY,
    items       JSONB NOT NULL,
    total       NUMERIC NOT NULL,
    metodo_pago TEXT NOT NULL DEFAULT 'whatsapp', -- 'transferencia' | 'paypal' | 'whatsapp'
    estado      TEXT NOT NULL DEFAULT 'pendiente', -- 'pendiente' | 'confirmado' | 'enviado' | 'entregado' | 'cancelado'
    creado_en   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Por si la tabla "pedidos" ya existía de antes de agregar estas columnas
-- (IF NOT EXISTS hace que sea seguro correr esto las veces que sea).
ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS estado TEXT NOT NULL DEFAULT 'pendiente';
ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS metodo_pago TEXT NOT NULL DEFAULT 'whatsapp';


-- Configuración de la tienda (nombre, logo, contactos, redes, banco).
-- Se edita desde la pestaña "Configuración" del panel superusuario, así
-- que cambiar de negocio no requiere tocar código. Clave -> valor.
CREATE TABLE IF NOT EXISTS configuracion (
    clave       TEXT PRIMARY KEY,
    valor       TEXT NOT NULL DEFAULT '',
    actualizado TIMESTAMPTZ NOT NULL DEFAULT now()
);
