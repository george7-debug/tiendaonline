// ======================================================
// TIENDA ONLINE - PANEL SUPERUSUARIO
// ======================================================

let actividadCache = [];
let pedidosCache = [];
let rolActual = null;

const elCargando = document.getElementById("cargandoSesion");
const elApp = document.getElementById("appSuper");

// ======================================================
// SESIÓN
// ======================================================

async function revisarSesion() {

    try {

        const respuesta = await fetch("/api/auth/sesion");
        const datos = await respuesta.json();

        if (datos.rol === "superusuario") {
            rolActual = "superusuario";
            elCargando.style.display = "none";
            elApp.style.display = "block";
            cargarActividad();
            cargarPedidos();
            cargarSuscriptores();
            cargarVisitas();
            cargarConfiguracion();
            return;
        }

        if (datos.rol === "admin") {
            // El admin ve Pedidos, Suscriptores y Visitas (solo consulta,
            // sin poder borrar el historial de nada) -- Actividad se
            // queda exclusiva del superusuario, ya que es justamente el
            // registro de lo que hace el admin.
            rolActual = "admin";
            ajustarPanelParaAdmin();
            elCargando.style.display = "none";
            elApp.style.display = "block";
            cargarPedidos();
            cargarSuscriptores();
            cargarVisitas();
            return;
        }

        // Sin sesión -> a iniciar sesión.
        window.location.href = "login.html";

    } catch (error) {
        console.error(error);
        window.location.href = "login.html";
    }

}

// Oculta lo que el admin no debe ver: la pestaña de Actividad completa,
// y los botones de "Borrar historial" de Pedidos/Suscriptores (esos
// siguen siendo exclusivos del superusuario, aunque el admin sí pueda
// ver y exportar esas dos listas).
function ajustarPanelParaAdmin() {

    document.querySelector('[data-bs-target="#tabActividad"]')?.closest("li")?.remove();
    document.getElementById("tabActividad")?.remove();

    // La configuración de la tienda (nombre, logo, banco...) es solo del superusuario.
    document.querySelector('[data-bs-target="#tabConfiguracion"]')?.closest("li")?.remove();
    document.getElementById("tabConfiguracion")?.remove();

    document.getElementById("btnBorrarPedidos")?.remove();
    document.getElementById("btnBorrarSuscriptores")?.remove();

    // Como Actividad ya no existe, Pedidos pasa a ser la pestaña activa
    // por defecto al entrar.
    document.querySelector('[data-bs-target="#tabPedidos"]')?.classList.add("active");
    document.getElementById("tabPedidos")?.classList.add("show", "active");

}

document.getElementById("btnCerrarSesion").addEventListener("click", async () => {
    await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ motivo: "manual" }),
    });
    window.location.href = "login.html";
});

// ======================================================
// ACTIVIDAD (BITÁCORA)
// ======================================================

const ETIQUETA_ACCION = {
    crear: `<span class="badge bg-success">Creó</span>`,
    editar: `<span class="badge bg-primary">Editó</span>`,
    eliminar: `<span class="badge bg-danger">Eliminó</span>`,
    inicio_sesion: `<span class="badge bg-dark"><i class="bi bi-box-arrow-in-right"></i> Inició sesión</span>`,
    cierre_sesion: `<span class="badge bg-secondary"><i class="bi bi-box-arrow-right"></i> Cerró sesión</span>`,
    bloqueo_login: `<span class="badge bg-warning text-dark"><i class="bi bi-shield-exclamation"></i> Bloqueo por intentos</span>`,
    exportar: `<span class="badge bg-info text-dark"><i class="bi bi-download"></i> Exportó</span>`,
    configuracion: `<span class="badge bg-primary"><i class="bi bi-gear"></i> Configuró</span>`,
};

function formatearFecha(fechaISO) {
    const fecha = new Date(fechaISO);
    return fecha.toLocaleString("es-HN", {
        day: "2-digit", month: "2-digit", year: "numeric",
        hour: "2-digit", minute: "2-digit",
    });
}

