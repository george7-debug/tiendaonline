const { sql } = require("../lib/db");
const { estaAutenticado, esSuperusuario, obtenerRol } = require("../lib/auth");
const { registrarBitacora } = require("../lib/bitacora");

const SECCIONES_VALIDAS = ["Actividad", "Pedidos", "Suscriptores", "Inventario"];
const TIPOS_VALIDOS = ["csv", "impresion"];

module.exports = async function handler(req, res) {

    // POST /api/bitacora -> registra que alguien descargó un CSV o
    // imprimió/generó un PDF desde alguna sección. No es una acción
    // destructiva, así que tanto admin como superusuario pueden generar
    // este registro (a diferencia de crear/editar/eliminar productos,
    // que quedan registrados desde el servidor automáticamente, esto
    // avisa el propio navegador porque exportar/imprimir es 100% del
    // lado del cliente).
    if (req.method === "POST") {

        if (!estaAutenticado(req)) {
            return res.status(401).json({ error: "Necesitas iniciar sesión." });
        }

        const { seccion, tipo } = req.body || {};

        if (!SECCIONES_VALIDAS.includes(seccion) || !TIPOS_VALIDOS.includes(tipo)) {
            return res.status(400).json({ error: "Datos inválidos." });
        }

        await registrarBitacora({
            rol: obtenerRol(req),
            accion: "exportar",
            productoId: null,
            productoNombre: seccion,
            detalles: tipo === "csv" ? `Descargó el CSV de ${seccion}.` : `Imprimió/generó PDF de ${seccion}.`,
        });

        return res.status(201).json({ ok: true });

    }

    if (req.method === "GET") {

        if (!esSuperusuario(req)) {
            return res.status(403).json({ error: "Esta sección es solo para el superusuario." });
        }

        try {
            const { rows } = await sql`
                SELECT * FROM bitacora
                ORDER BY creado_en DESC
                LIMIT 300
            `;
            return res.status(200).json(rows);
        } catch (error) {
            console.error(error);
            return res.status(500).json({ error: "No se pudo cargar la bitácora." });
        }

    }

    // DELETE /api/bitacora -> borra TODO el historial. A propósito, esto
    // requiere específicamente el rol "superusuario" (no basta con
    // "estaAutenticado"): si el admin pudiera borrar su propia bitácora,
    // se perdería el sentido de tener un registro de lo que hace.
    if (req.method === "DELETE") {

        if (!esSuperusuario(req)) {
            return res.status(403).json({ error: "Solo el superusuario puede borrar la bitácora." });
        }

        try {
            await sql`DELETE FROM bitacora`;
            return res.status(200).json({ ok: true });
        } catch (error) {
            console.error(error);
            return res.status(500).json({ error: "No se pudo borrar la bitácora." });
        }

    }

    res.setHeader("Allow", "GET, POST, DELETE");
    return res.status(405).json({ error: "Método no permitido" });

};
