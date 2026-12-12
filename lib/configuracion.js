const { sql } = require("./db");

// Claves que se guardan en la tabla "configuracion". PUBLICAS las ve
// cualquiera (se usan para pintar el sitio); PRIVADAS solo las ve el
// superusuario o salen por /api/pago-info (los datos de pago ya eran
// públicos para quien está comprando).
const CLAVES_PUBLICAS = ["nombre", "logo_url", "whatsapp", "correo", "facebook", "instagram", "tiktok"];
const CLAVES_PAGO = ["banco_nombre", "banco_tipo_cuenta", "banco_numero", "banco_titular", "paypal_usuario"];
const CLAVES_URL = ["facebook", "instagram", "tiktok", "logo_url"];

async function asegurarTabla() {
    await sql`
        CREATE TABLE IF NOT EXISTS configuracion (
            clave       TEXT PRIMARY KEY,
            valor       TEXT NOT NULL DEFAULT '',
            actualizado TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    `;
}

// Devuelve { clave: valor }. Si la tabla todavía no existe (tienda recién
// creada, antes de "Inicializar base de datos") devuelve {} en vez de
// romper: el sitio sigue funcionando con los textos que trae por defecto.
async function leerConfiguracion() {
    try {
        const { rows } = await sql`SELECT clave, valor FROM configuracion`;
        const resultado = {};
        rows.forEach(f => { resultado[f.clave] = f.valor; });
        return resultado;
    } catch (error) {
        return {};
    }
}

// "8746-2985" -> "50487462985"; "+504 8746-2985" -> "50487462985".
function normalizarWhatsapp(texto) {
    const digitos = String(texto || "").replace(/\D/g, "");
    if (!digitos) return "";
    return digitos.length === 8 ? "504" + digitos : digitos;
}

function formatearWhatsapp(digitos) {
    if (!digitos) return "";
    if (digitos.startsWith("504") && digitos.length === 11) {
        return `+504 ${digitos.slice(3, 7)}-${digitos.slice(7)}`;
    }
    return "+" + digitos;
}

module.exports = {
    CLAVES_PUBLICAS, CLAVES_PAGO, CLAVES_URL,
    asegurarTabla, leerConfiguracion, normalizarWhatsapp, formatearWhatsapp,
};
