// ======================================================
// TIENDA ONLINE - NEWSLETTER (inicio)
// ======================================================

document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("formNewsletter");
    if (!form) return; // solo existe en index.html

    const input = document.getElementById("emailNewsletter");
    const boton = document.getElementById("btnNewsletter");

    const modal = document.getElementById("modalNewsletter");
    const vistaCargando = document.getElementById("modalNewsletterCargando");
    const vistaExito = document.getElementById("modalNewsletterExito");
    const vistaError = document.getElementById("modalNewsletterError");
    const textoError = document.getElementById("modalNewsletterErrorTexto");

    let temporizadorCierre = null;

    function mostrarModal(estado, mensaje) {

        modal.classList.add("mostrar");

        if (estado === "exito" && typeof sonidoExito === "function") sonidoExito();
        if (estado === "error" && typeof sonidoError === "function") sonidoError();

        vistaCargando.style.display = estado === "cargando" ? "block" : "none";
        vistaExito.style.display = estado === "exito" ? "block" : "none";
        vistaError.style.display = estado === "error" ? "block" : "none";

        if (estado === "error") {
            textoError.textContent = mensaje;
        }

        if (estado === "exito") {
            // Se reinicia la animación del check por si se suscribe más
            // de una vez seguida (si no, la segunda vez no se vería
            // porque la animación ya habría "terminado").
            const circulo = modal.querySelector(".check-circulo");
            const marca = modal.querySelector(".check-marca");
            [circulo, marca].forEach(el => {
                el.style.animation = "none";
                void el.offsetWidth; // fuerza el "reflow" para que el navegador note el reinicio
                el.style.animation = "";
            });

            if (temporizadorCierre) clearTimeout(temporizadorCierre);
            temporizadorCierre = setTimeout(cerrarModal, 2800);
        }

    }

    function cerrarModal() {
        modal.classList.remove("mostrar");
    }

    document.getElementById("btnCerrarModalNewsletter").addEventListener("click", cerrarModal);

    // Clic fuera de la cajita (en el fondo oscuro) también cierra
    modal.addEventListener("click", function (e) {
        if (e.target === modal) cerrarModal();
    });

    form.addEventListener("submit", async function (e) {

        e.preventDefault();

        boton.disabled = true;
        mostrarModal("cargando");

        try {

            const respuesta = await fetch("/api/newsletter", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: input.value }),
            });

            const datos = await respuesta.json();

            if (!respuesta.ok) throw new Error(datos.error || "No se pudo completar la suscripción.");

            mostrarModal("exito");
            input.value = "";

        } catch (error) {

            mostrarModal("error", error.message);

        } finally {
            boton.disabled = false;
        }

    });

});
