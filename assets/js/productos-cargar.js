// ======================================================
// TIENDA ONLINE - CARGA DE PRODUCTOS
// ======================================================
// Antes los productos vivían en un archivo estático
// (assets/js/productos.js) que había que editar a mano y
// luego subir las fotos aparte a una carpeta. Ahora se piden
// a la API (/api/productos), que los trae desde la base de
// datos — así el panel admin (/admin.html) puede agregar,
// editar o borrar productos sin tocar código ni volver a
// desplegar el sitio.
//
// El resto del sitio (app.js, catalogo.js, carrito.js,
// favoritos.js, detalleproducto.js) sigue esperando una
// variable global "productos" con el mismo formato de
// siempre. La única diferencia es que ahora hay que ESPERAR
// a que lleguen (evento "productosListos") en vez de asumir
// que ya están ahí desde el primer instante.
// ======================================================

let productos = [];

async function cargarProductos() {

    try {

        const respuesta = await fetch("/api/productos");

        if (!respuesta.ok) throw new Error("La API respondió con un error");

        productos = await respuesta.json();

    } catch (error) {

        console.error("No se pudieron cargar los productos:", error);
        productos = [];

    }

    document.dispatchEvent(new Event("productosListos"));

}

cargarProductos();
