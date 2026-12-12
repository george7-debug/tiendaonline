const { sql } = require("../lib/db");
const { estaAutenticado, obtenerRol } = require("../lib/auth");
const { registrarBitacora } = require("../lib/bitacora");
const {
    CLAVES_PUBLICAS, CLAVES_PAGO, CLAVES_URL,
    asegurarTabla, leerConfiguracion, normalizarWhatsapp, formatearWhatsapp,
} = require("../lib/configuracion");

// GET  -> configuración pública de la tienda (sin sesión). Con ?todo=1 y
//         sesión (admin o superusuario), incluye también los datos de pago.
// PUT  -> admin o superusuario: guarda los valores del formulario de la
//         pestaña "Configuración".

function armarRespuesta(guardado, incluirPago) {

    const whatsapp = guardado.whatsapp || "";

    const respuesta = {
        configurado: guardado.configurado === "1",
        nombre: guardado.nombre || "",
        logo_url: guardado.logo_url || "",
        whatsapp,
        whatsapp_texto: formatearWhatsapp(whatsapp),
        whatsapp_link: whatsapp ? `https://wa.me/${whatsapp}` : "",
        correo: guardado.correo || "",
        facebook: guardado.facebook || "",
        instagram: guardado.instagram || "",
        tiktok: guardado.tiktok || "",
    };

    if (incluirPago) {
        CLAVES_PAGO.forEach(clave => { respuesta[clave] = guardado[clave] || ""; });
    }

    return respuesta;

}

module.exports = async function handler(req, res) {

    if (req.method === "GET") {
        const guardado = await leerConfiguracion();
        const incluirPago = req.query?.todo === "1" && estaAutenticado(req);
        res.setHeader("Cache-Control", "no-store");
        return res.status(200).json(armarRespuesta(guardado, incluirPago));
    }

    if (req.method === "PUT") {

        // Pueden cambiarla el admin y el superusuario.
        if (!estaAutenticado(req)) {
            return res.status(401).json({ error: "Inicia sesión para cambiar la configuración." });
        }

        const entrada = (req.body && req.body.valores) || {};
        const permitidas = [...CLAVES_PUBLICAS, ...CLAVES_PAGO];
        const limpios = {};

        for (const clave of permitidas) {

            if (!(clave in entrada)) continue;

            let valor = String(entrada[clave] ?? "").trim().slice(0, 300);

            if (clave === "whatsapp") valor = normalizarWhatsapp(valor);

            if (CLAVES_URL.includes(clave) && valor && !/^https:\/\//i.test(valor)) {
                return res.status(400).json({ error: `El enlace de "${clave}" debe empezar con https://` });
            }

            limpios[clave] = valor;

        }

        if ("nombre" in limpios && !limpios.nombre) {
            return res.status(400).json({ error: "El nombre de la tienda no puede quedar vacío." });
        }

        try {

            await asegurarTabla();

            for (const [clave, valor] of Object.entries(limpios)) {
                await sql`
                    INSERT INTO configuracion (clave, valor, actualizado)
                    VALUES (${clave}, ${valor}, now())
                    ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor, actualizado = now()
                `;
            }

            await sql`
                INSERT INTO configuracion (clave, valor, actualizado)
                VALUES ('configurado', '1', now())
                ON CONFLICT (clave) DO UPDATE SET valor = '1', actualizado = now()
            `;

            await registrarBitacora({
                rol: obtenerRol(req),
                accion: "configuracion",
                productoId: null,
                productoNombre: "Configuración de la tienda",
                detalles: "Cambió: " + Object.keys(limpios).join(", "),
            });

            const guardado = await leerConfiguracion();
            return res.status(200).json(armarRespuesta(guardado, true));

        } catch (error) {
            console.error(error);
            return res.status(500).json({ error: "No se pudo guardar la configuración: " + error.message });
        }

    }

    res.setHeader("Allow", "GET, PUT");
    return res.status(405).json({ error: "Método no permitido" });

};