async function cargarActividad() {

    const alerta = document.getElementById("alertaActividad");
    if (!alerta) return; // el admin no tiene esta pestaña -- nada que cargar

    alerta.style.display = "none";
    alerta.innerHTML = "";

    try {

        const respuesta = await fetch("/api/bitacora");
        const datos = await respuesta.json();
        if (!respuesta.ok) throw new Error(datos.error || "No se pudo cargar la actividad.");

        renderizarActividad(datos);

    } catch (error) {
        mostrarErrorConBotonSetup(alerta, error.message, () => { cargarActividad(); cargarPedidos(); cargarSuscriptores(); });
    }

}

// Llama a /api/setup, que corre de nuevo el esquema completo (crea lo
// que falte, agrega columnas nuevas con ADD COLUMN IF NOT EXISTS). Es
// seguro llamarlo las veces que sea: si todo ya está al día, no hace
// nada. Se usa tanto en el botón de "reparar" siempre visible como en
// el aviso automático que aparece si algo falla al cargar.
async function ejecutarSetupBaseDeDatos() {
    const respuesta = await fetch("/api/setup", { method: "POST" });
    const datos = await respuesta.json();
    if (!respuesta.ok) throw new Error(datos.error || "No se pudo preparar la base de datos.");
}

document.getElementById("btnRepararBD").addEventListener("click", async (e) => {
    const boton = e.currentTarget;
    const textoOriginal = boton.innerHTML;
    boton.disabled = true;
    boton.innerHTML = `<i class="bi bi-arrow-repeat"></i> Actualizando...`;
    try {
        await ejecutarSetupBaseDeDatos();
        await cargarActividad();
        await cargarPedidos();
        await cargarSuscriptores();
        await cargarVisitas();
        mostrarToast("Listo, la base de datos ya está al día.");
    } catch (error) {
        mostrarToast(error.message, "error");
    } finally {
        boton.disabled = false;
        boton.innerHTML = textoOriginal;
    }
});

// Si las tablas "bitacora"/"pedidos" todavía no existen (primera vez
// después de agregar esta función), se muestra un botón para crearlas
// con un clic, igual que el que ya existe en el panel de productos.
function mostrarErrorConBotonSetup(elAlerta, mensaje, alTerminar) {

    elAlerta.innerHTML = `
        ${mensaje}
        <div class="mt-2">
            <button type="button" class="btn btn-sm btn-dark btn-inicializar-bd">
                Preparar base de datos
            </button>
        </div>
    `;
    elAlerta.style.display = "block";

    elAlerta.querySelector(".btn-inicializar-bd").addEventListener("click", async (e) => {
        const boton = e.target;
        boton.disabled = true;
        boton.textContent = "Preparando...";
        try {
            await ejecutarSetupBaseDeDatos();
            alTerminar();
        } catch (error) {
            mostrarToast(error.message, "error");
            boton.disabled = false;
            boton.textContent = "Preparar base de datos";
        }
    });

}

function renderizarActividad(registros) {

    actividadCache = registros;

    const cuerpo = document.getElementById("cuerpoTablaActividad");
    const vacio = document.getElementById("actividadVacia");

    if (registros.length === 0) {
        cuerpo.innerHTML = "";
        vacio.style.display = "block";
        return;
    }

    vacio.style.display = "none";

    cuerpo.innerHTML = registros.map(r => `
        <tr>
            <td class="text-nowrap">${formatearFecha(r.creado_en)}</td>
            <td class="text-capitalize">${r.rol}</td>
            <td>${ETIQUETA_ACCION[r.accion] || r.accion}</td>
            <td>${r.producto_nombre || "—"}</td>
            <td class="text-muted small">${r.detalles || ""}</td>
        </tr>
    `).join("");

}

// ======================================================
// PEDIDOS
// ======================================================

async function cargarPedidos() {

    const alerta = document.getElementById("alertaPedidos");
    alerta.style.display = "none";
    alerta.innerHTML = "";

    try {

        const respuesta = await fetch("/api/pedidos");
        const datos = await respuesta.json();
        if (!respuesta.ok) throw new Error(datos.error || "No se pudieron cargar los pedidos.");

        renderizarPedidos(datos);

    } catch (error) {
        mostrarErrorConBotonSetup(alerta, error.message, () => { cargarActividad(); cargarPedidos(); cargarSuscriptores(); });
    }

}

