// ======================================================
// CIERRE DE SESIÓN POR INACTIVIDAD
// ======================================================
// Por seguridad, si hay una sesión de admin/superusuario abierta y no
// hay actividad por un rato -- por ejemplo, en una computadora
// compartida y se te olvida cerrar sesión, incluso si te fuiste a
// navegar la tienda pública -- se cierra sola, sin que tengas que
// hacer nada.
//
// Este archivo NO arranca solo en cualquier página: solo se activa
// automáticamente en admin.html/super.html (donde ya sabemos que hay
// sesión, si no te habrían redirigido a login.html). En el resto del
// sitio (público), lo activa sesion-admin.js, y SOLO si detecta que
// hay una sesión de verdad -- a un visitante normal sin sesión esto no
// le hace nada.

const MINUTOS_INACTIVIDAD = 0.5; // 0.5 = 30 segundos (SOLO PARA PROBAR -- volver a poner 15 después)
const MS_INACTIVIDAD = MINUTOS_INACTIVIDAD * 60 * 1000;

let temporizadorInactividad = null;
let monitorInactividadActivo = false;

function reiniciarTemporizadorInactividad() {
    if (temporizadorInactividad) clearTimeout(temporizadorInactividad);
    temporizadorInactividad = setTimeout(cerrarSesionPorInactividad, MS_INACTIVIDAD);
}

async function cerrarSesionPorInactividad() {
    try {
        await fetch("/api/auth/logout", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ motivo: "inactividad" }),
        });
    } catch (error) {
        // Si esto falla, se manda a login igual -- en el peor caso la
        // cookie sigue viva un poco más, pero la persona ya no está ahí.
    }
    window.location.href = "login.html?motivo=inactividad";
}

// Se puede llamar más de una vez sin problema (por ejemplo, si
// sesion-admin.js ya confirmó que hay sesión); la segunda llamada no
// hace nada, para no duplicar los listeners de eventos.
function iniciarMonitorInactividad() {

    if (monitorInactividadActivo) return;
    monitorInactividadActivo = true;

    // Cualquiera de estos eventos cuenta como "actividad" y reinicia el reloj.
    ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "click"].forEach(evento => {
        document.addEventListener(evento, reiniciarTemporizadorInactividad, { passive: true });
    });

    reiniciarTemporizadorInactividad();

}

// Autoarranque SOLO en admin.html/super.html: ambas páginas tienen este
// elemento (la pantalla de "cargando" mientras se confirma la sesión).
if (document.getElementById("cargandoSesion")) {
    iniciarMonitorInactividad();
}
