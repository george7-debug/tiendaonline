const { sql } = require("./db");

const VENTANA_MINUTOS = 15;
const MAX_INTENTOS = 5;

// Todo aquí "falla abierto" a propósito: si la tabla de intentos todavía
// no existe (por ejemplo, recién se agregó esta función y nadie le ha
// dado clic a "Actualizar base de datos" todavía) o hay cualquier otro
// error de base de datos, NO se debe bloquear el login de alguien
// legítimo por un problema que no es culpa suya.

function obtenerIP(req) {
    return (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "IP desconocida";
}

async function estaBloqueada(ip) {
    try {
        const desde = new Date(Date.now() - VENTANA_MINUTOS * 60 * 1000).toISOString();
        const { rows } = await sql`
            SELECT COUNT(*) AS total FROM intentos_login
            WHERE ip = ${ip} AND creado_en > ${desde}
        `;
        return Number(rows[0].total) >= MAX_INTENTOS;
    } catch (error) {
        console.error("No se pudo revisar los intentos de login:", error);
        return false;
    }
}

async function registrarIntentoFallido(ip) {
    try {
        await sql`INSERT INTO intentos_login (ip) VALUES (${ip})`;
    } catch (error) {
        console.error("No se pudo registrar el intento de login fallido:", error);
    }
}

module.exports = { obtenerIP, estaBloqueada, registrarIntentoFallido, VENTANA_MINUTOS, MAX_INTENTOS };
