# Tienda Online

Tienda en línea de ropa y accesorios para hombres y mujeres, pensada para
pequeños negocios de moda en Honduras que gestionan sus pedidos por
WhatsApp. El sitio público (`index.html`, `catalogo.html`, `producto.html`...)
sigue siendo HTML/CSS/JS plano, sin build ni framework — pero los
productos, pedidos, suscriptores y toda la actividad del panel viven en
una base de datos real (Postgres), con fotos en Vercel Blob y un panel
propio con dos roles (`/admin.html` y `/super.html`).

## 🚀 Cómo verla

**Para solo navegar la tienda** (sin panel admin), es estático de verdad:
abre `index.html` en el navegador o sírvelo con cualquier servidor estático
— aunque las páginas no van a poder traer productos hasta que el proyecto
esté desplegado en Vercel con la base de datos conectada (ver más abajo),
porque los productos se piden a `/api/productos`.

**Para correrlo completo en tu computadora** (con el panel admin
funcionando):

```bash
npm install -g vercel   # si no lo tienes
vercel dev              # levanta el sitio + las funciones /api en local
```

## ⚙️ Panel admin y superusuario

Ver **[`CONFIGURACION-ADMIN.md`](./CONFIGURACION-ADMIN.md)** para la guía
paso a paso de cómo conectar la base de datos, las fotos, los métodos de
pago y las visitas en Vercel (se hace una sola vez, desde el dashboard,
sin tocar código).

Hay dos roles, ambos entran por `/login.html` (cada uno con su propia
contraseña, `ADMIN_PASSWORD` y `SUPERUSER_PASSWORD`):

| | **admin** | **superusuario** |
|---|---|---|
| Crear / editar / borrar productos | ✅ | ✅ |
| Ver Pedidos, Suscriptores, Visitas | ✅ (solo consulta) | ✅ |
| Ver la Actividad (bitácora) | ❌ | ✅ |
| Borrar historiales (Pedidos/Suscriptores/Actividad) | ❌ | ✅ |
| Editar el código de un producto ya creado | ❌ | ✅ |

El código de cada producto (ej. `SA-001`) se genera solo a partir de la
marca al crearlo — nadie lo escribe a mano ahí. Solo el superusuario puede
corregirlo después, editando el producto.

## 💳 Métodos de pago

El carrito ofrece tres formas de pagar: **transferencia bancaria** y
**PayPal** (configurables con variables de entorno, ver `.env.example`),
más **coordinar por WhatsApp** como opción secundaria. PayPal convierte el
total de Lempiras a dólares con el tipo de cambio del día (automático, sin
que tengas que actualizar nada).

## 📁 Estructura del proyecto

```
Tienda-Online/
├── index.html, catalogo.html, producto.html, favorito.html,
│   carrito.html, contacto.html, nosotros.html, politicas.html, 404.html
│                              Páginas públicas de la tienda
├── login.html                 Inicio de sesión (admin o superusuario)
├── admin.html                  Panel admin (productos)
├── super.html                   Panel superusuario (actividad, pedidos,
│                                 suscriptores, visitas)
│
├── api/                        Funciones serverless (Vercel) -- 11 en
│   │                            total, por debajo del límite de 12 del
│   │                            plan gratis
│   ├── auth/
│   │   └── [accion].js          POST login / POST logout / GET sesion
│   │                            (las 3 fusionadas en un solo archivo)
│   ├── productos/
│   │   ├── index.js              GET (pública, lista todo) / POST (crear,
│   │   │                         código autogenerado por marca)
│   │   └── [id].js                GET / PUT / DELETE de un producto puntual
│   ├── upload.js                 POST -> sube una foto a Vercel Blob
│   ├── bitacora.js                GET / POST (registrar export) / DELETE,
│   │                              todo exclusivo del superusuario salvo
│   │                              el registro automático desde el server
│   ├── pedidos.js                  POST (pública) / GET / PATCH (estado) /
│   │                               DELETE (superusuario)
│   ├── newsletter.js                POST (pública, suscribirse) / GET /
│   │                                DELETE (superusuario)
│   ├── pago-info.js                  GET pública -- datos bancarios/PayPal
│   │                                 configurados por variables de entorno
│   ├── analytics.js                   GET, consulta la API de Vercel Web
│   │                                  Analytics (pestaña Visitas)
│   ├── producto-preview.js             Vista previa con foto real del
│   │                                   producto al compartir por WhatsApp
│   └── setup.js                        POST -> crea/actualiza las tablas
│
├── lib/                          Código compartido entre funciones de /api
│   ├── db.js                      Cliente de Postgres
│   ├── auth.js                     Cookie de sesión firmada (HMAC), con
│   │                                rol admin/superusuario
│   ├── productos.js                 Formateo, validación, y generador de
│   │                                 código automático por marca
│   ├── bitacora.js                   Registra acciones en la bitácora
│   └── rate-limit.js                  Bloqueo temporal tras varios
│                                       intentos de login fallidos
│
├── db/
│   └── schema.sql                 Esquema de las tablas: productos,
│                                   bitacora, pedidos, suscriptores,
│                                   intentos_login
│
├── assets/
│   ├── css/
│   │   ├── variables.css           Paleta de colores, radios, sombras
│   │   ├── style.css                Estilos generales del sitio
│   │   ├── components.css           Componentes reutilizables (carrito,
│   │   │                            toasts, modal de confirmación...)
│   │   ├── animations.css           Animaciones (fade-in, pulse...)
│   │   ├── responsive.css           Ajustes para tablet y móvil
│   │   └── admin.css                 Estilos del panel admin y superusuario
│   ├── js/
│   │   ├── productos-cargar.js       Trae los productos desde /api/productos
│   │   ├── app.js                     Tarjetas de producto (inicio y favoritos)
│   │   ├── catalogo.js                 Búsqueda, filtros (dinámicos según
│   │   │                               los productos reales) y orden
│   │   ├── detalleproducto.js           Lógica de la página de producto
│   │   ├── carrito.js                    Carrito (sessionStorage), valida
│   │   │                                 stock, registra pedidos
│   │   ├── favoritos.js                   Favoritos (sessionStorage)
│   │   ├── sesion-admin.js                 Ajusta el ícono de cuenta del
│   │   │                                   navbar y activa el monitor de
│   │   │                                   inactividad si hay sesión
│   │   ├── inactividad.js                   Cierra sesión sola tras 10 min
│   │   │                                    sin actividad, en todo el sitio
│   │   ├── notificaciones.js                 Toasts y confirmaciones
│   │   │                                     propias (sin alert/confirm)
│   │   ├── sonidos.js                         Sonidos cortos de interfaz
│   │   │                                      (Web Audio API, sin archivos)
│   │   ├── newsletter.js                       Formulario "Recibe
│   │   │                                       promociones" del inicio
│   │   ├── admin.js                             Lógica del panel admin
│   │   ├── super.js                              Lógica del panel
│   │   │                                        superusuario
│   │   ├── buscador.js                            Buscador del navbar
│   │   ├── whatsapp.js                             Formulario de contacto
│   │   ├── slider.js                                Hero slider (Swiper)
│   │   └── layout.js                                 Altura del navbar fijo
│   ├── img/                Banners, categorías y logo (diseño fijo del
│   │                       sitio -- las fotos de productos van en Blob,
│   │                       no aquí)
│   └── fonts/                (vacío -- Google Fonts vía CDN)
├── package.json              Dependencias de las funciones (@vercel/postgres,
│                             @vercel/blob)
├── .env.example               Todas las variables de entorno que usa el
│                              proyecto, documentadas una por una
├── CONFIGURACION-ADMIN.md      Guía paso a paso para conectar todo en Vercel
└── README.md
```

