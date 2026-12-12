const { sql } = require("./db");

// Registra una acción en la bitácora. Si algo falla al guardar el
// registro, NO se relanza el error: que la bitácora falle no debe
// bloquear la operación real que el admin estaba haciendo sobre el
// producto (crear/editar/borrar sí debe completarse igual).
async function registrarBitacora({ rol, accion, productoId, productoNombre, detalles }) {
    try {
        await sql`
            INSERT INTO bitacora (rol, accion, producto_id, producto_nombre, detalles)
            VALUES (${rol}, ${accion}, ${productoId}, ${productoNombre}, ${detalles || ""})
        `;
    } catch (error) {
        console.error("No se pudo registrar en la bitácora:", error);
    }
}

module.exports = { registrarBitacora };
