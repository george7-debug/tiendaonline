// ======================================================
// CONFIGURACIÓN DE LA TIENDA (nombre, logo, contactos, redes)
// ======================================================
// Los valores se editan desde la pestaña "Configuración" del panel
// superusuario y se guardan en la base de datos. Cada página trae sus
// textos por defecto escritos en el HTML; este script los reemplaza
// con lo guardado:
//   data-cfg="nombre|whatsapp_texto|correo"  -> cambia el texto
//   data-cfg-href="whatsapp_link|facebook|instagram|tiktok" -> cambia el enlace
//   data-cfg-src="logo_url"                  -> cambia la imagen
// La última configuración se recuerda en el navegador para que la página
// no "parpadee" con los textos viejos mientras llega la respuesta.

(function () {

    const NOMBRE_POR_DEFECTO = "Tienda Online";
    const LLAVE_CACHE = "tienda_config";

    window.CONFIG_TIENDA = window.CONFIG_TIENDA || {};

    const tituloOriginal = document.title;

    function aplicar(c) {

        if (!c) return;

        window.CONFIG_TIENDA = c;

        if (c.nombre) {
            document.querySelectorAll('[data-cfg="nombre"]').forEach(el => { el.textContent = c.nombre; });
            document.title = tituloOriginal.split(NOMBRE_POR_DEFECTO).join(c.nombre);
        }

        // Teléfono: se muestra solo si hay WhatsApp configurado.
        document.querySelectorAll('[data-cfg="whatsapp_texto"]').forEach(el => {
            if (c.whatsapp_texto) el.textContent = c.whatsapp_texto;
        });
        document.querySelectorAll('[data-cfg-grupo="whatsapp"]').forEach(el => {
            el.style.display = c.whatsapp_texto ? "" : "none";
        });

        if (c.configurado) {
            document.querySelectorAll('[data-cfg="correo"]').forEach(el => { el.textContent = c.correo || "Próximamente"; });
        }

        // Íconos de WhatsApp y redes: aparecen solo cuando tienen enlace.
        const enlaces = { whatsapp_link: c.whatsapp_link, facebook: c.facebook, instagram: c.instagram, tiktok: c.tiktok };
        Object.entries(enlaces).forEach(([clave, url]) => {
            document.querySelectorAll(`[data-cfg-href="${clave}"]`).forEach(el => {
                if (url) {
                    el.href = url;
                    el.style.display = "";
                } else {
                    el.style.display = "none";
                }
            });
        });

        if (c.logo_url) {
            document.querySelectorAll('[data-cfg-src="logo_url"]').forEach(el => { el.src = c.logo_url; });
            document.querySelectorAll('link[rel~="icon"]').forEach(el => { el.href = c.logo_url; });
        }

        document.dispatchEvent(new CustomEvent("config-tienda", { detail: c }));

    }

    function iniciar() {

        try {
            const guardada = localStorage.getItem(LLAVE_CACHE);
            if (guardada) aplicar(JSON.parse(guardada));
        } catch (e) { /* sin caché, no pasa nada */ }

        fetch("/api/configuracion")
            .then(r => (r.ok ? r.json() : null))
            .then(c => {
                if (!c) return;
                aplicar(c);
                try { localStorage.setItem(LLAVE_CACHE, JSON.stringify(c)); } catch (e) { }
            })
            .catch(() => { });

    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", iniciar);
    } else {
        iniciar();
    }

})();
