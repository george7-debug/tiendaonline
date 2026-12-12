// ======================================================
// TIENDA ONLINE - INTEGRACIÓN WHATSAPP
// El sitio es estático (sin backend), así que el formulario
// de contacto arma el mensaje y lo envía por WhatsApp.
// ======================================================

// El número sale de la configuración de la tienda (panel superusuario).
const numeroWhatsapp = () => (window.CONFIG_TIENDA && window.CONFIG_TIENDA.whatsapp) || "";

document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("formContacto");

    if (!form) return;

    form.addEventListener("submit", function (e) {

        e.preventDefault();

        const nombre = document.getElementById("nombreContacto").value.trim();
        const telefono = document.getElementById("telefonoContacto").value.trim();
        const asunto = document.getElementById("asuntoContacto").value.trim();
        const mensaje = document.getElementById("mensajeContacto").value.trim();

        const texto =
            `Hola, mi nombre es ${nombre}.%0A` +
            `Teléfono: ${telefono}%0A` +
            `Asunto: ${asunto}%0A` +
            `Mensaje: ${mensaje}`;

        if (!numeroWhatsapp()) {
            const aviso = "Esta tienda todavía no tiene un WhatsApp configurado. Intenta más tarde.";
            if (typeof mostrarToast === "function") mostrarToast(aviso, "error"); else alert(aviso);
            return;
        }

        window.open(`https://wa.me/${numeroWhatsapp()}?text=${texto}`, "_blank");

        form.reset();

    });

});
