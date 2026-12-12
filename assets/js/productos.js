// ======================================================
// TIENDA ONLINE
// Base de datos de productos
// ======================================================

const productos = [

    {
        id: 1,
        nombre: "Camisa Oversize",
        categoria: "Hombre",
        marca: "Tienda Online",
        codigo: "BR-001",

        precio: 850,
        descuento: 25,

        descripcion: "Camisa oversize confeccionada en algodón premium. Ideal para un look moderno y casual.",

        material: "100% Algodón",

        nuevo: true,
        oferta: true,
        vendido: true,
        estrellas: 5,

        colores: [

            {
                nombre: "Azul",
                codigo: "#3c36de",

                imagenes: [
                    "assets/img/productos/camisaazul.jpg",
                    "assets/img/productos/camisacielo.jpg",
                    "assets/img/productos/camisaverde.jpg",
                ],

                tallas: [
                    { talla: "S", stock: 8 },
                    { talla: "M", stock: 12 },
                    { talla: "L", stock: 5 },
                    { talla: "XL", stock: 0 }
                ]
            },

            {
                nombre: "Verde",
                codigo: "#5ee843",

                imagenes: [
                    "assets/img/productos/camisaverde.jpg"
                ],

                tallas: [
                    { talla: "M", stock: 10 },
                    { talla: "L", stock: 6 }
                ]
            },

            {
                nombre: "Cielo",
                codigo: "#58d6ec",

                imagenes: [
                    "assets/img/productos/camisacielo.jpg"
                ],

                tallas: [
                    { talla: "M", stock: 10 },
                    { talla: "L", stock: 6 }
                ]
            }

        ]

    },

    {
        id: 2,
        nombre: "Vestido Elegance",
        categoria: "Mujer",
        marca: "Tienda Online",
        codigo: "BR-002",

        precio: 1450,
        descuento: 15,

        descripcion: "Vestido elegante perfecto para eventos especiales.",

        material: "Poliéster Premium",

        nuevo: true,
        oferta: false,
        vendido: false,
        estrellas: 4,

        colores: [

            {
                nombre: "Azul",
                codigo: "#0f6ecd",

                imagenes: [
                    "assets/img/productos/vestidoazul.jpg",
                ],

                tallas: [
                    { talla: "S", stock: 6 },
                    { talla: "M", stock: 3 },
                    { talla: "L", stock: 2 }
                ]
            },

            {
                nombre: "Negro",
                codigo: "#140202",

                imagenes: [
                    "assets/img/productos/vestidonegro.jpg"
                ],

                tallas: [
                    { talla: "S", stock: 6 },
                    { talla: "M", stock: 3 },
                    { talla: "L", stock: 2 }
                ]
            },

            {
                nombre: "Verde",
                codigo: "#0ab515",

                imagenes: [
                    "assets/img/productos/vestidoverde.jpg"
                ],

                tallas: [
                    { talla: "S", stock: 6 },
                    { talla: "M", stock: 3 },
                    { talla: "L", stock: 2 }
                ]
            }

        ]

    },

    {
        id: 3,
        nombre: "Tenis Urban",
        categoria: "Calzado",
        marca: "Nike",
        codigo: "NK-001",

        precio: 2800,
        descuento: 30,

        descripcion: "Tenis urbanos de excelente calidad para uso diario.",

        material: "Cuero Sintético",

        nuevo: false,
        oferta: true,
        vendido: true,
        estrellas: 5,

        colores: [

            {
                nombre: "Lila",
                codigo: "#5726dc",

                imagenes: [
                    "assets/img/productos/tenislila.jpg"
                ],

                tallas: [
                    { talla: "40", stock: 4 },
                    { talla: "41", stock: 6 },
                    { talla: "42", stock: 3 },
                    { talla: "43", stock: 1 }
                ]
            }, 
            {
                nombre: "Naranja",
                codigo: "#dc7226",

                imagenes: [
                    "assets/img/productos/tenisnaranja.jpg"
                ],

                tallas: [
                    { talla: "40", stock: 4 },
                    { talla: "41", stock: 6 },
                    { talla: "42", stock: 3 },
                    { talla: "43", stock: 1 }
                ]
            },
            {
                nombre: "Rojo",
                codigo: "#d8280d",

                imagenes: [
                    "assets/img/productos/tenisrojo.jpg"
                ],

                tallas: [
                    { talla: "40", stock: 4 },
                    { talla: "41", stock: 6 },
                    { talla: "42", stock: 3 },
                    { talla: "43", stock: 1 }
                ]
            }

        ]

    },

    {
        id: 4,
        nombre: "Bolso Premium",
        categoria: "Accesorios",
        marca: "Guess",
        codigo: "GS-001",

        precio: 1900,
        descuento: 10,

        descripcion: "Bolso elegante para combinar con cualquier outfit.",

        material: "Cuero",

        nuevo: false,
        oferta: false,
        vendido: true,
        estrellas: 5,

        colores: [

            {
                nombre: "Blanco",
                codigo: "#fbfbfb",

                imagenes: [
                    "assets/img/productos/bolsoblanco.jpg"
                ],

                tallas: [
                    { talla: "Única", stock: 10 }
                ]
            },
            {
                nombre: "Lila",
                codigo: "#b343df",

                imagenes: [
                    "assets/img/productos/bolsolila.jpg"
                ],

                tallas: [
                    { talla: "Única", stock: 10 }
                ]
            },
            {
                nombre: "Rojo",
                codigo: "#c42121",

                imagenes: [
                    "assets/img/productos/bolsorojo.jpg"
                ],

                tallas: [
                    { talla: "Única", stock: 10 }
                ]
            }

        ]

    }

];