const ETIQUETA_METODO_PAGO = {
    transferencia: `<span class="badge bg-primary"><i class="bi bi-bank"></i> Transferencia</span>`,
    paypal: `<span class="badge bg-dark"><i class="bi bi-credit-card-2-front"></i> PayPal</span>`,
    whatsapp: `<span class="badge bg-success"><i class="bi bi-whatsapp"></i> WhatsApp</span>`,
};

const ORDEN_ESTADOS = ["pendiente", "confirmado", "enviado", "entregado"];
const ESTADOS_TERMINALES = ["entregado", "cancelado"];

// Reglas de progresión (pendiente -> confirmado -> enviado -> entregado,
// sin retroceder; cancelado disponible desde cualquier punto salvo que
// ya esté entregado/cancelado) -- SOLO aplican para el admin. El
// superusuario puede cambiar a cualquier estado sin restricciones, por
// si hace falta corregir algo.
function opcionPermitida(estadoActual, estadoOpcion) {

    if (rolActual === "superusuario") return true;

    if (ESTADOS_TERMINALES.includes(estadoActual)) {
        return estadoOpcion === estadoActual;
    }

    if (estadoOpcion === "cancelado") return true;

    return ORDEN_ESTADOS.indexOf(estadoOpcion) >= ORDEN_ESTADOS.indexOf(estadoActual);

}

function armarSelectorEstado(pedido) {

    const estadoActual = pedido.estado || "pendiente";
    const bloqueadoCompleto = rolActual === "admin" && ESTADOS_TERMINALES.includes(estadoActual);

    const opciones = [
        { valor: "pendiente", texto: "⏳ Pendiente" },
        { valor: "confirmado", texto: "✅ Confirmado" },
        { valor: "enviado", texto: "🚚 Enviado" },
        { valor: "entregado", texto: "📦 Entregado" },
        { valor: "cancelado", texto: "❌ Cancelado" },
    ];

    const opcionesHTML = opciones.map(o => {
        const seleccionado = o.valor === estadoActual ? "selected" : "";
        const deshabilitado = opcionPermitida(estadoActual, o.valor) ? "" : "disabled";
        return `<option value="${o.valor}" ${seleccionado} ${deshabilitado}>${o.texto}</option>`;
    }).join("");

    return `
        <select class="form-select form-select-sm selector-estado-pedido estado-${estadoActual}"
                data-id="${pedido.id}" data-estado-anterior="${estadoActual}"
                style="width:auto;" ${bloqueadoCompleto ? "disabled" : ""}>
            ${opcionesHTML}
        </select>
    `;

}

function renderizarPedidos(pedidos) {

    pedidosCache = pedidos;

    const contenedor = document.getElementById("listaPedidos");
    const vacio = document.getElementById("pedidosVacios");
    const resumen = document.getElementById("resumenPedidos");

    if (pedidos.length === 0) {
        contenedor.innerHTML = "";
        vacio.style.display = "block";
        resumen.textContent = "";
        return;
    }

    vacio.style.display = "none";

    const totalGeneral = pedidos.reduce((suma, p) => suma + Number(p.total), 0);
    resumen.textContent = `${pedidos.length} pedido${pedidos.length === 1 ? "" : "s"} registrados · L ${totalGeneral.toFixed(2)} en total`;

    contenedor.innerHTML = pedidos.map(pedido => {

        const items = Array.isArray(pedido.items) ? pedido.items : [];

        const filasItems = items.map(item => `
            <tr>
                <td>${item.nombre}</td>
                <td>${item.marca || "—"}</td>
                <td>${item.color || "—"}</td>
                <td>${item.talla || "—"}</td>
                <td class="text-center">${item.cantidad}</td>
                <td class="text-end">L ${Number(item.precioUnitario || 0).toFixed(2)}</td>
            </tr>
        `).join("");

        return `
        <div class="admin-card mb-3">
            <div class="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <strong>${formatearFecha(pedido.creado_en)}</strong>
                    ${ETIQUETA_METODO_PAGO[pedido.metodo_pago] || ""}
                </div>
                <div class="d-flex align-items-center gap-2">
                    ${armarSelectorEstado(pedido)}
                    <span class="precio">L ${Number(pedido.total).toFixed(2)}</span>
                </div>
            </div>
            <div class="table-responsive">
                <table class="table table-sm mb-0">
                    <thead>
                        <tr>
                            <th>Producto</th>
                            <th>Marca</th>
                            <th>Color</th>
                            <th>Talla</th>
                            <th class="text-center">Cant.</th>
                            <th class="text-end">Precio</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${filasItems}
                    </tbody>
                </table>
            </div>
        </div>
        `;

    }).join("");

}

