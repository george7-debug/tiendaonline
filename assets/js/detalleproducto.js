//============================================
// TIENDA ONLINE - DETALLE DE PRODUCTO
//============================================

const parametros = new URLSearchParams(window.location.search);
const id = parseInt(parametros.get("id"));
const detalle = document.getElementById("detalleProducto");

// Estado de selección del usuario en esta página
let producto = null;
let colorSeleccionado = null;
let tallaSeleccionada = null;
let cantidadSeleccionada = 1;

document.addEventListener("productosListos", function () {

    producto = productos.find(p => p.id === id);

    if (producto) {

        colorSeleccionado = producto.colores[0];

        renderizarProducto();

    } else {

        detalle.innerHTML = `
            <div class="estado-vacio">
                <i class="bi bi-exclamation-circle"></i>
                <h3>Producto no encontrado.</h3>
                <a href="catalogo.html" class="btn btn-dark mt-3">Volver al catálogo</a>
            </div>
        `;

    }

});

function renderizarProducto() {

    const precioFinal = producto.precio - (producto.precio * producto.descuento / 100);

    detalle.innerHTML = `

<nav class="breadcrumb-personalizado-local mb-4">
    <a href="index.html" class="text-muted">Inicio</a> /
    <a href="catalogo.html" class="text-muted">Catálogo</a> /
    <span>${producto.nombre}</span>
</nav>

<div class="row g-5">

    <div class="col-lg-6">

        <img
            id="imagenPrincipal"
            class="img-fluid rounded shadow"
            src="${colorSeleccionado.imagenes[0]}"
            alt="${producto.nombre}">

        ${colorSeleccionado.imagenes.length > 1 ? `
        <div class="d-flex gap-2 mt-3">
            ${colorSeleccionado.imagenes.map(img => `
                <img src="${img}" class="miniatura-producto rounded" style="width:80px;height:80px;object-fit:cover;cursor:pointer;">
            `).join("")}
        </div>
        ` : ""}

    </div>

    <div class="col-lg-6">

        <small class="text-muted">${producto.marca}</small>

        <h2 class="mt-2">${producto.nombre}</h2>

        <div class="mb-3">${"⭐".repeat(producto.estrellas)}</div>

        <h4 class="text-danger">L ${precioFinal.toFixed(2)}</h4>

        ${producto.descuento > 0 ? `<p><del>L ${producto.precio.toFixed(2)}</del> <span class="badge bg-danger">-${producto.descuento}%</span></p>` : ""}

        <p><strong>Código:</strong> ${producto.codigo}</p>

        <p><strong>Material:</strong> ${producto.material}</p>

        <p>${producto.descripcion}</p>

        <hr>

        <h5>Color: <span id="nombreColorSeleccionado">${colorSeleccionado.nombre}</span></h5>

        <div class="d-flex gap-2 mb-3" id="selectorColores">

            ${producto.colores.map(color => `
                <span
                    class="color-item ${color.nombre === colorSeleccionado.nombre ? "seleccionado" : ""}"
                    style="background:${color.codigo}; width:32px; height:32px; display:inline-block; ${color.nombre === colorSeleccionado.nombre ? "outline:2px solid #111; outline-offset:2px;" : ""}"
                    data-color="${color.nombre}"
                    title="${color.nombre}">
                </span>
            `).join("")}

        </div>

        <hr>

        <h5>Talla</h5>

        <div class="d-flex gap-2 flex-wrap mb-2" id="selectorTallas">

            ${colorSeleccionado.tallas.map((talla, index) => `
                <button
                    class="btn btn-outline-dark btn-talla ${index === 0 && talla.stock > 0 ? "active" : ""}"
                    data-talla="${talla.talla}"
                    data-stock="${talla.stock}"
                    ${talla.stock === 0 ? "disabled" : ""}>
                    ${talla.talla}
                </button>
            `).join("")}

        </div>

        <small class="text-muted" id="stockDisponible"></small>

        <hr>

        <h5>Cantidad</h5>

        <div class="d-flex align-items-center gap-2 mb-4" style="max-width:150px;">
            <button class="btn btn-outline-dark" id="restarCantidad">-</button>
            <input type="text" class="form-control text-center" id="inputCantidad" value="1" readonly>
            <button class="btn btn-outline-dark" id="sumarCantidad">+</button>
        </div>

        <div class="mt-4 d-flex flex-wrap gap-3">

            <button class="btn btn-dark btn-lg" id="btnAgregarCarrito">
                <i class="bi bi-cart-plus"></i>
                Agregar al carrito
            </button>

            <button class="btn btn-outline-dark btn-lg favorito favorito-detalle" data-id="${producto.id}">
                <i class="bi bi-heart"></i>
            </button>

        </div>

    </div>

</div>

`;

    // Talla inicial válida (la primera con stock)
    const primeraDisponible = colorSeleccionado.tallas.find(t => t.stock > 0);
    tallaSeleccionada = primeraDisponible ? primeraDisponible.talla : null;
    actualizarStockVisible();

    activarEventosDetalle();

}

