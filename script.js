/* =====================================================================
   MAXIKIOSCO EL 86 — script.js

   Este archivo reemplaza las cards de producto que antes estaban
   escritas "a mano" en el HTML. Ahora:

   1. Usamos fetch() para leer productos.json
   2. Recorremos el array de productos con forEach
   3. Por cada producto armamos el HTML de la card con un template string
   4. Insertamos todas las cards juntas en el contenedor #contenedor-productos
   5. Le agregamos a cada card un "click" que abre un modal de SweetAlert2
      mostrando el detalle del producto (imagen, nombre, precio, descripción)

   Esto es exactamente el mismo patrón que usamos en el proyecto de
   prueba de la clase: fetch -> JSON -> render dinámico con JS.
   ===================================================================== */

// Formateador de precio en pesos argentinos, para que se vea "$5.000" como antes
// (Intl.NumberFormat es una herramienta nativa de JS para formatear números y moneda)
const formatoPrecio = new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 0,
});

// Formateador de fecha para mostrar "Precio al DD/MM/AA" igual que antes
function formatearFecha(fechaISO) {
    // fechaISO llega como "2026-05-12" (formato YYYY-MM-DD)
    const [anio, mes, dia] = fechaISO.split("-");
    // Tomamos los últimos 2 dígitos del año para mantener el mismo formato "12/05/26"
    const anioCorto = anio.slice(2);
    return `${dia}/${mes}/${anioCorto}`;
}

/* ===================== 1) TRAER LOS PRODUCTOS DEL JSON =====================
   fetch() hace una petición HTTP para leer el archivo productos.json.
   Como fetch() es asíncrono, usamos .then() para esperar la respuesta,
   o directamente async/await, que es más fácil de leer. */
async function cargarProductos() {
    try {
        const respuesta = await fetch("productos.json");

        // Si el archivo no se pudo cargar (404, error de red, etc.)
        if (!respuesta.ok) {
            throw new Error(`No se pudo cargar productos.json (status ${respuesta.status})`);
        }

        // Convertimos la respuesta a un array de objetos JS
        const productos = await respuesta.json();

        renderizarProductos(productos);
    } catch (error) {
        console.error("Error al cargar los productos:", error);
        mostrarErrorDeCarga();
    }
}

/* ===================== 2) RENDERIZAR LAS CARDS EN EL HTML =====================
   Recorremos el array "productos" y por cada uno armamos el HTML de la card,
   usando exactamente las mismas clases de Bootstrap + CSS custom que ya
   existían en el proyecto (product-card, product-img, product-name, etc.)
   así el diseño no cambia en nada. */
function renderizarProductos(productos) {
    const contenedor = document.getElementById("contenedor-productos");

    // .map() arma un array de strings HTML (uno por producto)
    // .join("") los une todos en un solo string sin separador
    const htmlCards = productos
        .map((producto) => {
            const precioFormateado = formatoPrecio.format(producto.precio);
            const fechaFormateada = formatearFecha(producto.fecha);

            // data-id="${producto.id}" queda guardado en el HTML de la card
            // para que después, al hacer click, sepamos qué producto es
            return `
                <div class="col">
                    <div class="card product-card h-100" data-id="${producto.id}" role="button" tabindex="0">
                        <img src="${producto.imagen}"
                            class="card-img-top product-img"
                            alt="${producto.alt}">
                        <div class="card-body d-flex flex-column">
                            <h3 class="card-title product-name">${producto.nombre}</h3>
                            <p class="product-price">${precioFormateado}</p>
                            <time datetime="${producto.fecha}" class="product-date">Precio al ${fechaFormateada}</time>
                            <button class="btn btn-add mt-auto"
                                value="${producto.id}" data-price="${producto.precio}" data-name="${producto.nombre}">
                                Añadir al carrito <i class="fa-solid fa-cart-shopping ms-1"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `;
        })
        .join("");

    contenedor.innerHTML = htmlCards;

    // Una vez que las cards ya están en el DOM, les agregamos los eventos
    activarClicksEnCards(productos);
}

/* ===================== 3) MODAL SWEETALERT2 AL TOCAR UNA CARD =====================
   Le agregamos un listener de click a cada .product-card. Al hacer click
   buscamos el producto correspondiente por su id y mostramos un modal
   con Swal.fire() mostrando imagen, nombre, precio y descripción. */
