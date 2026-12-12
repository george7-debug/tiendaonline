// ======================================================
// TIENDA ONLINE - CARRITO DE COMPRAS
// Se guarda en sessionStorage: se mantiene mientras navegas
// entre páginas, pero se borra al cerrar la pestaña/navegador.
// ======================================================

const CARRITO_KEY = "tienda_carrito";

function obtenerCarrito() {
    try {
        return JSON.parse(sessionStorage.getItem(CARRITO_KEY)) || [];
    } catch {
        return [];
    }
}

function guardarCarrito(carrito) {
    sessionStorage.setItem(CARRITO_KEY, JSON.stringify(carrito));
    actualizarContadorCarrito();
}

// Devuelve el carrito guardado, pero con nombre/marca/precio/descuento/
// imagen actualizados según los datos MÁS RECIENTES de cada producto (los
// que trae productos-cargar.js desde la API). Así, si cambias un precio
// desde el panel admin, el carrito de quien ya lo había agregado se
// actualiza solo — no hace falta quitarlo y volver a agregarlo.
//
// Lo que SÍ se conserva del carrito guardado es la cantidad, el color y
// la talla elegidos (eso sigue siendo decisión de quien compra).
function obtenerCarritoActualizado() {

    const carrito = obtenerCarrito();

    if (typeof productos === "undefined" || !Array.isArray(productos) || productos.length === 0) {
        // Los productos todavía no llegaron de la API (o no cargaron):
        // se muestra el carrito tal cual estaba guardado, sin corregir nada.
        return carrito.map(item => ({ ...item, disponible: true }));
    }

    return carrito.map(item => {

        const producto = productos.find(p => p.id === item.id);
        const color = producto ? producto.colores.find(c => c.nombre === item.color) : null;

        if (!producto || !color) {
            // El producto (o ese color) ya no existe: se muestra con los
            // últimos datos guardados, marcado como no disponible, en vez
            // de desaparecer solo del carrito sin explicación.
            return { ...item, disponible: false };
        }

        return {
            ...item,
            nombre: producto.nombre,
            marca: producto.marca,
            precio: producto.precio,
            descuento: producto.descuento,
            imagen: color.imagenes[0] || item.imagen,
            disponible: true,
        };

    });

}

// Cuánto stock real queda de un color/talla puntual, según los datos más
// recientes de la API. Si todavía no cargaron (o el producto ya no
// existe), devuelve Infinity para no bloquear por error algo que no se
// puede verificar en ese momento.
function obtenerStockDisponible(idProducto, nombreColor, talla) {

    if (typeof productos === "undefined" || !Array.isArray(productos)) return Infinity;

    const producto = productos.find(p => p.id === idProducto);
    const color = producto ? producto.colores.find(c => c.nombre === nombreColor) : null;
    const tallaObj = color ? color.tallas.find(t => t.talla === talla) : null;

    return tallaObj ? tallaObj.stock : Infinity;

}

function agregarAlCarrito(producto, talla = null, cantidad = 1) {

    const carrito = obtenerCarrito();

    const color = producto.colores[0];

    // Por defecto se toma la primera talla que tenga stock (igual que
    // producto.html), no simplemente la primera de la lista aunque esté agotada.
    const primeraConStock = color.tallas.find(t => t.stock > 0);
    const tallaSeleccionada = talla || (primeraConStock ? primeraConStock.talla : "Única");

    // Ítem único = mismo producto + mismo color + misma talla
    const existente = carrito.find(item =>
        item.id === producto.id &&
        item.color === color.nombre &&
        item.talla === tallaSeleccionada
    );

    // No se puede agregar más de lo que hay en stock, contando lo que ya
    // estuviera en el carrito para ese mismo color y talla.
    const stockDisponible = obtenerStockDisponible(producto.id, color.nombre, tallaSeleccionada);
    const cantidadYaEnCarrito = existente ? existente.cantidad : 0;

    if (cantidadYaEnCarrito >= stockDisponible) {
        mostrarToast(`Ya tienes en el carrito todo el stock disponible (${stockDisponible}) de "${producto.nombre}".`, "bi-exclamation-triangle-fill");
        return;
    }

    const cantidadAAgregar = Math.min(cantidad, stockDisponible - cantidadYaEnCarrito);
    const seAjustoLaCantidad = cantidadAAgregar < cantidad;

    if (existente) {
        existente.cantidad += cantidadAAgregar;
    } else {
        carrito.push({
            id: producto.id,
            nombre: producto.nombre,
            marca: producto.marca,
            precio: producto.precio,
            descuento: producto.descuento,
            imagen: color.imagenes[0],
            color: color.nombre,
            talla: tallaSeleccionada,
            cantidad: cantidadAAgregar
        });
    }

    guardarCarrito(carrito);

    if (seAjustoLaCantidad) {
        mostrarToast(`Solo había ${stockDisponible} unidades disponibles — se agregaron ${cantidadAAgregar}.`, "bi-exclamation-triangle-fill");
    } else {
        mostrarToastCarrito(producto.nombre);
    }

}