function activarEventosDetalle() {

    // Cambiar color -> cambia imagen y opciones de talla
    document.querySelectorAll("#selectorColores .color-item").forEach(el => {
        el.addEventListener("click", () => {
            const nombreColor = el.dataset.color;
            colorSeleccionado = producto.colores.find(c => c.nombre === nombreColor);
            cantidadSeleccionada = 1;
            renderizarProducto();
        });
    });

    // Cambiar miniatura -> cambia imagen principal
    document.querySelectorAll(".miniatura-producto").forEach(mini => {
        mini.addEventListener("click", () => {
            document.getElementById("imagenPrincipal").src = mini.src;
        });
    });

    // Seleccionar talla
    document.querySelectorAll(".btn-talla").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".btn-talla").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            tallaSeleccionada = btn.dataset.talla;

            // Si la cantidad ya elegida no cabe en el stock de esta nueva
            // talla, se ajusta — evita dejar seleccionada una cantidad
            // imposible al cambiar de talla.
            const talla = colorSeleccionado.tallas.find(t => t.talla === tallaSeleccionada);
            if (talla && cantidadSeleccionada > talla.stock) {
                cantidadSeleccionada = Math.max(talla.stock, 1);
                inputCantidad.value = cantidadSeleccionada;
            }

            actualizarStockVisible();
        });
    });

    // Cantidad
    const inputCantidad = document.getElementById("inputCantidad");

    document.getElementById("sumarCantidad").addEventListener("click", () => {

        const talla = colorSeleccionado.tallas.find(t => t.talla === tallaSeleccionada);
        const stockMaximo = talla ? talla.stock : 0;

        if (cantidadSeleccionada >= stockMaximo) {
            if (typeof mostrarToast === "function") {
                mostrarToast(`Solo hay ${stockMaximo} unidades disponibles de esta talla.`, "bi-exclamation-triangle-fill");
            }
            return;
        }

        cantidadSeleccionada++;
        inputCantidad.value = cantidadSeleccionada;
    });

    document.getElementById("restarCantidad").addEventListener("click", () => {
        if (cantidadSeleccionada > 1) cantidadSeleccionada--;
        inputCantidad.value = cantidadSeleccionada;
    });

    // Agregar al carrito
    document.getElementById("btnAgregarCarrito").addEventListener("click", () => {

        if (!tallaSeleccionada) {
            mostrarToast("Selecciona una talla disponible antes de agregar al carrito.", "error");
            return;
        }

        // Se agrega respetando el color/talla elegidos
        const productoConColor = { ...producto, colores: [colorSeleccionado] };
        agregarAlCarrito(productoConColor, tallaSeleccionada, cantidadSeleccionada);

    });

    // El estado visual (activo/inactivo) del corazón lo maneja la
    // delegación global de favoritos.js, igual que en el resto del sitio.
    if (typeof pintarEstadoFavoritos === "function") pintarEstadoFavoritos();

}

function actualizarStockVisible() {

    const info = document.getElementById("stockDisponible");
    if (!info) return;

    const talla = colorSeleccionado.tallas.find(t => t.talla === tallaSeleccionada);

    if (talla) {
        info.textContent = talla.stock <= 5
            ? `¡Solo quedan ${talla.stock} unidades!`
            : `${talla.stock} unidades disponibles`;
    } else {
        info.textContent = "Selecciona una talla disponible.";
    }

}
