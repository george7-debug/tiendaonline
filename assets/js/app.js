// =====================================================
// TIENDA ONLINE
// APP.JS
// =====================================================

// Las 3 vitrinas de la página de inicio se pintan apenas llegan los
// productos desde la API (ver assets/js/productos-cargar.js). En
// favorito.html y catalogo.html estos contenedores no existen, así que
// cargarSeccion() simplemente no hace nada ahí (ver su propio "if(!contenedor) return;").
document.addEventListener("productosListos", function () {
    cargarSeccion("contenedorProductos", productos);
    cargarSeccion(
        "masVendidos",
        productos.filter(p => p.vendido)
    );
    cargarSeccion(
        "nuevosProductos",
        productos.filter(p => p.nuevo)
    );
});

//======================================================
// CARGAR SECCIONES
//======================================================
function cargarSeccion(idContenedor, listaProductos){
    const contenedor=document.getElementById(idContenedor);
    if(!contenedor) return;
    contenedor.querySelectorAll(".producto-img").forEach(detenerCicloFotos);
    contenedor.innerHTML="";
    listaProductos.forEach(producto=>{
        const precioFinal=producto.precio-(producto.precio*producto.descuento/100);
        contenedor.innerHTML+=`
        <div class="col-6 col-md-6 col-lg-3 mb-4">
            <div class="producto-card" data-color-seleccionado="${producto.colores[0].nombre}">
                <div class="producto-img">
                    ${producto.colores[0].imagenes.map((imagen,index)=>`
                    <img
                        src="${imagen}"
                        ${index===0 ? `alt="${producto.nombre}"` : `alt="" aria-hidden="true"`}
                        class="imagen-producto ${index===0 ? "activa" : ""}"
                    >
                    `).join("")}

                    ${producto.oferta ? `<span class="badge oferta">-${producto.descuento}%</span>` : ""}
                    ${producto.nuevo ? `<span class="badge nuevo">Nuevo</span>` : ""}

                    <button class="favorito" data-id="${producto.id}" title="Agregar a favoritos">
                        <i class="bi bi-heart"></i>
                    </button>

                    <div class="botones-hover">
                        <button
                        class="btn-card compartirProducto"
                        data-id="${producto.id}"
                        title="Compartir">
                            <i class="bi bi-share"></i>
                        </button>
                    </div>
                </div>

                <div class="producto-info">
                    <small>
                        ${producto.marca}
                    </small>
                    <h5>
                        ${producto.nombre}
                    </h5>
                    <div class="estrellas">
                        ${"⭐".repeat(producto.estrellas)}
                    </div>
                    <div class="precios">
                        ${
                            producto.descuento>0
                            ?
                            `
                            <span class="precioAnterior">
                                L ${producto.precio.toFixed(2)}
                            </span>
                            `
                            :
                            ""
                        }

                        <span class="precio">
                            L ${precioFinal.toFixed(2)}
                        </span>
                    </div>

                    <div class="colores-producto">
                        ${producto.colores.map((color, index)=>`
                        <span
                            class="color-item ${index===0 ? "seleccionado" : ""}"
                            style="background:${color.codigo};"
                            data-producto="${producto.id}"
                            data-nombre="${color.nombre}"
                            title="${color.nombre}"
                        ></span>
                        `).join("")}
                    </div>

                    <div class="botones mt-3">
                        <a
                            href="producto.html?id=${producto.id}"
                            class="btn btn-dark"
                        >
                            Ver Producto
                        </a>
                    </div>
                </div>
            </div>
        </div>
        `;
    });
}

