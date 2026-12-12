// ======================================================
// TIENDA ONLINE - ESTADO DE SESIÓN ADMIN (navbar)
// ======================================================
// El ícono de personita del navbar es la puerta de entrada al
// panel admin. Si ya iniciaste sesión, te lleva directo a
// admin.html; si no, a login.html. Para cualquier otra persona
// que visite la tienda, esto es invisible: nunca necesita una
// cuenta para navegar, ver productos, agregar al carrito o
// guardar favoritos.

document.addEventListener("DOMContentLoaded", async function () {

    try {

        const respuesta = await fetch("/api/auth/sesion");
        const datos = await respuesta.json();

        const icono = document.getElementById("iconoCuenta");

        if (datos.admin) {

            if (icono) {
                icono.href = "admin.html";
                icono.title = "Panel admin";
                const i = icono.querySelector("i");
                if (i) i.className = "bi bi-person-check-fill";
            }

            // Hay sesión de verdad: se activa el mismo monitor de
            // inactividad que ya corre en admin.html/super.html
            // (definido en assets/js/inactividad.js, cargado antes que
            // este script) -- así, aunque estés navegando la tienda
            // pública con la sesión abierta, se sigue vigilando.
            if (typeof iniciarMonitorInactividad === "function") {
                iniciarMonitorInactividad();
            }

        }
        // Si no hay sesión, se deja el valor por defecto que ya trae el
        // HTML (href="login.html", ícono normal) y no se activa nada.

    } catch (error) {
        // Si /api no responde (por ejemplo, abriendo el sitio sin pasar
        // por Vercel), se deja el ícono apuntando a login.html tal cual.
        console.error("No se pudo verificar la sesión:", error);
    }

});