// Delegación de eventos: los <select> de estado se recrean cada vez que
// se renderiza la lista, así que el listener va en el contenedor padre
// (que sí existe siempre) en vez de en cada <select> individual.
document.getElementById("listaPedidos").addEventListener("change", async (e) => {

    const select = e.target.closest(".selector-estado-pedido");
    if (!select) return;

    const id = Number(select.dataset.id);
    const estadoNuevo = select.value;
    const estadoAnterior = select.dataset.estadoAnterior;

    select.disabled = true;

    try {

        const respuesta = await fetch("/api/pedidos", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, estado: estadoNuevo }),
        });

        const datos = await respuesta.json();
        if (!respuesta.ok) throw new Error(datos.error || "No se pudo actualizar el estado.");

        // Se actualiza el cache local y se vuelve a pintar toda la lista,
        // para que las opciones deshabilitadas del selector (según la
        // progresión de estados) se recalculen con el valor nuevo.
        const pedido = pedidosCache.find(p => p.id === id);
        if (pedido) pedido.estado = estadoNuevo;
        renderizarPedidos(pedidosCache);

        mostrarToast("Estado del pedido actualizado.");

    } catch (error) {
        mostrarToast(error.message, "error");
        select.value = estadoAnterior || "pendiente"; // vuelve al valor anterior si falló
    } finally {
        select.disabled = false;
    }

});

// ======================================================
// DESCARGAR CSV / IMPRIMIR
// ======================================================
// Pensado para cuando se quiera borrar la bitácora o los pedidos más
// adelante: exportar primero un respaldo que se pueda volver a abrir
// (CSV, en Excel/Google Sheets) o imprimir/guardar como PDF.

