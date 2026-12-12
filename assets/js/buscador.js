// ======================================================
// TIENDA ONLINE - BUSCADOR DEL NAVBAR
// Redirige al catálogo con el término de búsqueda en la URL.
// catalogo.js se encarga de leer ?buscar=... y aplicar el filtro.
// ======================================================

document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("formBusquedaNav");
    const input = document.getElementById("inputBusquedaNav");

    if (!form || !input) return;

    form.addEventListener("submit", function (e) {

        e.preventDefault();

        const texto = input.value.trim();

        const url = texto
            ? `catalogo.html?buscar=${encodeURIComponent(texto)}`
            : "catalogo.html";

        window.location.href = url;

    });
});
