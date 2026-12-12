// ======================================================
// TIENDA ONLINE - CATÁLOGO
// ======================================================

const contenedor = document.getElementById("catalogoProductos");
const contador = document.getElementById("contadorResultados");

const buscar = document.getElementById("buscar");
const categoria = document.getElementById("filtroCategoria");
const marca = document.getElementById("filtroMarca");
const orden = document.getElementById("filtroOrden");

// Precarga de filtros desde la URL (?buscar=...&categoria=...)
// para conectar con la barra de búsqueda del navbar y los links de categorías
const parametrosURL = new URLSearchParams(window.location.search);

if (parametrosURL.get("buscar")) {
    buscar.value = parametrosURL.get("buscar");
}

if (parametrosURL.get("categoria")) {
    categoria.value = parametrosURL.get("categoria");
}

// Las opciones de categoría en el <select> del HTML son las 4 "fijas" que
// también usa el menú del navbar y las tarjetas del inicio. Aquí se les
// agrega cualquier categoría NUEVA que aparezca en los productos pero que
// todavía no esté en la lista (sin quitar las fijas, aunque en el momento
// no tengan productos — si no, "Accesorios" desaparecería del filtro en
// cuanto se quede sin stock, aunque el link del navbar la siga usando).
function poblarFiltroCategorias() {

    const categoriasActuales = [...categoria.options].map(o => o.value).filter(Boolean);
    const categoriasEnProductos = [...new Set(productos.map(p => p.categoria))];
    const nuevas = categoriasEnProductos.filter(c => !categoriasActuales.includes(c));

    nuevas.sort((a, b) => a.localeCompare(b)).forEach(c => {
        categoria.insertAdjacentHTML("beforeend", `<option value="${c}">${c}</option>`);
    });

}

// La marca no tiene un menú fijo en ningún otro lado del sitio, así que
// aquí sí se arma 100% desde los productos que existan en ese momento
// (si agregas una marca nueva como "Levi's" desde el panel, aparece sola).
function poblarFiltroMarcas() {

    const valorActual = marca.value;
    const marcasUnicas = [...new Set(productos.map(p => p.marca))].sort((a, b) => a.localeCompare(b));

    marca.innerHTML = `<option value="">Todas las marcas</option>` +
        marcasUnicas.map(m => `<option value="${m}">${m}</option>`).join("");

    if (marcasUnicas.includes(valorActual)) {
        marca.value = valorActual; // conserva la selección si sigue existiendo
    }

}

function mostrarProductos(lista) {

    if (contador) {
        contador.textContent = lista.length === 1
            ? "1 producto encontrado"
            : `${lista.length} productos encontrados`;
    }

    if (lista.length === 0) {
        contenedor.innerHTML = `
            <div class="col-12 text-center py-5">
                <i class="bi bi-search fs-1 text-muted"></i>
                <p class="mt-3 text-muted">No encontramos productos con esos filtros.</p>
            </div>
        `;
        return;
    }

    // Se reutiliza la misma tarjeta de producto que index.html/favorito.html
    // (definida en app.js) para que el catálogo se vea y funcione igual.
    cargarSeccion("catalogoProductos", lista);

}

function aplicarFiltros() {

    let lista = [...productos];

    // Buscar
    const texto = buscar.value.toLowerCase().trim();

    if (texto !== "") {
        lista = lista.filter(producto =>
            producto.nombre.toLowerCase().includes(texto) ||
            producto.marca.toLowerCase().includes(texto) ||
            producto.categoria.toLowerCase().includes(texto)
        );
    }

    // Categoría
    if (categoria.value !== "") {
        lista = lista.filter(producto => producto.categoria === categoria.value);
    }

    // Marca
    if (marca.value !== "") {
        lista = lista.filter(producto => producto.marca === marca.value);
    }

    // Orden
    if (orden.value === "precioAsc") {
        lista.sort((a, b) => a.precio - b.precio);
    }

    if (orden.value === "precioDesc") {
        lista.sort((a, b) => b.precio - a.precio);
    }

    if (orden.value === "nombre") {
        lista.sort((a, b) => a.nombre.localeCompare(b.nombre));
    }

    mostrarProductos(lista);

}

buscar.addEventListener("input", aplicarFiltros);
categoria.addEventListener("change", aplicarFiltros);
marca.addEventListener("change", aplicarFiltros);
orden.addEventListener("change", aplicarFiltros);

document.getElementById("limpiarFiltros").addEventListener("click", () => {

    buscar.value = "";
    categoria.value = "";
    marca.value = "";
    orden.value = "";

    mostrarProductos(productos);

});

// Mostrar resultados iniciales (respetando los filtros precargados desde la
// URL) apenas lleguen los productos desde la API.
document.addEventListener("productosListos", function () {
    poblarFiltroCategorias();
    poblarFiltroMarcas();
    aplicarFiltros();
});
