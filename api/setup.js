const fs = require("fs");
const path = require("path");
const { sql } = require("../lib/db");
const { estaAutenticado } = require("../lib/auth");

// Endpoint de un solo uso: crea/actualiza las tablas de la base de
// datos. Se llama desde el boton "Actualizar/Preparar base de datos"
// del panel. Es seguro llamarlo las veces que sea: "CREATE TABLE IF NOT
// EXISTS" y "ADD COLUMN IF NOT EXISTS" no hacen nada si ya existe.

module.exports = async function handler(req, res) {

    if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return res.status(405).json({ error: "Metodo no permitido" });
    }

    if (!estaAutenticado(req)) {
        return res.status(401).json({ error: "Necesitas iniciar sesion como admin." });
    }

    try {
        const rutaSchema = path.join(__dirname, "..", "db", "schema.sql");
        const esquema = fs.readFileSync(rutaSchema, "utf-8");
        await sql.query(esquema);
        return res.status(200).json({ ok: true });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "No se pudo preparar la base de datos: " + error.message });
    }

};
