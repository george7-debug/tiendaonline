// ======================================================
// TIENDA ONLINE - AJUSTE DE ALTURA DEL NAVBAR
// El navbar es fixed-top (sale del flujo del documento), así que
// el contenido de abajo necesita un margen igual a su altura real.
// Antes ese margen estaba "adivinado" con números fijos (85px,
// 110px, 95px...) que no coincidían con la altura real y dejaban
// un espacio en blanco feo entre el navbar y el contenido.
//
// Aquí medimos la altura real del navbar (que cambia según la
// pantalla, el tamaño de fuente cargado, etc.) y la exponemos
// como variable CSS --navbar-height, usada por .hero, .page-header
// y .catalogo-header.
// ======================================================

function ajustarAlturaNavbar() {

    const navbar = document.querySelector(".navbar.fixed-top");

    if (!navbar) return;

    document.documentElement.style.setProperty(
        "--navbar-height",
        navbar.offsetHeight + "px"
    );

}

ajustarAlturaNavbar();

window.addEventListener("load", ajustarAlturaNavbar);
window.addEventListener("resize", ajustarAlturaNavbar);

// El menú colapsable de móvil no cambia la altura del propio navbar
// (se despliega encima), pero por si el texto tarda en cargar (fuentes
// web) recalculamos una vez más cuando ya cargaron.
if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(ajustarAlturaNavbar);
}
