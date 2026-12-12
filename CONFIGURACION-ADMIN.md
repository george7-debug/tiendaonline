# Panel admin — guía de configuración (Jasyam HN 2.0)

Esta versión agrega un panel de administración (`/admin.html`) para
agregar, editar y borrar productos sin tocar código ni subir fotos a mano
a una carpeta. Sigue estos pasos una sola vez para dejarlo funcionando.

## 1. Sube este proyecto a tu repositorio de GitHub

Reemplaza el contenido de tu repo actual por esta versión (o haz el merge
de los archivos nuevos) y haz push. Vercel va a desplegar automáticamente,
pero el panel **no va a funcionar todavía** hasta terminar los pasos de
abajo (le faltan la base de datos y las contraseñas).

## 2. Conecta una base de datos Postgres

1. Entra a tu proyecto en [vercel.com](https://vercel.com) → pestaña **Storage**.
2. Clic en **Create Database** → elige **Postgres** (Neon, viene con capa gratis).
3. Dale un nombre (ej. `jasyamhn-db`) y créala.
4. En la pantalla siguiente, **Connect Project** → selecciona tu proyecto
   `jasyamhn-store` → Environment: marca **todas** (Production, Preview,
   Development).

Con esto Vercel ya agregó solita la variable `POSTGRES_URL` a tu proyecto.

## 3. Conecta almacenamiento para las fotos (Vercel Blob)

1. Misma pestaña **Storage** → **Create Database** → elige **Blob**.
2. Nómbralo (ej. `jasyamhn-fotos`) y créalo.
3. **Connect Project** → tu proyecto → todos los ambientes, igual que arriba.

Esto agrega la variable `BLOB_READ_WRITE_TOKEN` automáticamente.

## 4. Configura las contraseñas del panel y la clave de sesión

En tu proyecto de Vercel: **Settings → Environment Variables**, agrega:

| Nombre               | Valor                                                                 |
|-----------------------|------------------------------------------------------------------------|
| `ADMIN_PASSWORD`      | La contraseña del panel admin (agregar/editar/borrar productos). Que sea larga. |
| `SUPERUSER_PASSWORD`  | Otra contraseña distinta, para el superusuario (ve además la actividad y los pedidos). Opcional. |
| `SESSION_SECRET`      | Una cadena aleatoria larga (ver cómo generarla abajo).                  |

Ambas contraseñas se escriben en la **misma** pantalla (`login.html`) — el
sistema detecta sola cuál de las dos escribiste y te lleva a la vista que
corresponde. Si no configuras `SUPERUSER_PASSWORD`, esa puerta
simplemente no existe: solo funciona el login de admin normal.

Para generar `SESSION_SECRET`, en cualquier terminal con Node instalado:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copia lo que imprima y pégalo como valor de esa variable. Marca los tres
ambientes (Production, Preview, Development) para ambas variables.

## 5. Vuelve a desplegar

Después de agregar las variables de entorno, hazle **Redeploy** al último
deployment en Vercel (las variables nuevas no aplican hasta el próximo
deploy). Deployments → los tres puntos del último → **Redeploy**.

## 6. Sube tus productos actuales a la base de datos (una sola vez)

Esto se corre desde tu computadora, no desde Vercel:

```bash
npm install -g vercel        # si no lo tienes ya
vercel login
vercel link                  # conecta esta carpeta con tu proyecto de Vercel
vercel env pull .env.local   # trae las variables reales a tu computadora
npm install
npm run migrar-productos
```

Vas a ver en la terminal la lista de tus productos actuales subiéndose uno
por uno. Cuando termine, ya están en la base de datos y `assets/js/productos.js`
(ahora movido a `scripts/productos-iniciales.js`) deja de hacer falta —
puedes borrarlo si quieres, pero no molesta si lo dejas.

## 7. Entra al panel

Ve a `tu-dominio.vercel.app/login.html`, escribe la contraseña que pusiste
en `ADMIN_PASSWORD`, y ya estás dentro de `/admin.html`. El ícono de
personita del navbar de la tienda también te va a llevar directo ahí una
vez que inicies sesión.

---

## Métodos de pago en el carrito

El carrito ahora ofrece 3 formas de pagar: **transferencia bancaria** y
**PayPal** como principales, y **coordinar por WhatsApp** como opción
secundaria (para quien prefiera pago contra entrega u otro arreglo).

Para que aparezcan la transferencia y PayPal, agrega estas variables en
**Settings → Environment Variables** (marcando Production y Preview):

| Nombre                    | Valor                                              |
|----------------------------|-----------------------------------------------------|
| `PAGO_BANCO_NOMBRE`        | Nombre del banco (ej. "Banco Atlántida")             |
| `PAGO_BANCO_TIPO_CUENTA`   | Ej. "Cuenta de ahorros" o "Cuenta corriente"          |
| `PAGO_BANCO_NUMERO`        | Tu número de cuenta                                   |
| `PAGO_BANCO_TITULAR`       | El nombre a quien está la cuenta                       |
| `PAGO_PAYPAL_USUARIO`      | Tu usuario de paypal.me (lo que va después de `paypal.me/`) |
| `PAGO_TASA_CAMBIO_USD`     | Opcional — ver nota abajo, ya no hace falta llenarla         |

Si dejas alguna vacía, esa opción de pago simplemente no se muestra en el
carrito (no rompe nada, solo se oculta). Después de agregarlas, redeploy
para que tomen efecto — igual que con las demás variables.

**Sobre el tipo de cambio:** PayPal no maneja Lempiras (HNL no está entre
sus monedas soportadas), así que el total del carrito se convierte a
dólares antes de armar el link de pago. Esa conversión se hace con el
**tipo de cambio del día**, que se trae automáticamente de un servicio
gratuito (`open.er-api.com`) — no tienes que actualizar nada tú mismo.
`PAGO_TASA_CAMBIO_USD` solo se usa como respaldo si ese servicio llegara
a fallar algún día (si la dejas vacía, el respaldo es 26.8).

**Cómo funciona en la práctica:** ninguna de las dos opciones verifica el
pago automáticamente (no hay pasarela de por medio) — el cliente
transfiere o paga por PayPal, y luego confirma enviando el comprobante
por WhatsApp. El pedido igual queda registrado en `/super.html` con el
método que eligió, para que tengas trazabilidad de todo.

---

## Panel superusuario (actividad y pedidos)

Si configuraste `SUPERUSER_PASSWORD`, entra a `/login.html` con esa
contraseña en vez de la de admin. Vas a caer en `/admin.html` igual (el
superusuario también puede gestionar productos), pero vas a ver un botón
extra arriba: **"Actividad y pedidos"**, que te lleva a `/super.html` con
dos pestañas:

- **Actividad**: cada vez que alguien crea, edita o borra un producto
  queda un registro con fecha, quién lo hizo (admin o superusuario) y qué
  cambió exactamente (por ejemplo "precio: L850.00 → L750.00").
- **Pedidos**: cada vez que alguien le da a "Finalizar pedido por
  WhatsApp" en el carrito, queda un registro de qué pidió y el total —
  no reemplaza el pedido real (que sigue llegando por WhatsApp), es solo
  para poder revisar después qué se vendió sin depender del chat.

La primera vez que entres a `/super.html`, si las tablas de la base de
datos todavía no existen, va a aparecer un botón de **"Preparar base de
datos"** — es el mismo botón de un clic que usaste la primera vez con los
productos, solo que ahora prepara las tablas de actividad y pedidos.

---

## Notas importantes

- **Nadie más ve esto.** El resto de la tienda (catálogo, carrito,
  favoritos) sigue siendo 100% pública y no necesita cuenta para nada.
- **Tamaño de fotos:** el límite es de 4MB por foto (por cómo funcionan
  las funciones de Vercel). Si una foto es más pesada, comprímela antes
  de subirla — herramientas como [squoosh.app](https://squoosh.app) o
  simplemente exportar en menor calidad desde el celular funcionan bien.
- **Las contraseñas nunca quedan en el código ni en GitHub.** Viven solo
  como variables de entorno en Vercel.
- Si algún día quieres cambiar cualquiera de las dos contraseñas, solo
  edita `ADMIN_PASSWORD` o `SUPERUSER_PASSWORD` en Vercel y vuelve a
  desplegar (esto cierra automáticamente cualquier sesión vieja, porque
  usan la misma clave para firmarse).
