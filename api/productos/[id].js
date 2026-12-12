const { sql } = require("../../lib/db");
const { estaAutenticado, obtenerRol, esSuperusuario } = require("../../lib/auth");
const { formatearProducto, validarProducto } = require("../../lib/productos");
const { registrarBitacora } = require("../../lib/bitacora");

// Compara la fila de "antes" contra los datos nuevos y arma un resumen
// legible de qué cambió, campo por campo -- incluyendo, color por color,
// qué fotos y qué tallas/stock cambiaron.
function resumenDeCambios(antes, datos) {

    const cambios = [];

    if (antes.nombre !== datos.nombre.trim()) {
        cambios.push(`Nombre: "${antes.nombre}" → "${datos.nombre.trim()}"`);
    }
    if (Number(antes.precio) !== Number(datos.precio)) {
        cambios.push(`Precio: L${Number(antes.precio).toFixed(2)} → L${Number(datos.precio).toFixed(2)}`);
    }
    if (Number(antes.descuento) !== (Number(datos.descuento) || 0)) {
        cambios.push(`Descuento: ${antes.descuento}% → ${Number(datos.descuento) || 0}%`);
    }
    if (antes.categoria !== datos.categoria.trim()) {
        cambios.push(`Categoría: "${antes.categoria}" → "${datos.categoria.trim()}"`);
    }
    if (antes.marca !== datos.marca.trim()) {
        cambios.push(`Marca: "${antes.marca}" → "${datos.marca.trim()}"`);
    }
    if ((antes.codigo || "") !== (datos.codigo || "")) {
        cambios.push(`Código: "${antes.codigo || "—"}" → "${datos.codigo || "—"}"`);
    }
    if ((antes.material || "") !== (datos.material || "")) {
        cambios.push(`Material: "${antes.material || "—"}" → "${datos.material || "—"}"`);
    }
    if ((antes.descripcion || "") !== (datos.descripcion || "")) {
        cambios.push(`Se actualizó la descripción`);
    }
    if (Number(antes.estrellas) !== (Number(datos.estrellas) || 5)) {
        cambios.push(`Estrellas: ${antes.estrellas} → ${Number(datos.estrellas) || 5}`);
    }

    if (!!antes.nuevo !== !!datos.nuevo) cambios.push(datos.nuevo ? `Se marcó como "Nuevo"` : `Se quitó la marca de "Nuevo"`);
    if (!!antes.oferta !== !!datos.oferta) cambios.push(datos.oferta ? `Se activó "En oferta"` : `Se desactivó "En oferta"`);
    if (!!antes.vendido !== !!datos.vendido) cambios.push(datos.vendido ? `Se marcó como "Más vendido"` : `Se quitó la marca de "Más vendido"`);

    cambios.push(...detalleDeCambiosDeColores(antes.colores || [], datos.colores || []));

    return cambios.length > 0 ? cambios.join(" | ") : "Se guardó el producto sin cambios detectados.";

}

function detalleDeCambiosDeColores(coloresAntes, coloresDespues) {

    const cambios = [];

    const nombresAntes = coloresAntes.map(c => c.nombre);
    const nombresDespues = coloresDespues.map(c => c.nombre);

    nombresDespues
        .filter(nombre => !nombresAntes.includes(nombre))
        .forEach(nombre => cambios.push(`Se agregó el color "${nombre}"`));

    nombresAntes
        .filter(nombre => !nombresDespues.includes(nombre))
        .forEach(nombre => cambios.push(`Se quitó el color "${nombre}"`));

    coloresDespues.forEach(colorDespues => {

        const colorAntes = coloresAntes.find(c => c.nombre === colorDespues.nombre);
        if (!colorAntes) return;

        if (colorAntes.codigo !== colorDespues.codigo) {
            cambios.push(`Color "${colorDespues.nombre}": se cambió el color de la muestra`);
        }

        const fotosAntes = (colorAntes.imagenes || []).length;
        const fotosDespues = (colorDespues.imagenes || []).length;
        if (fotosAntes !== fotosDespues) {
            cambios.push(`Color "${colorDespues.nombre}": ${fotosAntes} → ${fotosDespues} foto${fotosDespues === 1 ? "" : "s"}`);
        }

        const tallasAntes = colorAntes.tallas || [];
        const tallasDespues = colorDespues.tallas || [];
        const nombresTallaAntes = tallasAntes.map(t => t.talla);
        const nombresTallaDespues = tallasDespues.map(t => t.talla);

        nombresTallaDespues
            .filter(t => !nombresTallaAntes.includes(t))
            .forEach(t => {
                const talla = tallasDespues.find(x => x.talla === t);
                cambios.push(`Color "${colorDespues.nombre}": se agregó la talla ${t} (stock ${talla.stock})`);
            });

        nombresTallaAntes
            .filter(t => !nombresTallaDespues.includes(t))
            .forEach(t => cambios.push(`Color "${colorDespues.nombre}": se quitó la talla ${t}`));

        tallasDespues.forEach(tallaDespues => {
            const tallaAntes = tallasAntes.find(t => t.talla === tallaDespues.talla);
            if (tallaAntes && Number(tallaAntes.stock) !== Number(tallaDespues.stock)) {
                cambios.push(`Color "${colorDespues.nombre}", talla ${tallaDespues.talla}: stock ${tallaAntes.stock} → ${tallaDespues.stock}`);
            }
        });

    });

    return cambios;

}