function quitarDelCarrito(index) {
    const carrito = obtenerCarrito();
    carrito.splice(index, 1);
    guardarCarrito(carrito);
    if (typeof renderizarCarrito === "function") renderizarCarrito();
}

function cambiarCantidad(index, delta) {

    const carrito = obtenerCarrito();
    if (!carrito[index]) return;

    if (delta > 0) {
        const stockDisponible = obtenerStockDisponible(carrito[index].id, carrito[index].color, carrito[index].talla);
        if (carrito[index].cantidad >= stockDisponible) {
            mostrarToast(`No hay más stock disponible (máximo ${stockDisponible}).`, "bi-exclamation-triangle-fill");
            return;
        }
    }

    carrito[index].cantidad += delta;
    if (carrito[index].cantidad < 1) carrito[index].cantidad = 1;
    guardarCarrito(carrito);
    if (typeof renderizarCarrito === "function") renderizarCarrito();
}

function vaciarCarrito() {
    sessionStorage.removeItem(CARRITO_KEY);
    actualizarContadorCarrito();
    if (typeof renderizarCarrito === "function") renderizarCarrito();
}

function totalCarrito() {
    return obtenerCarritoActualizado().reduce((total, item) => {
        const precioFinal = item.precio - (item.precio * item.descuento / 100);
        return total + (precioFinal * item.cantidad);
    }, 0);
}

function cantidadTotalCarrito() {
    return obtenerCarrito().reduce((total, item) => total + item.cantidad, 0);
}

function actualizarContadorCarrito() {
    const total = cantidadTotalCarrito();
    const contador = document.getElementById("contadorCarrito");
    if (contador) contador.textContent = total;

    // El botón flotante no existe en carrito.html (no hace falta ahí);
    // en el resto de páginas, se le mantiene el número sincronizado.
    const contadorFlotante = document.getElementById("contadorCarritoFlotante");
    if (contadorFlotante) contadorFlotante.textContent = total;
}

// ======================================================
// TOAST DE CONFIRMACIÓN
// ======================================================

function mostrarToast(mensaje, icono = "bi-check-circle-fill") {

    let toast = document.getElementById("toastCarrito");

    if (!toast) {
        toast = document.createElement("div");
        toast.id = "toastCarrito";
        toast.className = "toast-carrito";
        document.body.appendChild(toast);
    }

    toast.innerHTML = `<i class="bi ${icono}"></i> ${mensaje}`;
    toast.classList.add("mostrar");

    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => toast.classList.remove("mostrar"), 2500);

}

function mostrarToastCarrito(nombreProducto) {
    mostrarToast(`"${nombreProducto}" se agregó al carrito`);
}

// ======================================================
// MÉTODO DE PAGO (transferencia / PayPal / WhatsApp)
// ======================================================
// La transferencia y PayPal quedan como las opciones principales; el
// WhatsApp para "coordinar" queda como una tercera opción secundaria,
// para quien prefiera pagar de otra forma (ej. contra entrega). En los
// tres casos, cuando la persona confirma que ya pagó (o que quiere
// coordinar), se registra el pedido en /api/pedidos y se abre WhatsApp
// para mandar el comprobante o coordinar los detalles.

// El número sale de la configuración de la tienda (panel superusuario).
const numeroWhatsappTienda = () => (window.CONFIG_TIENDA && window.CONFIG_TIENDA.whatsapp) || "";

// Sin WhatsApp configurado no se puede cerrar el pedido: se avisa antes
// de registrar nada, para no guardar pedidos que no llegan a ningún lado.
function hayWhatsappConfigurado() {
    if (numeroWhatsappTienda()) return true;
    const aviso = "Esta tienda todavía no tiene un WhatsApp configurado, así que no se puede enviar el pedido.";
    if (typeof mostrarToast === "function") mostrarToast(aviso, "error"); else alert(aviso);
    return false;
}

let pagoInfoCache = null;

async function obtenerInfoDePago() {
    if (pagoInfoCache) return pagoInfoCache;
    try {
        const respuesta = await fetch("/api/pago-info");
        pagoInfoCache = await respuesta.json();
    } catch (error) {
        pagoInfoCache = { banco: {}, paypalUsuario: "" };
    }
    return pagoInfoCache;
}

