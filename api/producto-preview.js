const { sql } = require("../lib/db");
const { formatearProducto } = require("../lib/productos");
const { leerConfiguracion } = require("../lib/configuracion");

// Las apps que arman la vista previa (WhatsApp, Facebook...) necesitan
// una URL absoluta para la foto, no una ruta relativa como
// "assets/img/...". El dominio se toma de la propia petición, así que la
// tienda funciona igual con cualquier dirección (o dominio propio).
function dominioDe(req) {
    const host = req.headers["x-forwarded-host"] || req.headers.host || "";
    return host ? `https://${host}` : "";
}

function escaparHTML(texto) {
    return String(texto ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

// Esta función NO es la página del producto en sí -- es solo una
// "tarjeta de presentación" para cuando se comparte un link. Cuando el
// botón de compartir (assets/js/app.js) arma la URL, apunta aquí en vez
// de a producto.html directamente. Esta página:
//   1. Trae los datos reales del producto (nombre, foto) y los pone en
//      las etiquetas Open Graph / Twitter Card -- que es lo que leen
//      WhatsApp/Facebook para armar la vista previa con imagen.
//   2. Redirige de inmediato a la persona a producto.html?id=X (la
//      página real, interactiva) -- las apps que arman vistas previas
//      no ejecutan JavaScript, así que nunca "siguen" esa redirección,
//      solo leen las etiquetas y se quedan ahí.
module.exports = async function handler(req, res) {

    const id = Number(req.query.id);
    const urlDestino = Number.isInteger(id) && id > 0 ? `/producto.html?id=${id}` : "/producto.html";

    let producto = null;

    if (Number.isInteger(id) && id > 0) {
        try {
            const { rows } = await sql`SELECT * FROM productos WHERE id = ${id}`;
            if (rows.length > 0) producto = formatearProducto(rows[0]);
        } catch (error) {
            console.error("No se pudo cargar el producto para la vista previa:", error);
        }
    }

    res.setHeader("Content-Type", "text/html; charset=utf-8");

    // Producto no encontrado (o id inválido): redirige sin etiquetas
    // especiales, no hay nada específico que mostrar.
    if (!producto) {
        return res.status(200).send(
            `<!DOCTYPE html><html><head><meta http-equiv="refresh" content="0;url=${urlDestino}">` +
            `<script>window.location.replace(${JSON.stringify(urlDestino)});</script></head><body></body></html>`
        );
    }

    const DOMINIO = dominioDe(req);
    const config = await leerConfiguracion();
    const nombreTienda = escaparHTML(config.nombre || "Tienda Online");
    const nombre = escaparHTML(producto.nombre);
    const tituloCompleto = `${nombre} | ${nombreTienda}`;

    const descripcionOriginal = producto.descripcion?.trim()
        || `${producto.marca} · ${producto.categoria} · L ${producto.precio.toFixed(2)}`;
    const descripcion = escaparHTML(descripcionOriginal.slice(0, 200));

    const primeraFoto = producto.colores?.[0]?.imagenes?.[0] || "assets/img/banners/banner1.jpg";
    const imagen = /^https?:\/\//.test(primeraFoto)
        ? primeraFoto
        : `${DOMINIO}/${String(primeraFoto).replace(/^\//, "")}`;

    const urlCanonica = `${DOMINIO}${urlDestino}`;

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${tituloCompleto}</title>

    <meta property="og:type" content="product">
    <meta property="og:site_name" content="${nombreTienda}">
    <meta property="og:title" content="${tituloCompleto}">
    <meta property="og:description" content="${descripcion}">
    <meta property="og:image" content="${imagen}">
    <meta property="og:url" content="${urlCanonica}">

    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${tituloCompleto}">
    <meta name="twitter:description" content="${descripcion}">
    <meta name="twitter:image" content="${imagen}">

    <meta http-equiv="refresh" content="0;url=${urlDestino}">
    <script>window.location.replace(${JSON.stringify(urlDestino)});</script>
</head>
<body>
    <p>Redirigiendo a <a href="${urlDestino}">${nombre}</a>...</p>
</body>
</html>`;

    return res.status(200).send(html);

};