## 🛠️ Tecnologías

- **Bootstrap 5.3** — grid y componentes base
- **Bootstrap Icons** — iconografía
- **Swiper** — carrusel del hero
- **AOS (Animate On Scroll)** — animaciones al hacer scroll
- **Google Fonts (Poppins)** — tipografía
- **Vercel Functions (Node.js)** — el backend (`/api`)
- **Vercel Postgres (Neon)** — base de datos
- **Vercel Blob** — almacenamiento de fotos de producto
- **Vercel Web Analytics** — estadísticas de visitas (pestaña Visitas)
- El sitio público sigue siendo JavaScript vanilla, sin build

## 🛒 Carrito, favoritos y stock

El carrito y los favoritos se guardan en `sessionStorage`: se mantienen
mientras navegas entre páginas, pero se borran al cerrar la pestaña o el
navegador (a propósito, no se usa `localStorage`). No dependen de la base
de datos ni de haber iniciado sesión. El carrito valida el stock real
contra la base de datos antes de dejar agregar/aumentar cantidad.

## 🔔 Notificaciones y sonidos

`notificaciones.js` reemplaza los `alert()`/`confirm()` del navegador por
toasts y modales con el estilo del sitio, en admin, superusuario y la
tienda pública. `sonidos.js` les agrega un sonido corto (sintetizado, sin
archivos de audio) a agregar/quitar del carrito o favoritos, y a los
avisos de éxito/error.

## 🔒 Seguridad

- Sesión: cookie firmada (HMAC-SHA256), 7 días, con el rol dentro del
  token firmado (no se puede alterar desde el navegador)
- Cierre automático de sesión tras 10 minutos de inactividad, en
  cualquier página del sitio (no solo en el panel)
- Bloqueo temporal de 15 minutos tras 5 contraseñas incorrectas seguidas
  desde la misma IP

## 📌 Número de WhatsApp

Ya no está escrito en el código: se configura en el panel superusuario (pestaña **Configuración**).
Mientras no haya uno configurado, los íconos de WhatsApp y el teléfono se ocultan y el carrito avisa
que todavía no se puede enviar el pedido.

---

## Configuración de la tienda (panel superusuario)

La pestaña **Configuración** del panel superusuario guarda en la base de datos (tabla `configuracion`):
nombre de la tienda, logo (sube a Blob), WhatsApp, correo, Facebook/Instagram/TikTok y datos de pago
(banco y PayPal). Las páginas leen esos valores con `assets/js/configuracion.js` (atributos `data-cfg`,
`data-cfg-href`, `data-cfg-src`), y `/api/pago-info` los usa antes que las variables `PAGO_*`
(que quedan solo como respaldo). Endpoint: `api/configuracion.js` (GET público, PUT solo superusuario).

Nota: el proyecto usa ahora las 12 funciones serverless que permite el plan Hobby de Vercel.