function registrarPedido(carrito, subtotalGeneral, metodoPago) {
    // No se espera la respuesta ni se bloquea nada: si esto falla, el
    // pedido por WhatsApp debe seguir funcionando igual.
    fetch("/api/pedidos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            items: carrito.map(item => ({
                nombre: item.nombre,
                marca: item.marca,
                color: item.color,
                talla: item.talla,
                cantidad: item.cantidad,
                precioUnitario: item.precio - (item.precio * item.descuento / 100),
            })),
            total: subtotalGeneral,
            metodoPago,
        }),
    }).catch(() => {});
}

function mensajeWhatsappPedido(carrito, subtotalGeneral, nota) {
    const lineas = carrito.map(item =>
        `- ${item.nombre} (${item.color}, talla ${item.talla}) x${item.cantidad}`
    ).join("%0A");
    const notaCodificada = nota ? `%0A%0A${encodeURIComponent(nota)}` : "";
    return `Hola, quiero hacer este pedido:%0A${lineas}%0A%0ATotal: L ${subtotalGeneral.toFixed(2)}${notaCodificada}`;
}

async function mostrarPanelMetodoPago(carrito, subtotalGeneral) {

    const panel = document.getElementById("panelMetodoPago");
    if (!panel) return;

    const seleccionado = document.querySelector('input[name="metodoPago"]:checked');
    const metodo = seleccionado ? seleccionado.value : "transferencia";

    // ======== TRANSFERENCIA BANCARIA ========
    if (metodo === "transferencia") {

        const info = await obtenerInfoDePago();
        const b = info.banco || {};

        if (!b.numero) {
            panel.innerHTML = `<p class="text-muted small mb-3">La tienda todavía no configuró sus datos bancarios. Usa "Coordinar por WhatsApp" mientras tanto.</p>`;
            return;
        }

        panel.innerHTML = `
            <div class="datos-pago">
                <p><strong>Banco:</strong> ${b.nombre || "—"}</p>
                <p><strong>Tipo de cuenta:</strong> ${b.tipoCuenta || "—"}</p>
                <p><strong>Número de cuenta:</strong> ${b.numero || "—"}</p>
                <p class="mb-3"><strong>A nombre de:</strong> ${b.titular || "—"}</p>
                <p class="small text-muted mb-3">
                    Transfiere <strong>L ${subtotalGeneral.toFixed(2)}</strong> y luego envíanos el comprobante por WhatsApp para confirmar tu pedido.
                </p>
                <a href="#" id="btnConfirmarPago" class="btn btn-success w-100">
                    <i class="bi bi-whatsapp"></i> Ya transferí — enviar comprobante
                </a>
            </div>
        `;

        document.getElementById("btnConfirmarPago").onclick = (e) => {
            e.preventDefault();
            if (!hayWhatsappConfigurado()) return;
            registrarPedido(carrito, subtotalGeneral, "transferencia");
            const mensaje = mensajeWhatsappPedido(carrito, subtotalGeneral, "Ya hice la transferencia bancaria, en un momento adjunto el comprobante.");
            window.open(`https://wa.me/${numeroWhatsappTienda()}?text=${mensaje}`, "_blank");
        };

        return;

    }

    // ======== PAYPAL ========
    if (metodo === "paypal") {

        const info = await obtenerInfoDePago();

        if (!info.paypalUsuario) {
            panel.innerHTML = `<p class="text-muted small mb-3">La tienda todavía no configuró PayPal. Usa "Coordinar por WhatsApp" mientras tanto.</p>`;
            return;
        }

        // PayPal no maneja Lempiras (HNL no es una de sus monedas
        // soportadas), así que el total se convierte a dólares con la
        // tasa configurada, y se le indica la moneda explícita al link
        // (paypal.me/usuario/monto/USD) para que no quede ambiguo.
        const tasa = Number(info.tasaCambioUSD) || 26.8;
        const montoUSD = (subtotalGeneral / tasa).toFixed(2);
        const linkPaypal = `https://paypal.me/${info.paypalUsuario}/${montoUSD}USD`;

        panel.innerHTML = `
            <p class="small text-muted mb-3">
                PayPal no maneja Lempiras, así que se cobra el equivalente en dólares:
                <strong>L ${subtotalGeneral.toFixed(2)} ≈ US$ ${montoUSD}</strong>.
                Cuando termines de pagar, confírmanos por WhatsApp.
            </p>
            <a href="${linkPaypal}" target="_blank" class="btn btn-dark w-100 mb-2">
                <i class="bi bi-credit-card-2-front"></i> Pagar US$ ${montoUSD} con PayPal
            </a>
            <a href="#" id="btnConfirmarPago" class="btn btn-outline-success w-100">
                <i class="bi bi-whatsapp"></i> Ya pagué — enviar comprobante
            </a>
        `;

        document.getElementById("btnConfirmarPago").onclick = (e) => {
            e.preventDefault();
            if (!hayWhatsappConfigurado()) return;
            registrarPedido(carrito, subtotalGeneral, "paypal");
            const mensaje = mensajeWhatsappPedido(carrito, subtotalGeneral, `Ya pagué por PayPal (US$ ${montoUSD}), en un momento adjunto el comprobante.`);
            window.open(`https://wa.me/${numeroWhatsappTienda()}?text=${mensaje}`, "_blank");
        };

        return;

    }

    // ======== WHATSAPP (coordinar directo, sin prepago) ========
    panel.innerHTML = `
        <a href="#" id="btnConfirmarPago" class="btn btn-success w-100">
            <i class="bi bi-whatsapp"></i> Finalizar pedido por WhatsApp
        </a>
    `;

    document.getElementById("btnConfirmarPago").onclick = (e) => {
        e.preventDefault();
        if (!hayWhatsappConfigurado()) return;
        registrarPedido(carrito, subtotalGeneral, "whatsapp");
        const mensaje = mensajeWhatsappPedido(carrito, subtotalGeneral, "");
        window.open(`https://wa.me/${numeroWhatsappTienda()}?text=${mensaje}`, "_blank");
    };

}

