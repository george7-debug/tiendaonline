// ======================================================
// JASYAM HN - INTEGRACIÓN WHATSAPP
// El sitio es estático (sin backend), así que el formulario
// de contacto arma el mensaje y lo envía por WhatsApp.
// ======================================================

const NUMERO_WHATSAPP = "50487462985";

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

        window.open(`https://wa.me/${NUMERO_WHATSAPP}?text=${texto}`, "_blank");

        form.reset();

    });

});
