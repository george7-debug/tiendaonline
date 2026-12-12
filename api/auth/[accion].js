// ======================================================
// /api/auth/[accion].js
// ======================================================
// Este único archivo atiende /api/auth/login, /api/auth/logout y
// /api/auth/sesion -- antes eran 3 archivos separados, pero el plan
// gratis de Vercel solo permite 12 funciones serverless por proyecto,
// así que se fusionaron en una (usando el nombre de archivo entre
// corchetes, Vercel manda aquí cualquier ruta con esa forma y el
// "accion" exacta llega en req.query.accion). Las URLs que ya usa el
// resto del sitio (login.html, admin.js, super.js, etc.) no cambiaron
// para nada, así que no hizo falta tocar ningún otro archivo.

const { rolDeContrasena, obtenerRol, cookieDeInicioSesion, cookieDeCierreSesion } = require("../../lib/auth");
const { registrarBitacora } = require("../../lib/bitacora");
const { obtenerIP, estaBloqueada, registrarIntentoFallido, VENTANA_MINUTOS } = require("../../lib/rate-limit");

async function manejarLogin(req, res) {

    if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return res.status(405).json({ error: "Método no permitido" });
    }

    if (!process.env.ADMIN_PASSWORD) {
        return res.status(500).json({
            error: "El servidor no tiene configurada la variable ADMIN_PASSWORD."
        });
    }

    const ip = obtenerIP(req);

    if (await estaBloqueada(ip)) {
        await registrarBitacora({
            rol: "desconocido",
            accion: "bloqueo_login",
            productoId: null,
            productoNombre: null,
            detalles: `Se bloqueó temporalmente el acceso desde ${ip} por demasiados intentos fallidos.`,
        });
        return res.status(429).json({
            error: `Demasiados intentos fallidos. Espera unos ${VENTANA_MINUTOS} minutos e intenta de nuevo.`,
        });
    }

    const { password } = req.body || {};

    if (!password || typeof password !== "string") {
        return res.status(400).json({ error: "Falta la contraseña." });
    }

    const rol = rolDeContrasena(password);

    if (!rol) {
        await registrarIntentoFallido(ip);
        return res.status(401).json({ error: "Contraseña incorrecta." });
    }

    await registrarBitacora({
        rol,
        accion: "inicio_sesion",
        productoId: null,
        productoNombre: null,
        detalles: `Inicio de sesión desde ${ip}`,
    });

    res.setHeader("Set-Cookie", cookieDeInicioSesion(rol));
    return res.status(200).json({ ok: true, rol });

}

async function manejarLogout(req, res) {

    if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return res.status(405).json({ error: "Método no permitido" });
    }

    const rol = obtenerRol(req);
    const motivo = req.body?.motivo === "inactividad" ? "inactividad" : "manual";

    if (rol) {
        await registrarBitacora({
            rol,
            accion: "cierre_sesion",
            productoId: null,
            productoNombre: null,
            detalles: motivo === "inactividad"
                ? "Sesión cerrada automáticamente por inactividad"
                : "Cierre de sesión manual",
        });
    }

    res.setHeader("Set-Cookie", cookieDeCierreSesion());
    return res.status(200).json({ ok: true });

}

async function manejarSesion(req, res) {

    if (req.method !== "GET") {
        res.setHeader("Allow", "GET");
        return res.status(405).json({ error: "Método no permitido" });
    }

    const rol = obtenerRol(req);
    return res.status(200).json({ admin: rol !== null, rol });

}

module.exports = async function handler(req, res) {

    const { accion } = req.query;

    if (accion === "login") return manejarLogin(req, res);
    if (accion === "logout") return manejarLogout(req, res);
    if (accion === "sesion") return manejarSesion(req, res);

    return res.status(404).json({ error: "Ruta no encontrada." });

};