// ======================================================
// RENDERIZADO DE LA PÁGINA DEL CARRITO (carrito.html)
// ======================================================

function renderizarCarrito() {

    const contenedor = document.getElementById("carritoContenedor");
    if (!contenedor) return; // solo corre en carrito.html

    const carrito = obtenerCarritoActualizado();
    const resumen = document.getElementById("carritoResumen");
    const vacio = document.getElementById("carritoVacio");

    if (carrito.length === 0) {
        contenedor.innerHTML = "";
        if (resumen) resumen.style.display = "none";
        if (vacio) vacio.style.display = "block";
        return;
    }

    if (vacio) vacio.style.display = "none";
    if (resumen) resumen.style.display = "block";

    contenedor.innerHTML = carrito.map((item, index) => {

        const precioFinal = item.precio - (item.precio * item.descuento / 100);
        const subtotal = precioFinal * item.cantidad;

        return `
        <div class="carrito-item">

            <img src="${item.imagen}" alt="${item.nombre}">

            <div class="carrito-item-info">
                <h5>${item.nombre}</h5>
                <small>${item.marca} · Color: ${item.color} · Talla: ${item.talla}</small>
                ${!item.disponible ? `
                <div class="text-danger small mt-1">
                    <i class="bi bi-exclamation-triangle-fill"></i> Este producto ya no está disponible
                </div>
                ` : ""}
                <div class="carrito-cantidad">
                    <button onclick="cambiarCantidad(${index}, -1)">-</button>
                    <span>${item.cantidad}</span>
                    <button onclick="cambiarCantidad(${index}, 1)">+</button>
                </div>
            </div>

            <div class="text-end">
                <div class="precio mb-2">L ${subtotal.toFixed(2)}</div>
                <button class="carrito-eliminar" onclick="quitarDelCarrito(${index})" title="Eliminar">
                    <i class="bi bi-trash"></i>
                </button>
            </div>

        </div>
        `;

    }).join("");

    const subtotalGeneral = totalCarrito();
    const envio = subtotalGeneral > 0 ? 0 : 0; // envío a coordinar por WhatsApp

    const elSubtotal = document.getElementById("resumenSubtotal");
    const elTotal = document.getElementById("resumenTotal");

    if (elSubtotal) elSubtotal.textContent = `L ${subtotalGeneral.toFixed(2)}`;
    if (elTotal) elTotal.textContent = `L ${(subtotalGeneral + envio).toFixed(2)}`;

    // ======================================================
    // MÉTODO DE PAGO (transferencia / PayPal / WhatsApp)
    // ======================================================

    const metodosPago = document.getElementById("metodosPago");

    if (metodosPago) {

        const actualizarSeleccionVisual = () => {
            metodosPago.querySelectorAll(".metodo-pago-opcion").forEach(label => {
                label.classList.toggle("seleccionado", label.querySelector("input").checked);
            });
        };

        // .onchange (no addEventListener) a propósito: renderizarCarrito()
        // se llama de nuevo en cada cambio del carrito, y con
        // addEventListener se irían acumulando listeners duplicados.
        metodosPago.onchange = () => {
            actualizarSeleccionVisual();
            mostrarPanelMetodoPago(carrito, subtotalGeneral);
        };

        actualizarSeleccionVisual();
        mostrarPanelMetodoPago(carrito, subtotalGeneral);

    }

}

// Inicializar contador al cargar cualquier página
document.addEventListener("DOMContentLoaded", () => {
    actualizarContadorCarrito();
    renderizarCarrito();
});

// Se vuelve a pintar el carrito en cuanto llegan los datos actuales de la
// API (al cargar la página esto tarda un instante), para que los precios
// mostrados sean siempre los más recientes, no los que había al momento
// de agregar el producto.
document.addEventListener("productosListos", renderizarCarrito);