function escaparCSV(valor) {
    const texto = String(valor ?? "");
    // Si el texto trae comas, comillas o saltos de línea, hay que
    // encerrarlo en comillas y duplicar las comillas internas.
    if (/[",\n]/.test(texto)) {
        return `"${texto.replace(/"/g, '""')}"`;
    }
    return texto;
}

function descargarCSV(nombreArchivo, encabezados, filas) {

    const lineas = [encabezados, ...filas].map(fila =>
        fila.map(escaparCSV).join(",")
    );

    // "\uFEFF" al inicio para que Excel abra los acentos bien (UTF-8 con BOM).
    const contenido = "\uFEFF" + lineas.join("\r\n");

    const blob = new Blob([contenido], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = nombreArchivo;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    URL.revokeObjectURL(url);

}

const TEXTO_ACCION = {
    crear: "Creó",
    editar: "Editó",
    eliminar: "Eliminó",
    inicio_sesion: "Inició sesión",
    cierre_sesion: "Cerró sesión",
    bloqueo_login: "Bloqueo por intentos",
    exportar: "Exportó",
    configuracion: "Configuró",
};

function filasActividad() {
    return actividadCache.map(r => [
        formatearFecha(r.creado_en), r.rol, TEXTO_ACCION[r.accion] || r.accion, r.producto_nombre || "", r.detalles || "",
    ]);
}

document.getElementById("btnDescargarActividad").addEventListener("click", () => {
    descargarCSV("actividad.csv", ["Fecha", "Rol", "Acción", "Producto", "Detalles"], filasActividad());
    registrarExportacion("Actividad", "csv");
});

document.getElementById("btnImprimirActividad").addEventListener("click", () => { registrarExportacion("Actividad", "impresion"); window.print(); });

document.getElementById("btnBorrarActividad").addEventListener("click", async () => {

    if (actividadCache.length === 0) {
        mostrarToast("No hay historial que borrar.", "info");
        return;
    }

    const confirmado = await mostrarConfirmacion({
        titulo: "¿Borrar todo el historial?",
        mensaje: `Vas a borrar ${actividadCache.length} registro${actividadCache.length === 1 ? "" : "s"} de actividad.\nEsta acción no se puede deshacer. Si quieres conservar un respaldo, cancela y usa primero "Descargar CSV".`,
        textoConfirmar: "Sí, borrar todo",
        peligroso: true,
    });

    if (!confirmado) return;

    const boton = document.getElementById("btnBorrarActividad");
    boton.disabled = true;
    boton.textContent = "Borrando...";

    try {
        const respuesta = await fetch("/api/bitacora", { method: "DELETE" });
        const datos = await respuesta.json();
        if (!respuesta.ok) throw new Error(datos.error || "No se pudo borrar la bitácora.");
        await cargarActividad();
        mostrarToast("Historial de actividad borrado.");
    } catch (error) {
        mostrarToast(error.message, "error");
    } finally {
        boton.disabled = false;
        boton.innerHTML = `<i class="bi bi-trash"></i> Borrar historial`;
    }

});

const ENCABEZADOS_PEDIDOS = ["Fecha del pedido", "Estado", "Total del pedido (L)", "Método de pago", "Producto", "Marca", "Color", "Talla", "Cantidad", "Precio unitario (L)"];

const TEXTO_ESTADO = {
    pendiente: "Pendiente",
    confirmado: "Confirmado",
    enviado: "Enviado",
    entregado: "Entregado",
    cancelado: "Cancelado",
};

// Una fila por producto dentro de cada pedido (no una fila por pedido),
// para poder filtrar/sumar por producto en Excel.
function filasPedidos() {
    const filas = [];
    pedidosCache.forEach(pedido => {
        const items = Array.isArray(pedido.items) ? pedido.items : [];
        items.forEach(item => {
            filas.push([
                formatearFecha(pedido.creado_en),
                TEXTO_ESTADO[pedido.estado] || pedido.estado || "Pendiente",
                Number(pedido.total).toFixed(2),
                pedido.metodo_pago || "",
                item.nombre || "",
                item.marca || "",
                item.color || "",
                item.talla || "",
                item.cantidad || "",
                Number(item.precioUnitario || 0).toFixed(2),
            ]);
        });
    });
    return filas;
}

document.getElementById("btnDescargarPedidos").addEventListener("click", () => {
    descargarCSV("pedidos.csv", ENCABEZADOS_PEDIDOS, filasPedidos());
    registrarExportacion("Pedidos", "csv");
});

document.getElementById("btnImprimirPedidos").addEventListener("click", () => { registrarExportacion("Pedidos", "impresion"); window.print(); });

document.getElementById("btnBorrarPedidos").addEventListener("click", async () => {

    if (pedidosCache.length === 0) {
        mostrarToast("No hay pedidos que borrar.", "info");
        return;
    }

    const confirmado = await mostrarConfirmacion({
        titulo: "¿Borrar todo el historial?",
        mensaje: `Vas a borrar ${pedidosCache.length} pedido${pedidosCache.length === 1 ? "" : "s"}.\nEsta acción no se puede deshacer. Si quieres conservar un respaldo, cancela y usa primero "Descargar CSV".`,
        textoConfirmar: "Sí, borrar todo",
        peligroso: true,
    });

    if (!confirmado) return;

    const boton = document.getElementById("btnBorrarPedidos");
    boton.disabled = true;
    boton.textContent = "Borrando...";

    try {
        const respuesta = await fetch("/api/pedidos", { method: "DELETE" });
        const datos = await respuesta.json();
        if (!respuesta.ok) throw new Error(datos.error || "No se pudo borrar el historial de pedidos.");
        await cargarPedidos();
        mostrarToast("Historial de pedidos borrado.");
    } catch (error) {
        mostrarToast(error.message, "error");
    } finally {
        boton.disabled = false;
        boton.innerHTML = `<i class="bi bi-trash"></i> Borrar historial`;
    }

});

// ======================================================
// SUSCRIPTORES (newsletter)
// ======================================================

let suscriptoresCache = [];

async function cargarSuscriptores() {

    const alerta = document.getElementById("alertaSuscriptores");
    alerta.style.display = "none";
    alerta.innerHTML = "";

    try {

        const respuesta = await fetch("/api/newsletter");
        const datos = await respuesta.json();
        if (!respuesta.ok) throw new Error(datos.error || "No se pudo cargar la lista de suscriptores.");

        renderizarSuscriptores(datos);

    } catch (error) {
        mostrarErrorConBotonSetup(alerta, error.message, () => { cargarActividad(); cargarPedidos(); cargarSuscriptores(); });
    }

}

function renderizarSuscriptores(suscriptores) {

    suscriptoresCache = suscriptores;

    const cuerpo = document.getElementById("cuerpoTablaSuscriptores");
    const vacio = document.getElementById("suscriptoresVacios");

    if (suscriptores.length === 0) {
        cuerpo.innerHTML = "";
        vacio.style.display = "block";
        return;
    }

    vacio.style.display = "none";

    cuerpo.innerHTML = suscriptores.map(s => `
        <tr>
            <td>${s.email}</td>
            <td class="text-nowrap">${formatearFecha(s.creado_en)}</td>
        </tr>
    `).join("");

}

function filasSuscriptores() {
    return suscriptoresCache.map(s => [s.email, formatearFecha(s.creado_en)]);
}

document.getElementById("btnDescargarSuscriptores").addEventListener("click", () => {
    descargarCSV("suscriptores.csv", ["Correo", "Suscrito desde"], filasSuscriptores());
    registrarExportacion("Suscriptores", "csv");
});

document.getElementById("btnImprimirSuscriptores").addEventListener("click", () => { registrarExportacion("Suscriptores", "impresion"); window.print(); });

document.getElementById("btnBorrarSuscriptores").addEventListener("click", async () => {

    if (suscriptoresCache.length === 0) {
        mostrarToast("No hay suscriptores que borrar.", "info");
        return;
    }

    const confirmado = await mostrarConfirmacion({
        titulo: "¿Borrar toda la lista?",
        mensaje: `Vas a borrar ${suscriptoresCache.length} correo${suscriptoresCache.length === 1 ? "" : "s"} suscritos.\nEsta acción no se puede deshacer. Si quieres conservar un respaldo, cancela y usa primero "Descargar CSV".`,
        textoConfirmar: "Sí, borrar todo",
        peligroso: true,
    });

    if (!confirmado) return;

    const boton = document.getElementById("btnBorrarSuscriptores");
    boton.disabled = true;
    boton.textContent = "Borrando...";

    try {
        const respuesta = await fetch("/api/newsletter", { method: "DELETE" });
        const datos = await respuesta.json();
        if (!respuesta.ok) throw new Error(datos.error || "No se pudo borrar la lista de suscriptores.");
        await cargarSuscriptores();
        mostrarToast("Lista de suscriptores borrada.");
    } catch (error) {
        mostrarToast(error.message, "error");
    } finally {
        boton.disabled = false;
        boton.innerHTML = `<i class="bi bi-trash"></i> Borrar historial`;
    }

});

// ======================================================
// VISITAS (Vercel Web Analytics)
// ======================================================
// La forma exacta de la respuesta de la API de Vercel puede variar según
// la versión, así que se buscan los nombres de campo de forma flexible
// (visitors/visits/count/value, requestPath/route/day/date/key) en vez
// de asumir uno fijo -- si algo no calza, se ve el error tal cual para
// poder ajustarlo.

async function cargarVisitas() {

    const alerta = document.getElementById("alertaVisitas");
    const tarjetas = document.getElementById("tarjetasVisitas");

    alerta.style.display = "none";
    alerta.innerHTML = "";

    try {

        const respuesta = await fetch("/api/analytics");
        const datos = await respuesta.json();

        if (!respuesta.ok) throw new Error(datos.error || "No se pudieron cargar las visitas.");

        renderizarVisitas(datos);

    } catch (error) {
        alerta.textContent = error.message;
        alerta.style.display = "block";
        tarjetas.style.display = "none";
    }

}

function extraerConteo(fila) {
    return fila.visitors ?? fila.visits ?? fila.count ?? fila.value ?? 0;
}

function extraerEtiqueta(fila) {
    return fila.requestPath ?? fila.route ?? fila.referrerHostname ?? fila.country ?? fila.deviceType
        ?? fila.browserName ?? fila.osName ?? fila.day ?? fila.date ?? fila.key ?? "Directo / desconocido";
}

// Pinta cualquiera de las tablas de categoría (páginas, referrers,
// países, dispositivos, navegadores, sistemas). Si esa categoría en
// particular no se pudo consultar (quedó en null, ver api/analytics.js),
// se deja la tabla vacía con un aviso sutil en vez de romper toda la
// pestaña de Visitas.
function pintarTablaCategoria(idCuerpo, resultado) {

    const cuerpo = document.getElementById(idCuerpo);
    if (!cuerpo) return;

    const filas = resultado?.data || resultado?.rows || [];

    if (filas.length === 0) {
        cuerpo.innerHTML = `<tr><td colspan="2" class="text-muted small">Sin datos todavía.</td></tr>`;
        return;
    }

    cuerpo.innerHTML = filas.map(f => `
        <tr>
            <td>${extraerEtiqueta(f)}</td>
            <td>${extraerConteo(f)}</td>
        </tr>
    `).join("");

}

function renderizarVisitas(datos) {

    document.getElementById("resumenVisitas").textContent = `Del ${datos.desde} al ${datos.hasta}, según Vercel Web Analytics.`;

    const filasPorDia = datos.visitasPorDia?.data || datos.visitasPorDia?.rows || [];
    const filasPorPagina = datos.paginasMasVistas?.data || datos.paginasMasVistas?.rows || [];

    const totalVisitantes = filasPorDia.reduce((suma, f) => suma + extraerConteo(f), 0);
    const totalPaginas = filasPorPagina.reduce((suma, f) => suma + extraerConteo(f), 0);
    const promedio = totalVisitantes > 0 ? (totalPaginas / totalVisitantes).toFixed(1) : "—";

    document.getElementById("totalVisitantes").textContent = totalVisitantes;
    document.getElementById("totalPaginasVistas").textContent = totalPaginas;
    document.getElementById("promedioVisitas").textContent = promedio;
    document.getElementById("tarjetasVisitas").style.display = "flex";

    pintarTablaCategoria("cuerpoTablaPaginasVisitas", datos.paginasMasVistas);
    pintarTablaCategoria("cuerpoTablaReferrers", datos.referrers);
    pintarTablaCategoria("cuerpoTablaPaises", datos.paises);
    pintarTablaCategoria("cuerpoTablaDispositivos", datos.dispositivos);
    pintarTablaCategoria("cuerpoTablaNavegadores", datos.navegadores);
    pintarTablaCategoria("cuerpoTablaSistemas", datos.sistemasOperativos);

}


// ======================================================
// CONFIGURACIÓN DE LA TIENDA (solo superusuario)
// ======================================================

const CAMPOS_CONFIG = {
    nombre: "cfgNombre",
    logo_url: "cfgLogoUrl",
    whatsapp: "cfgWhatsapp",
    correo: "cfgCorreo",
    facebook: "cfgFacebook",
    instagram: "cfgInstagram",
    tiktok: "cfgTiktok",
    banco_nombre: "cfgBancoNombre",
    banco_tipo_cuenta: "cfgBancoTipo",
    banco_numero: "cfgBancoNumero",
    banco_titular: "cfgBancoTitular",
    paypal_usuario: "cfgPaypal",
};

async function cargarConfiguracion() {

    const alerta = document.getElementById("alertaConfiguracion");
    alerta.style.display = "none";

    try {

        const respuesta = await fetch("/api/configuracion?todo=1");
        const datos = await respuesta.json();
        if (!respuesta.ok) throw new Error(datos.error || "No se pudo cargar la configuración.");

        Object.entries(CAMPOS_CONFIG).forEach(([clave, id]) => {
            const el = document.getElementById(id);
            if (!el) return;
            // El WhatsApp se muestra en formato legible, no como 50487462985.
            el.value = clave === "whatsapp" ? (datos.whatsapp_texto || "") : (datos[clave] || "");
        });

        if (datos.logo_url) document.getElementById("cfgLogoVista").src = datos.logo_url;

        // Primera vez: se muestra el aviso de bienvenida y se abre la pestaña.
        if (!datos.configurado) {
            document.getElementById("avisoBienvenida").style.display = "block";
            const boton = document.querySelector('[data-bs-target="#tabConfiguracion"]');
            if (boton && window.bootstrap) bootstrap.Tab.getOrCreateInstance(boton).show();
        }

    } catch (error) {
        alerta.textContent = error.message;
        alerta.style.display = "block";
    }

}

// Sube el logo a Blob (mismo endpoint que las fotos de productos) y deja
// la URL lista en el campo oculto; se guarda al pulsar "Guardar".
document.getElementById("cfgLogoArchivo").addEventListener("change", async (e) => {

    const archivo = e.target.files[0];
    if (!archivo) return;

    try {

        const datosBase64 = await new Promise((resolver, rechazar) => {
            const lector = new FileReader();
            lector.onload = () => resolver(String(lector.result).split(",")[1]);
            lector.onerror = () => rechazar(new Error("No se pudo leer la imagen."));
            lector.readAsDataURL(archivo);
        });

        const respuesta = await fetch("/api/upload", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                nombreArchivo: archivo.name,
                nombreDeseado: "logo-tienda",
                tipo: archivo.type,
                datosBase64,
            }),
        });
        const datos = await respuesta.json();
        if (!respuesta.ok) throw new Error(datos.error || "No se pudo subir el logo.");

        document.getElementById("cfgLogoUrl").value = datos.url;
        document.getElementById("cfgLogoVista").src = datos.url;
        mostrarToast("Logo subido. Pulsa «Guardar configuración» para aplicarlo.");

    } catch (error) {
        mostrarToast(error.message, "error");
        e.target.value = "";
    }

});

