// ======================================================
// TIENDA ONLINE - SONIDOS DE INTERFAZ
// ======================================================
// Sonidos cortos y sutiles (menos de un cuarto de segundo cada uno),
// generados directamente en el navegador con la Web Audio API -- no
// dependen de ningún archivo de audio que descargar. Se usan como
// pequeño refuerzo cuando pasa algo: agregar al carrito, agregar a
// favoritos, borrar algo, o cuando aparece uno de los avisos/modales.
//
// A propósito NO suenan solos ni con la página cargando -- los
// navegadores bloquean el audio que no venga de una acción directa de
// la persona (un clic), así que estas funciones solo se llaman desde
// dentro de manejadores de clic, nunca automáticamente.

let contextoAudio = null;

function obtenerContextoAudio() {
    const AudioContextClase = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClase) return null;
    if (!contextoAudio) contextoAudio = new AudioContextClase();
    if (contextoAudio.state === "suspended") contextoAudio.resume().catch(() => {});
    return contextoAudio;
}

// Si en algún momento se agrega un botón de "silenciar sonidos" en el
// sitio, solo tiene que guardar "no" en esta clave -- todo lo demás ya
// está listo para respetarlo.
function sonidosActivados() {
    return localStorage.getItem("tienda_sonidos") !== "no";
}

function reproducirTono(frecuenciaInicial, frecuenciaFinal, duracionMs, volumen = 0.12) {

    if (!sonidosActivados()) return;

    const ctx = obtenerContextoAudio();
    if (!ctx) return;

    try {

        const oscilador = ctx.createOscillator();
        const ganancia = ctx.createGain();

        oscilador.type = "sine";
        oscilador.frequency.setValueAtTime(frecuenciaInicial, ctx.currentTime);
        oscilador.frequency.linearRampToValueAtTime(frecuenciaFinal, ctx.currentTime + duracionMs / 1000);

        ganancia.gain.setValueAtTime(volumen, ctx.currentTime);
        ganancia.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duracionMs / 1000);

        oscilador.connect(ganancia);
        ganancia.connect(ctx.destination);

        oscilador.start();
        oscilador.stop(ctx.currentTime + duracionMs / 1000);

    } catch (error) {
        // Un sonido que falla nunca debe romper la acción real (agregar,
        // borrar, etc.) -- es un extra, no algo crítico.
    }

}

// ---- Sonidos concretos que se usan en el resto del sitio ----

function sonidoExito() {
    reproducirTono(600, 900, 120);
}

function sonidoError() {
    reproducirTono(300, 220, 160, 0.1);
}

function sonidoAgregar() {
    reproducirTono(500, 800, 100);
}

function sonidoEliminar() {
    reproducirTono(500, 260, 140, 0.1);
}

function sonidoAviso() {
    reproducirTono(700, 700, 70, 0.08);
}
