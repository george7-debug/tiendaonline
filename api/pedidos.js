const { sql } = require("../lib/db");
const { estaAutenticado, esSuperusuario, obtenerRol } = require("../lib/auth");
const { registrarBitacora } = require("../lib/bitacora");

const ORDEN_ESTADOS = ["pendiente", "confirmado", "enviado", "entregado"];
const ESTADOS_TERMINALES = ["entregado", "cancelado"];

// Mismas reglas de progresión que ya se aplican en el navegador para el
// admin (ver assets/js/super.js -> opcionPermitida). Aquí solo se usan
// para anotar en la bitácora si un cambio "se saltó" el orden normal
// (algo que solo el superusuario puede hacer) -- no para bloquear nada,
// el bloqueo real ya lo hace el navegador para el admin.
function siguioLaProgresionNormal(estadoAntes, estadoDespues) {
    if (ESTADOS_TERMINALES.includes(estadoAntes)) return false;
    if (estadoDespues === "cancelado") return true;
    return ORDEN_ESTADOS.indexOf(estadoDespues) >= ORDEN_ESTADOS.indexOf(estadoAntes);
}

module.exports = async function handler(req, res) {

    // POST /api/pedidos -> se dispara desde carrito.js cuando alguien le
    // da a "Finalizar pedido por WhatsApp". No requiere sesión: lo llama
    // cualquier visitante que esté comprando, no un admin.
    if (req.method === "POST") {

        const { items, total, metodoPago } = req.body || {};

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ error: "El pedido está vacío." });
        }

        const metodosValidos = ["transferencia", "paypal", "whatsapp"];
        const metodo = metodosValidos.includes(metodoPago) ? metodoPago : "whatsapp";

        try {
            await sql`
                INSERT INTO pedidos (items, total, metodo_pago)
                VALUES (${JSON.stringify(items)}::jsonb, ${Number(total) || 0}, ${metodo})
            `;
            return res.status(201).json({ ok: true });
        } catch (error) {
            console.error(error);
            // No se le muestra este error a quien está comprando (no debe
            // interrumpir su pedido); solo queda en los logs del servidor.
            return res.status(500).json({ error: "No se pudo registrar el pedido." });
        }
    }

    // GET /api/pedidos -> lista de pedidos, para admin y superusuario
    if (req.method === "GET") {

        if (!estaAutenticado(req)) {
            return res.status(401).json({ error: "Necesitas iniciar sesión." });
        }

        try {
            const { rows } = await sql`
                SELECT * FROM pedidos
                ORDER BY creado_en DESC
                LIMIT 300
            `;
            return res.status(200).json(rows);
        } catch (error) {
            console.error(error);
            return res.status(500).json({ error: "No se pudieron cargar los pedidos." });
        }
    }

    // PATCH /api/pedidos -> cambia el estado de un pedido puntual (ej. de
    // "pendiente" a "enviado"). Tanto admin como superusuario pueden
    // hacerlo -- es parte normal de atender pedidos, no algo destructivo.
    if (req.method === "PATCH") {

        if (!estaAutenticado(req)) {
            return res.status(401).json({ error: "Necesitas iniciar sesión." });
        }

        const { id, estado } = req.body || {};
        const estadosValidos = ["pendiente", "confirmado", "enviado", "entregado", "cancelado"];

        if (!Number.isInteger(id)) {
            return res.status(400).json({ error: "Falta el id del pedido." });
        }
        if (!estadosValidos.includes(estado)) {
            return res.status(400).json({ error: "Estado inválido." });
        }

        try {
            const { rows: filasAntes } = await sql`SELECT estado FROM pedidos WHERE id = ${id}`;
            const estadoAntes = filasAntes[0]?.estado || "pendiente";

            const { rows } = await sql`
                UPDATE pedidos SET estado = ${estado}
                WHERE id = ${id}
                RETURNING *
            `;
            if (rows.length === 0) return res.status(404).json({ error: "Pedido no encontrado." });

            const rol = obtenerRol(req);
            const fueraDeOrden = !siguioLaProgresionNormal(estadoAntes, estado);

            await registrarBitacora({
                rol,
                accion: "editar",
                productoId: null,
                productoNombre: `Pedido #${id}`,
                detalles: `Estado: "${estadoAntes}" → "${estado}"${fueraDeOrden && estadoAntes !== estado ? " (fuera de la progresión normal)" : ""}`,
            });

            return res.status(200).json(rows[0]);
        } catch (error) {
            console.error(error);
            return res.status(500).json({ error: "No se pudo actualizar el estado del pedido." });
        }

    }

    // DELETE /api/pedidos -> borra TODO el historial de pedidos. Igual
    // que en la bitácora, requiere específicamente el rol "superusuario"
    // (no basta con estar autenticado como admin).
    if (req.method === "DELETE") {

        if (!esSuperusuario(req)) {
            return res.status(403).json({ error: "Solo el superusuario puede borrar el historial de pedidos." });
        }

        try {
            const { rows: filasAntes } = await sql`SELECT COUNT(*) AS total FROM pedidos`;
            const total = Number(filasAntes[0]?.total || 0);

            await sql`DELETE FROM pedidos`;

            await registrarBitacora({
                rol: obtenerRol(req),
                accion: "eliminar",
                productoId: null,
                productoNombre: "Historial de pedidos",
                detalles: `Se borró todo el historial de pedidos (${total} registro${total === 1 ? "" : "s"}).`,
            });

            return res.status(200).json({ ok: true });
        } catch (error) {
            console.error(error);
            return res.status(500).json({ error: "No se pudo borrar el historial de pedidos." });
        }

    }

    res.setHeader("Allow", "GET, POST, PATCH, DELETE");
    return res.status(405).json({ error: "Método no permitido" });

};