function activarClicksEnCards(productos) {
    const cards = document.querySelectorAll(".product-card");

    cards.forEach((card) => {
        card.addEventListener("click", (evento) => {
            // Si el click fue justo en el botón "Añadir al carrito", no abrimos
            // el modal de detalle (evitamos que se disparen los dos eventos juntos)
            if (evento.target.closest(".btn-add")) {
                return;
            }

            const id = Number(card.dataset.id);
            const producto = productos.find((p) => p.id === id);

            if (producto) {
                mostrarModalProducto(producto);
            }
        });

        // Accesibilidad: también permitimos abrir el modal con Enter/Espacio
        // ya que las cards tienen tabindex="0" y role="button"
        card.addEventListener("keydown", (evento) => {
            if (evento.key === "Enter" || evento.key === " ") {
                evento.preventDefault();
                card.click();
            }
        });
    });
}

// Arma y muestra el modal de SweetAlert2 con el detalle del producto
function mostrarModalProducto(producto) {
    const precioFormateado = formatoPrecio.format(producto.precio);
    const fechaFormateada = formatearFecha(producto.fecha);

    Swal.fire({
        title: producto.nombre,
        // html nos permite armar contenido más rico que solo texto plano
        html: `
            <img src="${producto.imagen}" alt="${producto.alt}"
                style="max-height:180px; object-fit:contain; margin-bottom:14px;">
            <p style="font-size:1.6rem; font-weight:800; color:#0D1B3E; margin-bottom:4px;">
                ${precioFormateado}
            </p>
            <p style="font-size:0.8rem; color:#888; margin-bottom:14px;">
                Precio al ${fechaFormateada}
            </p>
            <p style="font-size:0.95rem; color:#444;">
                ${producto.descripcion}
            </p>
        `,
        // Colores acordes a la paleta del sitio (amarillo del logo / rojo de acento)
        confirmButtonText: "Añadir al carrito",
        confirmButtonColor: "#E81C2A",
        showCancelButton: true,
        cancelButtonText: "Cerrar",
        cancelButtonColor: "#0D1B3E",
        background: "#ffffff",
        color: "#1a1a1a",
    }).then((resultado) => {
        // Si el usuario tocó "Añadir al carrito" dentro del modal
        if (resultado.isConfirmed) {
            agregarAlCarrito(producto);
        }
    });
}

/* ===================== 4) AÑADIR AL CARRITO =====================
   Función simple compartida por el botón "Añadir al carrito" de la card
   y por el botón del modal. Por ahora solo confirma con otro SweetAlert2;
   acá es donde después se puede sumar la lógica real del carrito. */
function agregarAlCarrito(producto) {
    Swal.fire({
        icon: "success",
        title: "¡Agregado!",
        text: `${producto.nombre} se sumó al carrito.`,
        confirmButtonColor: "#E81C2A",
        timer: 1800,
        timerProgressBar: true,
        showConfirmButton: false,
    });
}

// Mensaje de error visible si productos.json no se pudo cargar (ej: abriendo
// el archivo directo con doble-click en vez de un servidor local)
function mostrarErrorDeCarga() {
    const contenedor = document.getElementById("contenedor-productos");
    contenedor.innerHTML = `
        <div class="col-12 text-center py-4">
            <p class="text-white">
                No se pudieron cargar los productos. Si estás probando el sitio
                localmente, abrilo con Live Server en vez de doble-click al archivo.
            </p>
        </div>
    `;
}

/* ===================== 5) DELEGACIÓN DE EVENTO "AÑADIR AL CARRITO" =====================
   Como los botones .btn-add se crean dinámicamente, no podemos engancharles
   el evento uno por uno de entrada (todavía no existen cuando carga el script).
   Por eso escuchamos el click en el contenedor padre (que sí existe siempre)
   y revisamos si el click vino de un botón .btn-add. Esto se llama
   "delegación de eventos". */
document.addEventListener("DOMContentLoaded", () => {
    const contenedor = document.getElementById("contenedor-productos");

    contenedor.addEventListener("click", (evento) => {
        const boton = evento.target.closest(".btn-add");
        if (!boton) return;

        const id = Number(boton.value);
        const nombre = boton.dataset.name;
        const precio = Number(boton.dataset.price);

        agregarAlCarrito({ id, nombre, precio });
    });

    // Arrancamos la carga de productos apenas el DOM está listo
    cargarProductos();
});
