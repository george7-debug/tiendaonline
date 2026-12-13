// ======================================================
// JASYAM HN - PANEL ADMIN
// ======================================================
// Todo el estado del formulario de colores (fotos, tallas)
// vive en memoria en "coloresEstado" mientras se edita, y
// solo se manda al servidor cuando se aprieta "Guardar
// producto". Cada tarjeta de color en el DOM tiene
// data-indice="N" apuntando a coloresEstado[N].

let productosCache = [];
let coloresEstado = [];
let editandoId = null;
let rolActual = null;
let contadorFotosSesion = 0;

const elCargando = document.getElementById("cargandoSesion");
const elApp = document.getElementById("appAdmin");
const elVistaLista = document.getElementById("vistaLista");
const elVistaFormulario = document.getElementById("vistaFormulario");

// ======================================================
// SESIÓN
// ======================================================

async function revisarSesion() {

    try {

        const respuesta = await fetch("/api/auth/sesion");
        const datos = await respuesta.json();

        if (!datos.admin) {
            window.location.href = "login.html";
            return;
        }

        const link = document.getElementById("linkPanelSuper");
        if (link) {
            link.style.display = "inline-flex";
            if (datos.rol !== "superusuario") {
                // El admin ve menos pestañas ahí adentro (sin Actividad
                // ni poder borrar nada), así que el texto es distinto.
                link.innerHTML = `<i class="bi bi-graph-up"></i> Pedidos y visitas`;
            }
        }

        rolActual = datos.rol;

        elCargando.style.display = "none";
        elApp.style.display = "block";

        cargarProductosAdmin();

    } catch (error) {
        console.error(error);
        window.location.href = "login.html";
    }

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
// LISTA DE PRODUCTOS
// ======================================================

async function cargarProductosAdmin() {

    const alerta = document.getElementById("alertaLista");
    alerta.style.display = "none";
    alerta.innerHTML = "";

    try {

        const respuesta = await fetch("/api/productos");
        if (!respuesta.ok) throw new Error("No se pudieron cargar los productos.");

        productosCache = await respuesta.json();
        renderizarTablaProductos();

    } catch (error) {

        // La causa más común la primera vez: la tabla "productos" todavía
        // no existe en la base de datos (no hace falta terminal para
        // crearla, este botón llama a /api/setup y lo hace por ti).
        alerta.innerHTML = `
            ${error.message}
            <div class="mt-2">
                <button type="button" class="btn btn-sm btn-dark" id="btnInicializarBD">
                    Inicializar base de datos
                </button>
            </div>
        `;
        alerta.style.display = "block";

        document.getElementById("btnInicializarBD").addEventListener("click", inicializarBaseDeDatos);

    }

}

async function inicializarBaseDeDatos() {

    const boton = document.getElementById("btnInicializarBD");
    boton.disabled = true;
    boton.textContent = "Preparando...";

    try {
        const respuesta = await fetch("/api/setup", { method: "POST" });
        const datos = await respuesta.json();
        if (!respuesta.ok) throw new Error(datos.error || "No se pudo preparar la base de datos.");
        await cargarProductosAdmin();
        mostrarToast("Listo, la base de datos ya está preparada.");
    } catch (error) {
        mostrarToast(error.message, "error");
        boton.disabled = false;
        boton.textContent = "Inicializar base de datos";
    }

}

// Suma el stock de TODAS las tallas de TODOS los colores de un producto.
function stockTotal(producto) {
    return (producto.colores || []).reduce((suma, color) => {
        return suma + (color.tallas || []).reduce((s, t) => s + (Number(t.stock) || 0), 0);
    }, 0);
}

// La talla individual con menos stock (mayor a 0) -- para poder avisar
// "queda poco de la talla M" en vez de solo un número total, que puede
// verse "bien" en total pero tener una talla puntual casi agotada.
function tallaMasBaja(producto) {
    let menor = null;
    (producto.colores || []).forEach(color => {
        (color.tallas || []).forEach(t => {
            const stock = Number(t.stock) || 0;
            if (stock > 0 && (menor === null || stock < menor.stock)) {
                menor = { color: color.nombre, talla: t.talla, stock };
            }
        });
    });
    return menor;
}

const UMBRAL_STOCK_BAJO = 5;

function etiquetaStock(producto) {

    const total = stockTotal(producto);

    if (total === 0) {
        return `<span class="badge bg-danger">Agotado</span>`;
    }

    if (total <= UMBRAL_STOCK_BAJO) {
        const menor = tallaMasBaja(producto);
        const detalle = menor ? ` (${menor.color} ${menor.talla}: ${menor.stock})` : "";
        return `<span class="badge" style="background:#f59e0b;">⚠ Poco stock: ${total}${detalle}</span>`;
    }

    return `<span class="text-muted">${total} unidades</span>`;

}

function renderizarTablaProductos() {

    const cuerpo = document.getElementById("cuerpoTablaProductos");
    const vacio = document.getElementById("listaVacia");
    const total = document.getElementById("totalProductos");

    total.textContent = productosCache.length === 1
        ? "1 producto"
        : `${productosCache.length} productos`;

    const conPocoStock = productosCache.filter(p => {
        const total = stockTotal(p);
        return total > 0 && total <= UMBRAL_STOCK_BAJO;
    }).length;
    const agotados = productosCache.filter(p => stockTotal(p) === 0).length;

    if (conPocoStock > 0 || agotados > 0) {
        const avisos = [];
        if (conPocoStock > 0) avisos.push(`${conPocoStock} con poco stock`);
        if (agotados > 0) avisos.push(`${agotados} agotado${agotados === 1 ? "" : "s"}`);
        total.textContent += ` (${avisos.join(", ")})`;
    }

    if (productosCache.length === 0) {
        cuerpo.innerHTML = "";
        vacio.style.display = "block";
        return;
    }

    vacio.style.display = "none";

    cuerpo.innerHTML = productosCache.map(p => {

        const foto = p.colores?.[0]?.imagenes?.[0] || "";
        const precioFinal = p.precio - (p.precio * p.descuento / 100);

        const badges = [
            p.nuevo ? `<span class="badge bg-success">Nuevo</span>` : "",
            p.oferta ? `<span class="badge bg-danger">Oferta</span>` : "",
            p.vendido ? `<span class="badge bg-dark">Más vendido</span>` : "",
        ].join("");

        return `
        <tr>
            <td>${foto ? `<img src="${foto}" alt="">` : ""}</td>
            <td>
                <strong>${p.nombre}</strong><br>
                <small class="text-muted">${p.marca}</small>
            </td>
            <td>${p.categoria}</td>
            <td>
                L ${precioFinal.toFixed(2)}
                ${p.descuento > 0 ? `<br><small class="text-muted text-decoration-line-through">L ${p.precio.toFixed(2)}</small>` : ""}
            </td>
            <td>${etiquetaStock(p)}</td>
            <td>${badges || "—"}</td>
            <td class="text-end">
                <button class="btn btn-sm btn-outline-dark btn-editar-producto" data-id="${p.id}">
                    <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger btn-borrar-producto" data-id="${p.id}">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        </tr>
        `;

    }).join("");

}

document.getElementById("cuerpoTablaProductos").addEventListener("click", (e) => {

    const btnEditar = e.target.closest(".btn-editar-producto");
    const btnBorrar = e.target.closest(".btn-borrar-producto");

    if (btnEditar) {
        const producto = productosCache.find(p => p.id === Number(btnEditar.dataset.id));
        if (producto) abrirFormulario(producto);
    }

    if (btnBorrar) {
        borrarProducto(Number(btnBorrar.dataset.id));
    }

});

async function borrarProducto(id) {

    const producto = productosCache.find(p => p.id === id);
    const nombre = producto ? `"${producto.nombre}"` : "este producto";

    const confirmado = await mostrarConfirmacion({
        titulo: "¿Borrar este producto?",
        mensaje: `Vas a borrar ${nombre}. Esta acción no se puede deshacer.`,
        textoConfirmar: "Sí, borrar",
        peligroso: true,
    });
    if (!confirmado) return;

    try {
        const respuesta = await fetch(`/api/productos/${id}`, { method: "DELETE" });
        const datos = await respuesta.json();
        if (!respuesta.ok) throw new Error(datos.error || "No se pudo borrar el producto.");
        cargarProductosAdmin();
        mostrarToast(`${nombre} se borró correctamente.`);
    } catch (error) {
        mostrarToast(error.message, "error");
    }

}

// ======================================================
// CAMBIAR ENTRE VISTA "LISTA" Y VISTA "FORMULARIO"
// ======================================================

function mostrarVistaLista() {
    elVistaFormulario.style.display = "none";
    elVistaLista.style.display = "block";
}

function mostrarVistaFormulario() {
    elVistaLista.style.display = "none";
    elVistaFormulario.style.display = "block";
}

document.getElementById("btnNuevoProducto").addEventListener("click", () => abrirFormulario(null));

// ======================================================
// DESCARGAR CSV / IMPRIMIR EL INVENTARIO
// ======================================================

function escaparCSVInventario(valor) {
    const texto = String(valor ?? "");
    if (/[",\n]/.test(texto)) return `"${texto.replace(/"/g, '""')}"`;
    return texto;
}

document.getElementById("btnDescargarInventario").addEventListener("click", () => {

    const encabezados = ["Producto", "Marca", "Categoría", "Código", "Precio (L)", "Descuento (%)", "Stock total", "Nuevo", "En oferta", "Más vendido"];

    const filas = productosCache.map(p => [
        p.nombre,
        p.marca,
        p.categoria,
        p.codigo || "",
        Number(p.precio).toFixed(2),
        p.descuento || 0,
        stockTotal(p),
        p.nuevo ? "Sí" : "No",
        p.oferta ? "Sí" : "No",
        p.vendido ? "Sí" : "No",
    ]);

    const lineas = [encabezados, ...filas].map(fila => fila.map(escaparCSVInventario).join(","));
    const contenido = "\uFEFF" + lineas.join("\r\n"); // BOM para que Excel abra bien los acentos

    const blob = new Blob([contenido], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = "inventario.csv";
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    URL.revokeObjectURL(url);

    registrarExportacion("Inventario", "csv");

});

document.getElementById("btnImprimirInventario").addEventListener("click", () => {
    registrarExportacion("Inventario", "impresion");
    window.print();
});
document.getElementById("btnVolverLista").addEventListener("click", mostrarVistaLista);
document.getElementById("btnCancelarFormulario").addEventListener("click", mostrarVistaLista);

// ======================================================
// ABRIR FORMULARIO (nuevo o edición)
// ======================================================

function abrirFormulario(producto) {

    document.getElementById("alertaFormulario").style.display = "none";
    document.getElementById("formProducto").reset();
    contadorFotosSesion = 0;

    editandoId = producto ? producto.id : null;
    document.getElementById("tituloFormulario").textContent = producto ? "Editar producto" : "Nuevo producto";
    document.getElementById("productoId").value = producto ? producto.id : "";

    document.getElementById("campoNombre").value = producto?.nombre || "";
    document.getElementById("campoCategoria").value = producto?.categoria || "";
    document.getElementById("campoMarca").value = producto?.marca || "";
    document.getElementById("campoCodigo").value = producto?.codigo || "";
    document.getElementById("campoPrecio").value = producto?.precio ?? "";
    document.getElementById("campoDescuento").value = producto?.descuento ?? 0;
    document.getElementById("campoEstrellas").value = producto?.estrellas ?? 5;
    document.getElementById("campoMaterial").value = producto?.material || "";
    document.getElementById("campoDescripcion").value = producto?.descripcion || "";
    document.getElementById("campoNuevo").checked = !!producto?.nuevo;
    document.getElementById("campoOferta").checked = !!producto?.oferta;
    document.getElementById("campoVendido").checked = !!producto?.vendido;

    // Copia profunda de los colores (para no editar por accidente el
    // producto que sigue mostrándose en la tabla mientras se edita).
    coloresEstado = producto ? JSON.parse(JSON.stringify(producto.colores || [])) : [];

    ajustarCampoCodigo(producto);
    renderizarColores();
    mostrarVistaFormulario();

}

// El código nunca se escribe a mano al crear (se genera solo con la
// marca), y al editar solo el superusuario lo puede tocar -- el admin
// lo ve, pero no lo puede cambiar.
function ajustarCampoCodigo(producto) {

    const campoCodigo = document.getElementById("campoCodigo");
    const ayuda = document.getElementById("ayudaCodigo");

    if (!producto) {
        // Creando un producto nuevo: siempre bloqueado, para todos.
        campoCodigo.value = "";
        campoCodigo.disabled = true;
        ayuda.textContent = "Se genera solo con la marca al guardar (ej. Sazon → SA-001).";
        actualizarVistaPreviaCodigo();
        return;
    }

    // Editando uno que ya existe.
    if (rolActual === "superusuario") {
        campoCodigo.disabled = false;
        ayuda.textContent = "Como superusuario, puedes corregirlo si hace falta.";
    } else {
        campoCodigo.disabled = true;
        ayuda.textContent = "Solo el superusuario puede cambiar el código de un producto ya creado.";
    }

}

// Vista previa (solo un cálculo aproximado en el navegador, mirando los
// productos ya cargados) de cómo va a quedar el código según la marca
// que se esté escribiendo -- el valor real y definitivo lo decide el
// servidor al guardar, esto es únicamente para que se vea antes de
// guardar.
function actualizarVistaPreviaCodigo() {

    const ayuda = document.getElementById("ayudaCodigo");
    const marca = document.getElementById("campoMarca").value.trim();

    if (editandoId || !marca) {
        if (!editandoId) ayuda.textContent = "Se genera solo con la marca al guardar (ej. Sazon → SA-001).";
        return;
    }

    const prefijo = (marca.toUpperCase().replace(/[^A-ZÀ-ÚÑ]/g, "").slice(0, 2) || "XX").padEnd(2, "X");

    let maximo = 0;
    productosCache.forEach(p => {
        const coincidencia = new RegExp(`^${prefijo}-(\\d+)$`).exec(p.codigo || "");
        if (coincidencia) {
            const numero = parseInt(coincidencia[1], 10);
            if (numero > maximo) maximo = numero;
        }
    });

    const siguiente = String(maximo + 1).padStart(3, "0");
    ayuda.textContent = `Se generará como: ${prefijo}-${siguiente}`;

}

document.getElementById("campoMarca").addEventListener("input", actualizarVistaPreviaCodigo);

// ======================================================
// TARJETAS DE COLOR (fotos + tallas)
// ======================================================

const plantillaColor = document.getElementById("plantillaColor");
const listaColores = document.getElementById("listaColores");

function renderizarColores() {

    listaColores.innerHTML = "";

    coloresEstado.forEach((color, indice) => {

        const nodo = plantillaColor.content.cloneNode(true);
        const tarjeta = nodo.querySelector(".admin-color-card");
        tarjeta.dataset.indice = indice;

        tarjeta.querySelector(".campo-color-codigo").value = color.codigo || "#111111";
        tarjeta.querySelector(".campo-color-nombre").value = color.nombre || "";

        const grid = tarjeta.querySelector(".campo-color-fotos");
        (color.imagenes || []).forEach(url => grid.appendChild(crearMiniaturaFoto(url)));

        const cajaTallas = tarjeta.querySelector(".campo-color-tallas");
        (color.tallas || []).forEach(talla => cajaTallas.appendChild(crearFilaTalla(talla)));

        listaColores.appendChild(tarjeta);

    });

    document.getElementById("sinColores").style.display = coloresEstado.length === 0 ? "block" : "none";

}

function crearMiniaturaFoto(url) {
    const div = document.createElement("div");
    div.className = "admin-foto-miniatura";
    div.innerHTML = `
        <img src="${url}" alt="">
        <button type="button" class="admin-foto-quitar" title="Quitar foto">✕</button>
    `;
    return div;
}

function crearFilaTalla(talla) {
    const div = document.createElement("div");
    div.className = "admin-fila-talla";
    div.innerHTML = `
        <input type="text" class="form-control form-control-sm campo-talla-nombre" placeholder="Talla (S, M, 40...)" value="${talla?.talla || ""}">
        <input type="number" min="0" class="form-control form-control-sm campo-talla-stock" placeholder="Stock" value="${talla?.stock ?? 0}">
        <button type="button" class="btn-quitar-talla" title="Quitar talla"><i class="bi bi-x-lg"></i></button>
    `;
    return div;
}

document.getElementById("btnAgregarColor").addEventListener("click", () => {
    coloresEstado.push({ nombre: "", codigo: "#111111", imagenes: [], tallas: [{ talla: "", stock: 0 }] });
    renderizarColores();
});

// Delegación de eventos: todo lo que pasa DENTRO de una tarjeta de color
// (nombre, código, subir/quitar foto, agregar/quitar talla, quitar color
// completo) se maneja desde un solo listener en el contenedor padre,
// porque las tarjetas se crean y destruyen dinámicamente.
listaColores.addEventListener("click", async (e) => {

    const tarjeta = e.target.closest(".admin-color-card");
    if (!tarjeta) return;
    const indice = Number(tarjeta.dataset.indice);

    // Quitar el color completo
    if (e.target.closest(".btn-quitar-color")) {
        const confirmado = await mostrarConfirmacion({
            titulo: "¿Quitar este color?",
            mensaje: "Se van a quitar todas sus fotos y tallas del producto.",
            textoConfirmar: "Sí, quitar",
            peligroso: true,
        });
        if (!confirmado) return;
        coloresEstado.splice(indice, 1);
        renderizarColores();
        return;
    }

    // Agregar una fila de talla vacía
    if (e.target.closest(".btn-agregar-talla")) {
        coloresEstado[indice].tallas.push({ talla: "", stock: 0 });
        tarjeta.querySelector(".campo-color-tallas").appendChild(crearFilaTalla({ talla: "", stock: 0 }));
        return;
    }

    // Quitar una talla puntual
    const btnQuitarTalla = e.target.closest(".btn-quitar-talla");
    if (btnQuitarTalla) {
        const fila = btnQuitarTalla.closest(".admin-fila-talla");
        const posicion = [...fila.parentElement.children].indexOf(fila);
        coloresEstado[indice].tallas.splice(posicion, 1);
        fila.remove();
        return;
    }

    // Quitar una foto puntual
    const btnQuitarFoto = e.target.closest(".admin-foto-quitar");
    if (btnQuitarFoto) {
        const miniatura = btnQuitarFoto.closest(".admin-foto-miniatura");
        const posicion = [...miniatura.parentElement.children].indexOf(miniatura);
        coloresEstado[indice].imagenes.splice(posicion, 1);
        miniatura.remove();
        return;
    }

});

// Nombre y código de color: se actualizan en el estado mientras se escriben
listaColores.addEventListener("input", (e) => {

    const tarjeta = e.target.closest(".admin-color-card");
    if (!tarjeta) return;
    const indice = Number(tarjeta.dataset.indice);

    if (e.target.classList.contains("campo-color-nombre")) {
        coloresEstado[indice].nombre = e.target.value;
    }

    if (e.target.classList.contains("campo-color-codigo")) {
        coloresEstado[indice].codigo = e.target.value;
    }

    if (e.target.classList.contains("campo-talla-nombre") || e.target.classList.contains("campo-talla-stock")) {
        const cajaTallas = tarjeta.querySelector(".campo-color-tallas");
        const fila = e.target.closest(".admin-fila-talla");
        const posicion = [...cajaTallas.children].indexOf(fila);
        coloresEstado[indice].tallas[posicion] = {
            talla: fila.querySelector(".campo-talla-nombre").value,
            stock: Number(fila.querySelector(".campo-talla-stock").value) || 0,
        };
    }

});

// Subir fotos: se dispara al elegir archivo(s) en el <input type="file">
listaColores.addEventListener("change", async (e) => {

    if (!e.target.classList.contains("campo-color-input-foto")) return;

    const tarjeta = e.target.closest(".admin-color-card");
    const indice = Number(tarjeta.dataset.indice);
    const grid = tarjeta.querySelector(".campo-color-fotos");
    const archivos = [...e.target.files];
    e.target.value = ""; // para poder volver a elegir el mismo archivo despues si hace falta

    for (const archivo of archivos) {
        await subirFotoColor(archivo, indice, grid);
    }

});

// Arma un nombre legible para la foto, a partir del nombre del producto
// y la marca (ej. "Vestido Elegante" + "Nike" -> "VestidoElegante_Nike"),
// en vez de dejar que quede con el nombre críptico que trae la cámara o
// el celular. El número de foto lo agrega quien llama a esta función.
function calcularNombreBaseFoto() {

    const nombre = document.getElementById("campoNombre").value || "producto";
    const marca = document.getElementById("campoMarca").value || "";

    const limpiar = (texto) => texto
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // quita acentos
        .replace(/[^a-zA-Z0-9]/g, ""); // deja solo letras y números

    const partes = [limpiar(nombre), limpiar(marca)].filter(Boolean);
    return partes.join("_") || "producto";

}

// Reduce el tamaño de la foto en el navegador antes de subirla:
// lado mayor máximo 1400 px y JPEG calidad 80. Si algo falla, o si el
// resultado pesa más que el original, se sube la foto tal cual.
async function comprimirImagen(archivo) {

    const original = { blob: archivo, nombre: archivo.name, tipo: archivo.type };

    if (!/^image\/(jpeg|png|webp)$/.test(archivo.type)) return original;

    try {

        const bitmap = await createImageBitmap(archivo);
        const MAX = 1400;
        const escala = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height));
        const ancho = Math.round(bitmap.width * escala);
        const alto = Math.round(bitmap.height * escala);

        const canvas = document.createElement("canvas");
        canvas.width = ancho;
        canvas.height = alto;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff"; // los PNG con fondo transparente quedan sobre blanco
        ctx.fillRect(0, 0, ancho, alto);
        ctx.drawImage(bitmap, 0, 0, ancho, alto);
        if (bitmap.close) bitmap.close();

        const blob = await new Promise((ok) => canvas.toBlob(ok, "image/jpeg", 0.8));

        if (!blob || blob.size >= archivo.size) return original;

        return {
            blob,
            nombre: archivo.name.replace(/\.[^.]+$/, "") + ".jpg",
            tipo: "image/jpeg",
        };

    } catch (e) {
        return original;
    }

}

function subirFotoColor(archivo, indice, grid) {

    return new Promise((resolve) => {

        const placeholder = document.createElement("div");
        placeholder.className = "admin-foto-miniatura subiendo";
        placeholder.innerHTML = `<div class="spinner-border spinner-border-sm text-muted"></div>`;
        grid.appendChild(placeholder);

        const lector = new FileReader();
        let preparada = { nombre: archivo.name, tipo: archivo.type };

        lector.onload = async () => {

            const base64 = lector.result.split(",")[1];

            contadorFotosSesion++;
            const nombreDeseado = `${calcularNombreBaseFoto()}${contadorFotosSesion}`;

            try {

                const respuesta = await fetch("/api/upload", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        nombreArchivo: preparada.nombre,
                        nombreDeseado,
                        tipo: preparada.tipo,
                        datosBase64: base64,
                    }),
                });

                const datos = await respuesta.json();

                if (!respuesta.ok) throw new Error(datos.error || "No se pudo subir la foto.");

                coloresEstado[indice].imagenes.push(datos.url);
                placeholder.replaceWith(crearMiniaturaFoto(datos.url));

            } catch (error) {
                mostrarToast(`"${archivo.name}": ${error.message}`, "error");
                placeholder.remove();
            }

            resolve();

        };

        lector.onerror = () => {
            mostrarToast(`No se pudo leer el archivo "${archivo.name}".`, "error");
            placeholder.remove();
            resolve();
        };

        comprimirImagen(archivo).then((prep) => {
            preparada = prep;
            lector.readAsDataURL(prep.blob);
        });

    });

}

// ======================================================
// GUARDAR PRODUCTO (crear o editar)
// ======================================================

document.getElementById("formProducto").addEventListener("submit", async (e) => {

    e.preventDefault();

    const alerta = document.getElementById("alertaFormulario");
    alerta.style.display = "none";

    const datos = {
        nombre: document.getElementById("campoNombre").value.trim(),
        categoria: document.getElementById("campoCategoria").value.trim(),
        marca: document.getElementById("campoMarca").value.trim(),
        codigo: document.getElementById("campoCodigo").value.trim(),
        precio: Number(document.getElementById("campoPrecio").value),
        descuento: Number(document.getElementById("campoDescuento").value) || 0,
        estrellas: Number(document.getElementById("campoEstrellas").value) || 5,
        material: document.getElementById("campoMaterial").value.trim(),
        descripcion: document.getElementById("campoDescripcion").value.trim(),
        nuevo: document.getElementById("campoNuevo").checked,
        oferta: document.getElementById("campoOferta").checked,
        vendido: document.getElementById("campoVendido").checked,
        colores: coloresEstado,
    };

    const errores = validarProductoEnCliente(datos);

    if (errores.length > 0) {
        alerta.textContent = errores.join(" ");
        alerta.style.display = "block";
        alerta.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
    }

    const btnGuardar = document.getElementById("btnGuardarProducto");
    btnGuardar.disabled = true;
    btnGuardar.textContent = "Guardando...";

    try {

        const url = editandoId ? `/api/productos/${editandoId}` : "/api/productos";
        const metodo = editandoId ? "PUT" : "POST";

        const respuesta = await fetch(url, {
            method: metodo,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(datos),
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) throw new Error(resultado.error || "No se pudo guardar el producto.");

        await cargarProductosAdmin();
        mostrarVistaLista();
        mostrarToast(editandoId ? "Producto actualizado correctamente." : "Producto creado correctamente.");

    } catch (error) {
        alerta.textContent = error.message;
        alerta.style.display = "block";
    } finally {
        btnGuardar.disabled = false;
        btnGuardar.textContent = "Guardar producto";
    }

});

// Mismas reglas que valida el servidor (lib/productos.js), repetidas aquí
// nada más para avisar rápido sin esperar el viaje de ida y vuelta al
// servidor. El servidor las vuelve a revisar de todos modos.
function validarProductoEnCliente(datos) {

    const errores = [];

    if (!datos.nombre) errores.push("El nombre es obligatorio.");
    if (!datos.categoria) errores.push("La categoría es obligatoria.");
    if (!datos.marca) errores.push("La marca es obligatoria.");
    if (isNaN(datos.precio) || datos.precio < 0) errores.push("El precio debe ser un número válido.");

    if (!Array.isArray(datos.colores) || datos.colores.length === 0) {
        errores.push("Agrega al menos un color.");
    } else {
        datos.colores.forEach((color, i) => {
            if (!color.nombre) errores.push(`El color #${i + 1} necesita un nombre.`);
            if (!color.imagenes || color.imagenes.length === 0) errores.push(`El color "${color.nombre || i + 1}" necesita al menos una foto.`);
            if (!color.tallas || color.tallas.length === 0 || color.tallas.some(t => !t.talla)) {
                errores.push(`El color "${color.nombre || i + 1}" necesita al menos una talla con nombre.`);
            }
        });
    }

    return errores;

}

// ======================================================
// ARRANQUE
// ======================================================

revisarSesion();