//======================================================
// CAMBIO DE COLOR
//======================================================
// Cada color puede traer una cantidad distinta de fotos, así que no basta
// con actualizar el "src" de un par fijo de imágenes: hay que volver a
// armar TODAS las fotos de ese color dentro de la tarjeta.
document.addEventListener("click",function(e){
    if(e.target.classList.contains("color-item")){

        const tarjeta=e.target.closest(".producto-card");
        if(!tarjeta) return;

        const idProducto=parseInt(e.target.dataset.producto);
        const producto=productos.find(p=>p.id===idProducto);
        const color=producto ? producto.colores.find(c=>c.nombre===e.target.dataset.nombre) : null;

        if(!color) return;

        const contenedorImg=tarjeta.querySelector(".producto-img");

        if(contenedorImg){

            detenerCicloFotos(contenedorImg);

            contenedorImg.querySelectorAll("img.imagen-producto").forEach(img => img.remove());

            const htmlFotos=color.imagenes.map((imagen,index)=>`
                <img
                    src="${imagen}"
                    ${index===0 ? `alt="${producto.nombre}"` : `alt="" aria-hidden="true"`}
                    class="imagen-producto ${index===0 ? "activa" : ""}"
                >
            `).join("");

            // Se insertan al principio para que sigan quedando DEBAJO de
            // las medallas, el corazón de favorito y el botón de compartir.
            contenedorImg.insertAdjacentHTML("afterbegin", htmlFotos);

        }

        // Se recuerda qué color quedó seleccionado en ESTA tarjeta, para que
        // "Agregar al carrito" agregue el color correcto (igual que en
        // producto.html) y no siempre el primer color del producto.
        tarjeta.dataset.colorSeleccionado = color.nombre;
        tarjeta.querySelectorAll(".color-item").forEach(c => c.classList.remove("seleccionado"));
        e.target.classList.add("seleccionado");
    }
});

//======================================================
// CICLO DE FOTOS AL PASAR EL MOUSE
//======================================================
// Mientras el mouse esté encima de la tarjeta, se van mostrando en fundido
// TODAS las fotos del color activo, una tras otra (no solo la primera y la
// segunda). Al salir, vuelve a la primera foto.

const CICLO_INTERVALO_MS = 900;

function detenerCicloFotos(contenedorImg){
    if(contenedorImg.intervaloCiclo){
        clearInterval(contenedorImg.intervaloCiclo);
        contenedorImg.intervaloCiclo = null;
    }
    const fotos = contenedorImg.querySelectorAll("img.imagen-producto");
    fotos.forEach((foto,index) => foto.classList.toggle("activa", index === 0));
}

document.addEventListener("mouseover",function(e){
    const contenedorImg = e.target.closest(".producto-img");
    if(!contenedorImg) return;
    if(contenedorImg.contains(e.relatedTarget)) return; // ya estaba adentro
    if(contenedorImg.intervaloCiclo) return; // ya hay un ciclo corriendo

    const fotos = contenedorImg.querySelectorAll("img.imagen-producto");
    if(fotos.length <= 1) return; // nada que ciclar

    let indice = 0;

    contenedorImg.intervaloCiclo = setInterval(() => {
        indice = (indice + 1) % fotos.length;
        fotos.forEach(foto => foto.classList.remove("activa"));
        fotos[indice].classList.add("activa");
    }, CICLO_INTERVALO_MS);
});

document.addEventListener("mouseout",function(e){
    const contenedorImg = e.target.closest(".producto-img");
    if(!contenedorImg) return;
    if(contenedorImg.contains(e.relatedTarget)) return; // el mouse sigue adentro

    detenerCicloFotos(contenedorImg);
});

//======================================================
// COMPARTIR PRODUCTO
//======================================================
document.addEventListener("click", function(e){
    const boton = e.target.closest(".compartirProducto");
    if(!boton) return;
    const id = parseInt(boton.dataset.id);
    const producto = productos.find(p=>p.id===id);
    if(!producto) return;
    // Apunta a la vista previa (api/producto-preview.js), no directo a
    // producto.html -- esa ruta trae la foto y el nombre reales del
    // producto para la tarjeta que arma WhatsApp/Facebook al compartir,
    // y de inmediato manda a quien le dé clic a la página real.
    const url = `${window.location.origin}${window.location.pathname.replace(/[^/]*$/, "")}api/producto-preview?id=${producto.id}`;
    const nombreTienda = (window.CONFIG_TIENDA && window.CONFIG_TIENDA.nombre) || "Tienda Online";
    const datosCompartir = {
        title: `${producto.nombre} | ${nombreTienda}`,
        text: `Mira "${producto.nombre}" en ${nombreTienda}`,
        url: url
    };

    if(navigator.share){
        navigator.share(datosCompartir).catch(() => {});
    } else if(navigator.clipboard){
        navigator.clipboard.writeText(url)
            .then(() => {
                if(typeof mostrarToast === "function"){
                    mostrarToast("Enlace copiado. ¡Compártelo donde quieras!", "bi-link-45deg");
                }
            })
            .catch(() => window.prompt("Copia el enlace del producto:", url));
    } else {
        window.prompt("Copia el enlace del producto:", url);
    }
});