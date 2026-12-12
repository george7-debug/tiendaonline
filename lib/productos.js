// ======================================================
// Helpers compartidos entre las funciones de /api/productos/
// ======================================================

// Convierte una fila de la base de datos al mismo formato de objeto
// que ya usaban app.js / catalogo.js / carrito.js / etc, para no tener
// que tocarles la lógica: numérico donde antes era numérico, booleano
// donde antes era booleano.
function formatearProducto(fila) {
    return {
        id: fila.id,
        nombre: fila.nombre,
        categoria: fila.categoria,
        marca: fila.marca,
        codigo: fila.codigo,
        precio: Number(fila.precio),
        descuento: Number(fila.descuento),
        descripcion: fila.descripcion,
        material: fila.material,
        nuevo: fila.nuevo,
        oferta: fila.oferta,
        vendido: fila.vendido,
        estrellas: Number(fila.estrellas),
        colores: fila.colores || [],
    };
}

function validarProducto(datos) {
    const errores = [];

    if (!datos.nombre || !datos.nombre.trim()) errores.push("El nombre es obligatorio.");
    if (!datos.categoria || !datos.categoria.trim()) errores.push("La categoría es obligatoria.");
    if (!datos.marca || !datos.marca.trim()) errores.push("La marca es obligatoria.");
    if (datos.precio === undefined || isNaN(Number(datos.precio)) || Number(datos.precio) < 0) {
        errores.push("El precio debe ser un número válido.");
    }
    if (datos.descuento !== undefined && (isNaN(Number(datos.descuento)) || Number(datos.descuento) < 0 || Number(datos.descuento) > 100)) {
        errores.push("El descuento debe ser un número entre 0 y 100.");
    }
    if (!Array.isArray(datos.colores) || datos.colores.length === 0) {
        errores.push("Agrega al menos un color.");
    } else {
        datos.colores.forEach((color, i) => {
            if (!color.nombre || !color.nombre.trim()) errores.push(`El color #${i + 1} necesita un nombre.`);
            if (!color.codigo) errores.push(`El color #${i + 1} necesita un código de color.`);
            if (!Array.isArray(color.imagenes) || color.imagenes.length === 0) {
                errores.push(`El color "${color.nombre || i + 1}" necesita al menos una foto.`);
            }
            if (!Array.isArray(color.tallas) || color.tallas.length === 0) {
                errores.push(`El color "${color.nombre || i + 1}" necesita al menos una talla.`);
            }
        });
    }

    return errores;
}

// Arma el prefijo del código a partir de la marca: las primeras 2 letras,
// en mayúsculas, ignorando espacios/símbolos (ej. "Sazon" -> "SA").
function prefijoDeMarca(marca) {
    const soloLetras = String(marca || "").toUpperCase().replace(/[^A-ZÀ-ÚÑ]/g, "");
    return (soloLetras.slice(0, 2) || "XX").padEnd(2, "X");
}

// Busca, entre los productos que ya existen de esa marca, cuál es el
// número más alto usado en su código (ej. si ya hay SA-001 y SA-003,
// devuelve 3 aunque falte el 002), y arma el siguiente: SA-004. Usar el
// máximo -- no solo contar cuántos hay -- evita que dos códigos se
// repitan si algún producto de en medio se llegó a borrar.
async function generarCodigoAutomatico(sql, marca) {

    const prefijo = prefijoDeMarca(marca);

    const { rows } = await sql`
        SELECT codigo FROM productos WHERE codigo LIKE ${prefijo + "-%"}
    `;

    let maximo = 0;
    rows.forEach(fila => {
        const coincidencia = /-(\d+)$/.exec(fila.codigo || "");
        if (coincidencia) {
            const numero = parseInt(coincidencia[1], 10);
            if (numero > maximo) maximo = numero;
        }
    });

    return `${prefijo}-${String(maximo + 1).padStart(3, "0")}`;

}

module.exports = { formatearProducto, validarProducto, generarCodigoAutomatico };
