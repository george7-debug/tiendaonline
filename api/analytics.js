const { estaAutenticado } = require("../lib/auth");

// Trae un resumen de visitas de los últimos 30 días desde la API pública
// de Vercel Web Analytics (vercel.com/docs/analytics/web-analytics-api).
// El token nunca llega al navegador: se guarda como variable de entorno
// y esta función la usa desde el servidor para consultar en tu nombre.

async function consultarVercel(ruta, parametros, token) {

    const respuesta = await fetch(`https://api.vercel.com/v1/query/web-analytics/${ruta}?${parametros}`, {
        headers: { Authorization: `Bearer ${token}` },
    });

    if (!respuesta.ok) {
        const texto = await respuesta.text().catch(() => "");
        throw new Error(`Vercel respondió ${respuesta.status} en "${ruta}": ${texto.slice(0, 200)}`);
    }

    return respuesta.json();

}

// Cada categoría se consulta por separado y con su propio try/catch: si
// el nombre exacto de un campo no es el que espera la API de Vercel (hay
// varias formas posibles de llamarlos), esa categoría puntual queda en
// null y las demás igual se muestran -- en vez de que un solo nombre
// incorrecto tumbe toda la pestaña de Visitas.
async function consultarCategoria(campo, base, token, limite = 8) {
    try {
        const parametros = new URLSearchParams(base);
        parametros.set("by", campo);
        parametros.set("limit", String(limite));
        return await consultarVercel("visits/aggregate", parametros, token);
    } catch (error) {
        console.error(`No se pudo consultar "${campo}":`, error.message);
        return null;
    }
}

module.exports = async function handler(req, res) {

    if (req.method !== "GET") {
        res.setHeader("Allow", "GET");
        return res.status(405).json({ error: "Método no permitido" });
    }

    if (!estaAutenticado(req)) {
        return res.status(401).json({ error: "Necesitas iniciar sesión." });
    }

    const token = process.env.VERCEL_ANALYTICS_TOKEN;
    const projectId = process.env.VERCEL_PROJECT_ID;
    const teamId = process.env.VERCEL_TEAM_ID; // opcional, solo si el proyecto es de un team

    if (!token || !projectId) {
        return res.status(500).json({
            error: "Faltan las variables VERCEL_ANALYTICS_TOKEN y/o VERCEL_PROJECT_ID en Vercel (Settings -> Environment Variables).",
        });
    }

    const hoy = new Date();
    const hace30dias = new Date(hoy.getTime() - 30 * 24 * 60 * 60 * 1000);
    const desde = hace30dias.toISOString().slice(0, 10);
    const hasta = hoy.toISOString().slice(0, 10);

    const base = new URLSearchParams({ projectId, since: desde, until: hasta });
    if (teamId) base.set("teamId", teamId);

    try {

        const porDia = new URLSearchParams(base);
        porDia.set("by", "day");

        const porPagina = new URLSearchParams(base);
        porPagina.set("by", "requestPath");
        porPagina.set("limit", "10");

        const [visitasPorDia, paginasMasVistas, referrers, paises, dispositivos, navegadores, sistemasOperativos] = await Promise.all([
            consultarVercel("visits/aggregate", porDia, token),
            consultarVercel("visits/aggregate", porPagina, token),
            consultarCategoria("referrerHostname", base, token),
            consultarCategoria("country", base, token),
            consultarCategoria("deviceType", base, token),
            consultarCategoria("browserName", base, token),
            consultarCategoria("osName", base, token),
        ]);

        return res.status(200).json({
            desde, hasta, visitasPorDia, paginasMasVistas,
            referrers, paises, dispositivos, navegadores, sistemasOperativos,
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: error.message });
    }

};
