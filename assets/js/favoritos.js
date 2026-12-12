// ======================================================
// TIENDA ONLINE - FAVORITOS
// Se guarda en sessionStorage: se mantiene mientras navegas
// entre páginas, pero se borra al cerrar la pestaña/navegador.
// ======================================================

const FAVORITOS_KEY = "tienda_favoritos";

function obtenerFavoritos() {
    try {
        return JSON.parse(sessionStorage.getItem(FAVORITOS_KEY)) || [];
    } catch {
        return [];
    }
}

function guardarFavoritos(favoritos) {
    sessionStorage.setItem(FAVORITOS_KEY, JSON.stringify(favoritos));
    actualizarContadorFavoritos();
}

function esFavorito(id) {
    return obtenerFavoritos().includes(id);
}

function alternarFavorito(id) {

    let favoritos = obtenerFavoritos();

    if (favoritos.includes(id)) {
        favoritos = favoritos.filter(favId => favId !== id);
    } else {
        favoritos.push(id);
    }

    guardarFavoritos(favoritos);
    return favoritos.includes(id);

}

function actualizarContadorFavoritos() {
    const contador = document.getElementById("contadorFavoritos");
    if (contador) contador.textContent = obtenerFavoritos().length;
}

function pintarEstadoFavoritos() {

    document.querySelectorAll(".favorito[data-id]").forEach(boton => {

        const id = parseInt(boton.dataset.id);

        boton.classList.toggle("activo", esFavorito(id));

    });

}

// Delegación global de clicks en botones .favorito
document.addEventListener("click", function (e) {

    const boton = e.target.closest(".favorito[data-id]");

    if (!boton) return;

    const id = parseInt(boton.dataset.id);
    const activo = alternarFavorito(id);

    if (typeof sonidoAgregar === "function") {
        if (activo) sonidoAgregar();
        else if (typeof sonidoEliminar === "function") sonidoEliminar();
    }

    boton.classList.toggle("activo", activo);

    // Si estamos en favorito.html, quitar/agregar el corazón debe
    // refrescar la lista al instante
    renderizarPaginaFavoritos();

});

// ======================================================
// PÁGINA DE FAVORITOS (favorito.html)
// Reutiliza cargarSeccion() de app.js para no duplicar el
// markup de las tarjetas de producto.
// ======================================================

function renderizarPaginaFavoritos() {

    const contenedor = document.getElementById("favoritosProductos");

    if (!contenedor) return; // solo corre en favorito.html
    if (typeof cargarSeccion !== "function") return;

    const idsFavoritos = obtenerFavoritos();
    const listaFavoritos = productos.filter(p => idsFavoritos.includes(p.id));

    cargarSeccion("favoritosProductos", listaFavoritos);

    const vacio = document.getElementById("favoritosVacio");
    if (vacio) vacio.style.display = listaFavoritos.length === 0 ? "block" : "none";

}

document.addEventListener("DOMContentLoaded", function () {
    actualizarContadorFavoritos();
    pintarEstadoFavoritos();
});

// La lista de favorito.html necesita los datos completos de cada producto
// (no solo sus ids guardados en sessionStorage), así que espera a que
// lleguen desde la API antes de pintarse.
document.addEventListener("productosListos", function () {
    pintarEstadoFavoritos();
    renderizarPaginaFavoritos();
});

// Vuelve a pintar el estado cada vez que se recargan tarjetas de producto
// dinámicamente (por ejemplo tras aplicar filtros)
const observadorFavoritos = new MutationObserver(() => pintarEstadoFavoritos());

document.addEventListener("DOMContentLoaded", () => {
    const contenedores = document.querySelectorAll("#contenedorProductos, #masVendidos, #nuevosProductos, #catalogoProductos, #favoritosProductos");
    contenedores.forEach(c => {
        if (c) observadorFavoritos.observe(c, { childList: true });
    });
});