module.exports = async function handler(req, res) {

    const id = Number(req.query.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: "Id de producto inválido." });
    }

    // GET /api/productos/:id -> un solo producto, público (lo usa producto.html)
    if (req.method === "GET") {
        try {
            const { rows } = await sql`SELECT * FROM productos WHERE id = ${id}`;
            if (rows.length === 0) return res.status(404).json({ error: "Producto no encontrado." });
            return res.status(200).json(formatearProducto(rows[0]));
        } catch (error) {
            console.error(error);
            return res.status(500).json({ error: "No se pudo cargar el producto." });
        }
    }

    // A partir de aquí, todo requiere sesión (admin o superusuario)
    if (!estaAutenticado(req)) {
        return res.status(401).json({ error: "Necesitas iniciar sesión como admin." });
    }

    // PUT /api/productos/:id -> editar producto existente
    if (req.method === "PUT") {

        const datos = req.body || {};
        const errores = validarProducto(datos);
        if (errores.length > 0) {
            return res.status(400).json({ error: errores.join(" ") });
        }

        try {

            const { rows: filasAntes } = await sql`SELECT * FROM productos WHERE id = ${id}`;
            if (filasAntes.length === 0) return res.status(404).json({ error: "Producto no encontrado." });
            const antes = filasAntes[0];

            // El código solo lo puede cambiar el superusuario, y solo al
            // editar (nunca al crear, ahí siempre es automático). El
            // admin puede editar todo lo demás del producto con
            // normalidad, pero cualquier código que mande se ignora --
            // se queda con el que ya tenía.
            const codigoFinal = esSuperusuario(req) && datos.codigo
                ? datos.codigo.trim()
                : antes.codigo;

            const { rows } = await sql`
                UPDATE productos SET
                    nombre = ${datos.nombre.trim()},
                    categoria = ${datos.categoria.trim()},
                    marca = ${datos.marca.trim()},
                    codigo = ${codigoFinal},
                    precio = ${Number(datos.precio)},
                    descuento = ${Number(datos.descuento) || 0},
                    descripcion = ${datos.descripcion || ""},
                    material = ${datos.material || ""},
                    nuevo = ${!!datos.nuevo},
                    oferta = ${!!datos.oferta},
                    vendido = ${!!datos.vendido},
                    estrellas = ${Number(datos.estrellas) || 5},
                    colores = ${JSON.stringify(datos.colores)}::jsonb
                WHERE id = ${id}
                RETURNING *
            `;

            await registrarBitacora({
                rol: obtenerRol(req),
                accion: "editar",
                productoId: id,
                productoNombre: datos.nombre.trim(),
                detalles: resumenDeCambios(antes, { ...datos, codigo: codigoFinal }),
            });

            return res.status(200).json(formatearProducto(rows[0]));

        } catch (error) {
            console.error(error);
            return res.status(500).json({ error: "No se pudo actualizar el producto." });
        }
    }

    // DELETE /api/productos/:id -> eliminar producto
    if (req.method === "DELETE") {
        try {

            const { rows: filasAntes } = await sql`SELECT nombre FROM productos WHERE id = ${id}`;

            const { rows } = await sql`DELETE FROM productos WHERE id = ${id} RETURNING id`;
            if (rows.length === 0) return res.status(404).json({ error: "Producto no encontrado." });

            const nombreBorrado = filasAntes[0]?.nombre || `#${id}`;

            await registrarBitacora({
                rol: obtenerRol(req),
                accion: "eliminar",
                productoId: id,
                productoNombre: nombreBorrado,
                detalles: `Se eliminó el producto "${nombreBorrado}".`,
            });

            return res.status(200).json({ ok: true });

        } catch (error) {
            console.error(error);
            return res.status(500).json({ error: "No se pudo eliminar el producto." });
        }
    }

    res.setHeader("Allow", "GET, PUT, DELETE");
    return res.status(405).json({ error: "Método no permitido" });

};
