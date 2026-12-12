// Devuelve los datos de pago configurados como variables de entorno en
// Vercel (nunca escritos en el código). Es información pública -- la
// necesita ver cualquiera que esté comprando en carrito.html, no
// requiere sesión. Si algo no está configurado, se devuelve vacío y el
// frontend simplemente no muestra esa opción.

// Tipo de cambio USD/HNL en vivo, con un pequeño caché en memoria (dura
// mientras la función siga "tibia" en Vercel) para no consultar el
// servicio externo en cada carga del carrito. Si el servicio externo
// falla por lo que sea, se usa PAGO_TASA_CAMBIO_USD como respaldo (o
// 26.8 si tampoco está configurada), para que el pago nunca se rompa
// por depender de un tercero.
let cacheTasaCambio = { valor: null, expiraEn: 0 };

async function obtenerTasaCambioUSD() {

    if (cacheTasaCambio.valor && Date.now() < cacheTasaCambio.expiraEn) {
        return cacheTasaCambio.valor;
    }

    try {

        const respuesta = await fetch("https://open.er-api.com/v6/latest/USD");
        const datos = await respuesta.json();
        const tasa = datos?.rates?.HNL;

        if (!tasa || isNaN(tasa)) throw new Error("La API no devolvió una tasa válida");

        cacheTasaCambio = { valor: tasa, expiraEn: Date.now() + 60 * 60 * 1000 }; // 1 hora
        return tasa;

    } catch (error) {
        console.error("No se pudo obtener el tipo de cambio en vivo, se usa el respaldo:", error);
        return Number(process.env.PAGO_TASA_CAMBIO_USD) || 26.8;
    }

}

const { leerConfiguracion } = require("../lib/configuracion");

module.exports = async function handler(req, res) {

    if (req.method !== "GET") {
        res.setHeader("Allow", "GET");
        return res.status(405).json({ error: "Método no permitido" });
    }

    // PayPal no opera en Lempiras (HNL no es una de sus monedas
    // soportadas), así que el total del carrito se convierte a dólares
    // antes de armar el link de PayPal. La tasa se trae en vivo (se
    // actualiza sola día a día); si esa fuente falla, se usa la variable
    // de entorno PAGO_TASA_CAMBIO_USD como respaldo.
    const tasaCambioUSD = await obtenerTasaCambioUSD();

    // Los datos de pago se editan desde la pestaña "Configuración" del
    // panel (tabla configuracion). Si algo no está ahí, se usa la
    // variable de entorno PAGO_* correspondiente como respaldo.
    const cfg = await leerConfiguracion();

    return res.status(200).json({
        banco: {
            nombre: cfg.banco_nombre || process.env.PAGO_BANCO_NOMBRE || "",
            tipoCuenta: cfg.banco_tipo_cuenta || process.env.PAGO_BANCO_TIPO_CUENTA || "",
            numero: cfg.banco_numero || process.env.PAGO_BANCO_NUMERO || "",
            titular: cfg.banco_titular || process.env.PAGO_BANCO_TITULAR || "",
        },
        paypalUsuario: cfg.paypal_usuario || process.env.PAGO_PAYPAL_USUARIO || "",
        tasaCambioUSD,
    });

};
