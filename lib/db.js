// ======================================================
// Cliente de base de datos (Postgres, vía Neon en Vercel)
// ======================================================
// @vercel/postgres busca automáticamente la variable de entorno
// POSTGRES_URL. El problema es que, según cómo se conecte la
// integración de Neon desde el dashboard de Vercel, a veces la
// variable que realmente se crea se llama distinto (DATABASE_URL,
// POSTGRES_URL_NON_POOLING, etc). Este bloque revisa los nombres
// más comunes y, si encuentra la conexión bajo otro nombre, la
// copia a POSTGRES_URL antes de que @vercel/postgres la busque.

const NOMBRES_POSIBLES = [
    "POSTGRES_URL",
    "DATABASE_URL",
    "POSTGRES_PRISMA_URL",
    "POSTGRES_URL_NON_POOLING",
    "DATABASE_URL_UNPOOLED",
];

if (!process.env.POSTGRES_URL) {
    const nombreEncontrado = NOMBRES_POSIBLES.find(nombre => process.env[nombre]);
    if (nombreEncontrado) {
        process.env.POSTGRES_URL = process.env[nombreEncontrado];
    }
}

const { sql } = require("@vercel/postgres");

module.exports = { sql };
