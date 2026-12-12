const { put } = require("@vercel/blob");
const { estaAutenticado } = require("../lib/auth");

// El body llega como JSON { nombreArchivo, tipo, datosBase64 } en vez de
// multipart/form-data, para no depender de una librería extra solo para
// parsear formularios. El panel admin arma este JSON con FileReader
// (ver assets/js/admin.js).
const TIPOS_PERMITIDOS = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const TAMANO_MAXIMO_MB = 4; // límite prudente por el tamaño de body de las funciones de Vercel

module.exports = async function handler(req, res) {

    if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return res.status(405).json({ error: "Método no permitido" });
    }

    if (!estaAutenticado(req)) {
        return res.status(401).json({ error: "Necesitas iniciar sesión como admin." });
    }

    if (!process.env.BLOB_READ_WRITE_TOKEN) {
        return res.status(500).json({
            error: "El servidor no tiene configurado el almacenamiento de imágenes (Vercel Blob)."
        });
    }

    const { nombreArchivo, nombreDeseado, tipo, datosBase64 } = req.body || {};

    if (!nombreArchivo || !tipo || !datosBase64) {
        return res.status(400).json({ error: "Falta la foto a subir." });
    }

    if (!TIPOS_PERMITIDOS.includes(tipo)) {
        return res.status(400).json({ error: "Formato de imagen no soportado (usa jpg, png, webp o gif)." });
    }

    const buffer = Buffer.from(datosBase64, "base64");

    if (buffer.length > TAMANO_MAXIMO_MB * 1024 * 1024) {
        return res.status(400).json({ error: `La imagen pesa demasiado (máximo ${TAMANO_MAXIMO_MB}MB). Comprímela e intenta de nuevo.` });
    }

    try {

        const extension = nombreArchivo.split(".").pop().toLowerCase();

        // Si el panel mandó un nombre legible (ej. "VestidoNike1"), se usa
        // ese -- limpiado de nuevo aquí también, nunca se confía en el
        // texto tal cual venga del navegador. Si no llega ninguno, se
        // usa el nombre al azar de siempre como respaldo.
        const nombreLimpio = String(nombreDeseado || "")
            .replace(/[^a-zA-Z0-9_-]/g, "")
            .slice(0, 60);

        const nombreFinal = nombreLimpio
            ? `productos/${nombreLimpio}-${Math.random().toString(36).slice(2, 6)}.${extension}`
            : `productos/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;

        const resultado = await put(nombreFinal, buffer, {
            access: "public",
            contentType: tipo,
            addRandomSuffix: false, // el nombre ya trae su propio sufijo corto arriba, no hace falta otro encima
        });

        return res.status(200).json({ url: resultado.url });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "No se pudo subir la imagen." });
    }

};