document.getElementById("formConfiguracion").addEventListener("submit", async (e) => {

    e.preventDefault();

    const boton = document.getElementById("btnGuardarConfiguracion");
    const textoOriginal = boton.innerHTML;
    boton.disabled = true;
    boton.innerHTML = `<i class="bi bi-hourglass-split"></i> Guardando...`;

    try {

        const valores = {};
        Object.entries(CAMPOS_CONFIG).forEach(([clave, id]) => {
            valores[clave] = document.getElementById(id).value;
        });

        const respuesta = await fetch("/api/configuracion", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ valores }),
        });
        const datos = await respuesta.json();
        if (!respuesta.ok) throw new Error(datos.error || "No se pudo guardar.");

        // Se actualiza el recuerdo del navegador (solo lo público) para que
        // el sitio muestre lo nuevo de inmediato.
        try {
            const publico = { ...datos };
            ["banco_nombre", "banco_tipo_cuenta", "banco_numero", "banco_titular", "paypal_usuario"].forEach(k => delete publico[k]);
            localStorage.setItem("tienda_config", JSON.stringify(publico));
        } catch (err) { }

        document.getElementById("avisoBienvenida").style.display = "none";
        document.getElementById("cfgWhatsapp").value = datos.whatsapp_texto || "";
        mostrarToast("Configuración guardada. El sitio ya muestra los cambios.");

    } catch (error) {
        mostrarToast(error.message, "error");
    } finally {
        boton.disabled = false;
        boton.innerHTML = textoOriginal;
    }

});

// ======================================================
// ARRANQUE
// ======================================================

revisarSesion();
