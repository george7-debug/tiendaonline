const { sql } = require("../lib/db");
const { estaAutenticado, esSuperusuario, obtenerRol } = require("../lib/auth");
const { registrarBitacora } = require("../lib/bitacora");

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

module.exports = async function handler(req, res) {

    // POST /api/newsletter -> se dispara desde el formulario del inicio.
    // No requiere sesión: lo llama cualquier visitante.
    if (req.method === "POST") {

        const email = String(req.body?.email || "").trim().toLowerCase();

        if (!EMAIL_VALIDO.test(email)) {
            return res.status(400).json({ error: "Escribe un correo válido." });
        }

        try {
            // ON CONFLICT DO NOTHING: si ese correo ya estaba suscrito, no
            // se duplica ni se marca como error -- para quien se suscribe
            // se ve exactamente igual de exitoso.
            await sql`
                INSERT INTO suscriptores (email)
                VALUES (${email})
                ON CONFLICT (email) DO NOTHING
            `;
            return res.status(201).json({ ok: true });
        } catch (error) {
            console.error(error);
            return res.status(500).json({ error: "No se pudo guardar tu correo. Intenta de nuevo." });
        }

    }

    // GET /api/newsletter -> lista de suscriptores, para admin y superusuario
    if (req.method === "GET") {

        if (!estaAutenticado(req)) {
            return res.status(401).json({ error: "Necesitas iniciar sesión." });
        }

        try {
            const { rows } = await sql`
                SELECT * FROM suscriptores
                ORDER BY creado_en DESC
                LIMIT 1000
            `;
            return res.status(200).json(rows);
        } catch (error) {
            console.error(error);
            return res.status(500).json({ error: "No se pudo cargar la lista de suscriptores." });
        }

    }

    // DELETE /api/newsletter -> borra TODA la lista, solo superusuario
    if (req.method === "DELETE") {

        if (!esSuperusuario(req)) {
            return res.status(403).json({ error: "Solo el superusuario puede borrar la lista de suscriptores." });
        }

        try {
            const { rows: filasAntes } = await sql`SELECT COUNT(*) AS total FROM suscriptores`;
            const total = Number(filasAntes[0]?.total || 0);

            await sql`DELETE FROM suscriptores`;

            await registrarBitacora({
                rol: obtenerRol(req),
                accion: "eliminar",
                productoId: null,
                productoNombre: "Lista de suscriptores",
                detalles: `Se borró toda la lista de suscriptores (${total} correo${total === 1 ? "" : "s"}).`,
            });

            return res.status(200).json({ ok: true });
        } catch (error) {
            console.error(error);
            return res.status(500).json({ error: "No se pudo borrar la lista de suscriptores." });
        }

    }

    res.setHeader("Allow", "GET, POST, DELETE");
    return res.status(405).json({ error: "Método no permitido" });

};
