const { sql } = require("../../lib/db");
const { estaAutenticado, obtenerRol } = require("../../lib/auth");
const { formatearProducto, validarProducto, generarCodigoAutomatico } = require("../../lib/productos");
const { registrarBitacora } = require("../../lib/bitacora");

module.exports = async function handler(req, res) {

    // GET /api/productos -> lista completa, pública (la usa toda la tienda)
    if (req.method === "GET") {
        try {
            const { rows } = await sql`SELECT * FROM productos ORDER BY id ASC`;
            return res.status(200).json(rows.map(formatearProducto));
        } catch (error) {
            console.error(error);
            return res.status(500).json({ error: "No se pudieron cargar los productos." });
        }
    }

    // POST /api/productos -> crear producto nuevo, solo admin
    if (req.method === "POST") {

        if (!estaAutenticado(req)) {
            return res.status(401).json({ error: "Necesitas iniciar sesión como admin." });
        }

        const datos = req.body || {};
        const errores = validarProducto(datos);
        if (errores.length > 0) {
            return res.status(400).json({ error: errores.join(" ") });
        }

        try {

            // El código NUNCA se toma del navegador al crear -- se
            // genera aquí mismo, a partir de la marca, para que sea
            // imposible de manipular o dejarlo vacío por accidente.
            const codigoGenerado = await generarCodigoAutomatico(sql, datos.marca.trim());

            const { rows } = await sql`
                INSERT INTO productos
                    (nombre, categoria, marca, codigo, precio, descuento, descripcion, material, nuevo, oferta, vendido, estrellas, colores)
                VALUES
                    (${datos.nombre.trim()}, ${datos.categoria.trim()}, ${datos.marca.trim()}, ${codigoGenerado},
                     ${Number(datos.precio)}, ${Number(datos.descuento) || 0}, ${datos.descripcion || ""}, ${datos.material || ""},
                     ${!!datos.nuevo}, ${!!datos.oferta}, ${!!datos.vendido}, ${Number(datos.estrellas) || 5},
                     ${JSON.stringify(datos.colores)}::jsonb)
                RETURNING *
            `;

            await registrarBitacora({
                rol: obtenerRol(req),
                accion: "crear",
                productoId: rows[0].id,
                productoNombre: rows[0].nombre,
                detalles: `Se creó el producto "${rows[0].nombre}" (${codigoGenerado}, L ${Number(rows[0].precio).toFixed(2)}).`,
            });

            return res.status(201).json(formatearProducto(rows[0]));
        } catch (error) {
            console.error(error);
            return res.status(500).json({ error: "No se pudo crear el producto." });
        }
    }

    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Método no permitido" });

};
