// ======================================================
// Migración: sube los productos de assets/js/productos.js
// a la base de datos Postgres. Se corre UNA sola vez, desde
// tu computadora, después de conectar la base de datos.
//
// Cómo correrlo:
//   1. vercel env pull .env.local   (trae las variables de Vercel a tu compu)
//   2. npm install
//   3. npm run migrar-productos
// ======================================================

const fs = require("fs");
const path = require("path");

cargarVariablesDeEntornoLocales();

const { sql } = require("@vercel/postgres");

function cargarVariablesDeEntornoLocales() {
    const rutaEnv = path.join(__dirname, "..", ".env.local");
    if (!fs.existsSync(rutaEnv)) return;

    const contenido = fs.readFileSync(rutaEnv, "utf-8");
    contenido.split("\n").forEach(linea => {
        const limpia = linea.trim();
        if (!limpia || limpia.startsWith("#") || !limpia.includes("=")) return;
        const [clave, ...resto] = limpia.split("=");
        const valor = resto.join("=").trim().replace(/^["']|["']$/g, "");
        if (!process.env[clave.trim()]) process.env[clave.trim()] = valor;
    });
}

function cargarProductosLocales() {
    const rutaArchivo = path.join(__dirname, "productos-iniciales.js");

    if (!fs.existsSync(rutaArchivo)) {
        throw new Error(`No encontré ${rutaArchivo}. ¿Ya tienes tu lista de productos original ahí?`);
    }

    const codigo = fs.readFileSync(rutaArchivo, "utf-8");
    // productos-iniciales.js declara "const productos = [...]"; se evalúa
    // en una función aparte (no en este archivo) y se devuelve el arreglo.
    const funcion = new Function(`${codigo}\nreturn productos;`);
    return funcion();
}

async function crearTablaSiNoExiste() {
    const rutaSchema = path.join(__dirname, "..", "db", "schema.sql");
    const esquema = fs.readFileSync(rutaSchema, "utf-8");
    await sql.query(esquema);
}

async function migrar() {

    const NOMBRES_POSIBLES = ["POSTGRES_URL", "DATABASE_URL", "POSTGRES_PRISMA_URL", "POSTGRES_URL_NON_POOLING", "DATABASE_URL_UNPOOLED"];
    if (!process.env.POSTGRES_URL) {
        const nombreEncontrado = NOMBRES_POSIBLES.find(nombre => process.env[nombre]);
        if (nombreEncontrado) process.env.POSTGRES_URL = process.env[nombreEncontrado];
    }

    if (!process.env.POSTGRES_URL) {
        console.error("Falta la variable de conexión a la base de datos. Corre primero: vercel env pull .env.local");
        process.exit(1);
    }

    console.log("Creando la tabla 'productos' (si no existe)...");
    await crearTablaSiNoExiste();

    const productos = cargarProductosLocales();
    console.log(`Encontré ${productos.length} productos en productos.js. Subiéndolos...`);

    for (const p of productos) {
        await sql`
            INSERT INTO productos
                (nombre, categoria, marca, codigo, precio, descuento, descripcion, material, nuevo, oferta, vendido, estrellas, colores)
            VALUES
                (${p.nombre}, ${p.categoria}, ${p.marca}, ${p.codigo || ""},
                 ${p.precio}, ${p.descuento || 0}, ${p.descripcion || ""}, ${p.material || ""},
                 ${!!p.nuevo}, ${!!p.oferta}, ${!!p.vendido}, ${p.estrellas || 5},
                 ${JSON.stringify(p.colores || [])}::jsonb)
        `;
        console.log(`  ✓ ${p.nombre}`);
    }

    console.log("Listo. Tus productos ya están en la base de datos.");
    console.log("A partir de ahora, edítalos desde /admin.html — scripts/productos-iniciales.js ya no hace falta (puedes borrarlo si quieres).");
    process.exit(0);
}

migrar().catch(error => {
    console.error("La migración falló:", error);
    process.exit(1);
});
