// ======================================================
// Autenticación (admin + superusuario)
// ======================================================
// Dos roles, cada uno con su propia contraseña guardada como
// variable de entorno en Vercel (nunca quedan escritas en el
// código ni en el repositorio):
//
//   - "admin": agrega, edita y borra productos.
//   - "superusuario": puede hacer todo lo del admin, y además
//     ve la bitácora de qué hizo el admin (o el superusuario)
//     y el registro de pedidos hechos por WhatsApp.
//
// La sesión es una cookie firmada con HMAC-SHA256, httpOnly
// (el JS del navegador no puede leerla) y con expiración. El
// rol va DENTRO del token firmado, así que no se puede alterar
// desde el navegador para hacerse pasar por superusuario.

const crypto = require("crypto");

const NOMBRE_COOKIE = "jasyamhn_admin_sesion";
const DURACION_SESION_MS = 7 * 24 * 60 * 60 * 1000; // 7 días

const ROLES_VALIDOS = ["admin", "superusuario"];

function obtenerSecreto() {
    const secreto = process.env.SESSION_SECRET;
    if (!secreto) {
        throw new Error(
            "Falta la variable de entorno SESSION_SECRET en Vercel (Settings -> Environment Variables)."
        );
    }
    return secreto;
}

function firmar(valor) {
    return crypto.createHmac("sha256", obtenerSecreto()).update(valor).digest("hex");
}

// Compara dos contraseñas sin filtrar por "cuánto tardó la comparación"
// (evita ataques de timing). Si las longitudes no calzan, igual compara
// contra algo del mismo tamaño para no revertir esa protección.
function contrasenasIguales(a, b) {
    const bufferA = Buffer.from(String(a));
    const bufferB = Buffer.from(String(b));
    if (bufferA.length !== bufferB.length) {
        crypto.timingSafeEqual(bufferA, Buffer.from(bufferA)); // igual "trabajo", resultado descartado
        return false;
    }
    return crypto.timingSafeEqual(bufferA, bufferB);
}

// A qué rol pertenece la contraseña que escribieron en login.html.
// null si no coincide con ninguna.
function rolDeContrasena(password) {
    if (process.env.SUPERUSER_PASSWORD && contrasenasIguales(password, process.env.SUPERUSER_PASSWORD)) {
        return "superusuario";
    }
    if (process.env.ADMIN_PASSWORD && contrasenasIguales(password, process.env.ADMIN_PASSWORD)) {
        return "admin";
    }
    return null;
}

function crearTokenSesion(rol) {
    const expira = Date.now() + DURACION_SESION_MS;
    const payload = `${rol}.${expira}`;
    const firma = firmar(payload);
    return `${payload}.${firma}`;
}

// Devuelve el rol si el token es válido (firma correcta y no vencido),
// o null si no lo es. El rol viaja DENTRO del token firmado, así que
// nadie puede editarlo desde afuera sin invalidar la firma.
function rolDeToken(token) {
    if (!token || typeof token !== "string") return null;

    const partes = token.split(".");
    if (partes.length !== 3) return null;

    const [rol, expira, firma] = partes;
    if (!ROLES_VALIDOS.includes(rol)) return null;
    if (!expira || Date.now() > Number(expira)) return null; // sesión vencida

    const firmaEsperada = firmar(`${rol}.${expira}`);
    if (!contrasenasIguales(firma, firmaEsperada)) return null;

    return rol;
}

function leerCookie(req, nombre) {
    const encabezado = req.headers.cookie;
    if (!encabezado) return null;
    const partes = encabezado.split(";").map(p => p.trim());
    for (const parte of partes) {
        const [clave, ...resto] = parte.split("=");
        if (clave === nombre) return decodeURIComponent(resto.join("="));
    }
    return null;
}

// Rol de la sesión actual: "admin" | "superusuario" | null (sin sesión).
function obtenerRol(req) {
    const token = leerCookie(req, NOMBRE_COOKIE);
    return rolDeToken(token);
}

// Cualquiera de los dos roles cuenta como "autenticado" (ambos pueden
// gestionar productos); para lo exclusivo del superusuario se usa
// esSuperusuario() en su lugar.
function estaAutenticado(req) {
    return obtenerRol(req) !== null;
}

function esSuperusuario(req) {
    return obtenerRol(req) === "superusuario";
}

function cookieDeInicioSesion(rol) {
    const token = crearTokenSesion(rol);
    const segundos = Math.floor(DURACION_SESION_MS / 1000);
    return `${NOMBRE_COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${segundos}`;
}

function cookieDeCierreSesion() {
    return `${NOMBRE_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

module.exports = {
    contrasenasIguales,
    rolDeContrasena,
    obtenerRol,
    estaAutenticado,
    esSuperusuario,
    cookieDeInicioSesion,
    cookieDeCierreSesion,
};
