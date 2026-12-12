// ======================================================
// TIENDA ONLINE - NOTIFICACIONES COMPARTIDAS
// ======================================================
// Reemplaza los alert()/confirm() nativos del navegador (los cuadros
// grises genéricos) por avisos y confirmaciones con el estilo del
// sitio. Se puede usar en cualquier página que cargue este script --
// no necesita ningún HTML de por medio, arma su propio markup.

let elementoToast = null;
let temporizadorToast = null;

const ICONOS_TOAST = {
    exito: "bi-check-circle-fill",
    error: "bi-exclamation-circle-fill",
    info: "bi-info-circle-fill",
};

function mostrarToast(mensaje, tipo = "exito") {

    if (typeof sonidoExito === "function") {
        if (tipo === "error") sonidoError();
        else sonidoExito();
    }

    if (!elementoToast) {
        elementoToast = document.createElement("div");
        elementoToast.className = "toast-notificacion";
        document.body.appendChild(elementoToast);
    }

    elementoToast.className = `toast-notificacion ${tipo}`;
    elementoToast.innerHTML = `<i class="bi ${ICONOS_TOAST[tipo] || ICONOS_TOAST.info}"></i>${mensaje}`;

    // requestAnimationFrame para que el navegador registre el estado
    // inicial antes de agregar la clase que dispara la transición --
    // si no, a veces el toast aparece de golpe sin animar.
    requestAnimationFrame(() => elementoToast.classList.add("mostrar"));

    if (temporizadorToast) clearTimeout(temporizadorToast);
    temporizadorToast = setTimeout(() => {
        elementoToast.classList.remove("mostrar");
    }, 3800);

}

// Reemplaza confirm(). Se usa con await: la respuesta llega cuando la
// persona le da clic a Confirmar o Cancelar (o fuera del cuadro, que
// cuenta como Cancelar).
function mostrarConfirmacion({
    titulo = "¿Estás seguro?",
    mensaje = "",
    textoConfirmar = "Confirmar",
    textoCancelar = "Cancelar",
    peligroso = false,
} = {}) {

    return new Promise(resolve => {

        if (typeof sonidoAviso === "function") sonidoAviso();

        const modal = document.createElement("div");
        modal.className = "modal-confirmacion";
        modal.innerHTML = `
            <div class="modal-confirmacion-caja">
                <i class="bi ${peligroso ? "bi-exclamation-triangle-fill" : "bi-question-circle-fill"}"
                   style="font-size:2.5rem;color:${peligroso ? "var(--danger)" : "var(--primary)"};"></i>
                <h5 class="mt-3 mb-2">${titulo}</h5>
                <p class="text-muted mb-4" style="white-space:pre-line;">${mensaje}</p>
                <div class="d-flex gap-2 justify-content-center">
                    <button type="button" class="btn btn-outline-dark" id="btnCancelarConfirmacion">${textoCancelar}</button>
                    <button type="button" class="btn ${peligroso ? "btn-danger" : "btn-dark"}" id="btnConfirmarConfirmacion">${textoConfirmar}</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        requestAnimationFrame(() => modal.classList.add("mostrar"));

        function cerrar(resultado) {
            modal.classList.remove("mostrar");
            setTimeout(() => modal.remove(), 250);
            resolve(resultado);
        }

        modal.querySelector("#btnCancelarConfirmacion").addEventListener("click", () => cerrar(false));
        modal.querySelector("#btnConfirmarConfirmacion").addEventListener("click", () => cerrar(true));
        modal.addEventListener("click", (e) => { if (e.target === modal) cerrar(false); });

    });

}

// Avisa al servidor que se descargó un CSV o se imprimió/generó un PDF,
// para que quede en la bitácora (Actividad). No bloquea nada: si esto
// falla por lo que sea, la descarga/impresión sigue funcionando igual,
// solo no queda el registro.
function registrarExportacion(seccion, tipo) {
    fetch("/api/bitacora", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seccion, tipo }),
    }).catch(() => {});
}
