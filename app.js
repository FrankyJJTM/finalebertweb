const API_URL = "/api/pedidos";

const PRODUCTOS = [
  { id: "mesa-roble", nombre: "Mesa de Comedor Roble", categoria: "Comedor", precio: 1450, desc: "Madera maciza de roble, 6 personas, barniz poliuretano." },
  { id: "escritorio-ind", nombre: "Escritorio Industrial Cedro", categoria: "Oficina", precio: 820, desc: "Tablero de cedro de 150x70 cm con estructura de acero." },
  { id: "rack-tv", nombre: "Rack TV Flotante Minimalista", categoria: "Sala", precio: 650, desc: "Acabado nogal natural con pasacables ocultos." },
  { id: "silla-nordica", nombre: "Silla Nórdica Artesanal", categoria: "Comedor", precio: 290, desc: "Estructura ergonómica en madera tornillo selecta." },
  { id: "biblioteca", nombre: "Estantería Librero Modular", categoria: "Oficina", precio: 980, desc: "5 niveles reforzados, ideal para estudio o sala." },
  { id: "a-medida", nombre: "Mueble Personalizado a Medida", categoria: "Sala", precio: 500, desc: "Precio base referencial sujeto a medidas y diseño." }
];

let pedidosCache = [];

// Referencias del DOM
const vistaCliente = document.getElementById("vista-cliente");
const vistaAdmin = document.getElementById("vista-admin");
const btnVistaCliente = document.getElementById("btn-vista-cliente");
const btnVistaAdmin = document.getElementById("btn-vista-admin");
const gridProductos = document.getElementById("grid-productos");
const selectProducto = document.getElementById("pedido-producto");
const inputCantidad = document.getElementById("pedido-cantidad");
const precioEstimado = document.getElementById("precio-estimado");
const formPedido = document.getElementById("form-pedido");
const listaPedidos = document.getElementById("lista-pedidos");
const badgePendientes = document.getElementById("badge-pendientes");

// Navegación entre vistas
btnVistaCliente.addEventListener("click", () => {
  vistaCliente.classList.remove("hidden");
  vistaAdmin.classList.add("hidden");
  btnVistaCliente.classList.replace("bg-amber-900", "bg-amber-600");
  btnVistaAdmin.classList.replace("bg-amber-600", "bg-amber-900");
});

btnVistaAdmin.addEventListener("click", () => {
  vistaAdmin.classList.remove("hidden");
  vistaCliente.classList.add("hidden");
  btnVistaAdmin.classList.replace("bg-amber-900", "bg-amber-600");
  btnVistaCliente.classList.replace("bg-amber-600", "bg-amber-900");
  cargarPedidos();
});

// Mostrar notificaciones
function mostrarToast(mensaje) {
  const toast = document.getElementById("toast");
  toast.textContent = mensaje;
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("hidden"), 3200);
}

// Renderizar catálogo y opciones del select
function cargarCatalogo(categoria = "Todos") {
  gridProductos.innerHTML = "";
  const filtrados = categoria === "Todos"
    ? PRODUCTOS
    : PRODUCTOS.filter(p => p.categoria === categoria);

  filtrados.forEach(prod => {
    const card = document.createElement("div");
    card.className = "bg-white rounded-2xl p-5 border border-stone-200 shadow-sm flex flex-col justify-between";
    card.innerHTML = `
      <div>
        <span class="text-xs font-semibold uppercase tracking-wider text-amber-700 bg-amber-100 px-2.5 py-1 rounded-full">${prod.categoria}</span>
        <h3 class="text-lg font-bold text-stone-900 mt-3">${prod.nombre}</h3>
        <p class="text-sm text-stone-600 mt-1">${prod.desc}</p>
      </div>
      <div class="mt-5 pt-4 border-t border-stone-100 flex items-center justify-between">
        <span class="text-lg font-bold text-stone-900">S/ ${prod.precio.toFixed(2)}</span>
        <button data-id="${prod.id}" class="btn-seleccionar bg-stone-900 hover:bg-amber-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition">
          Pedir este
        </button>
      </div>
    `;
    gridProductos.appendChild(card);
  });

  document.querySelectorAll(".btn-seleccionar").forEach(btn => {
    btn.addEventListener("click", (e) => {
      selectProducto.value = e.target.dataset.id;
      actualizarPrecio();
      document.getElementById("seccion-formulario").scrollIntoView({ behavior: "smooth" });
    });
  });
}

function inicializarSelect() {
  PRODUCTOS.forEach(p => {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = `${p.nombre} (S/ ${p.precio})`;
    selectProducto.appendChild(opt);
  });
  actualizarPrecio();
}

function actualizarPrecio() {
  const prod = PRODUCTOS.find(p => p.id === selectProducto.value);
  const cant = Math.max(1, parseInt(inputCantidad.value) || 1);
  const total = (prod ? prod.precio : 0) * cant;
  precioEstimado.textContent = `S/ ${total.toFixed(2)}`;
}

document.getElementById("filtro-categoria").addEventListener("change", (e) => cargarCatalogo(e.target.value));
selectProducto.addEventListener("change", actualizarPrecio);
inputCantidad.addEventListener("input", actualizarPrecio);

// ENVIAR PEDIDO A MYSQL VIA PYTHON (CREATE)
formPedido.addEventListener("submit", async (e) => {
  e.preventDefault();
  const btnEnviar = document.getElementById("btn-enviar");
  btnEnviar.disabled = true;
  btnEnviar.textContent = "Enviando a la base de datos...";

  const prod = PRODUCTOS.find(p => p.id === selectProducto.value);
  const cantidad = Math.max(1, parseInt(inputCantidad.value) || 1);

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cliente: document.getElementById("cliente-nombre").value.trim(),
        telefono: document.getElementById("cliente-telefono").value.trim(),
        producto: prod.nombre,
        cantidad: cantidad,
        totalEstimado: prod.precio * cantidad,
        detalles: document.getElementById("pedido-detalles").value.trim() || "Sin especificaciones adicionales"
      })
    });

    if (!res.ok) throw new Error("Error al guardar");
    formPedido.reset();
    actualizarPrecio();
    mostrarToast("✅ Pedido registrado en MySQL");
    cargarPedidos();
  } catch (error) {
    console.error("Error al guardar:", error);
    mostrarToast("❌ Error al conectar con el servidor Python / MySQL");
  } finally {
    btnEnviar.disabled = false;
    btnEnviar.textContent = "Enviar Pedido al Taller";
  }
});

// OBTENER PEDIDOS DESDE MYSQL VIA PYTHON (READ)
async function cargarPedidos() {
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error("Error al leer pedidos");
    pedidosCache = await res.json();

    const pendientes = pedidosCache.filter(p => p.estado === "Pendiente").length;
    badgePendientes.textContent = pendientes;
    renderizarPedidos();
  } catch (error) {
    console.error("Error leyendo pedidos:", error);
    listaPedidos.innerHTML = `<p class="text-red-600 text-center py-8">Error de conexión con la API de Python / MySQL.</p>`;
  }
}

// Renderizar tarjetas de pedidos en el Panel Admin
function renderizarPedidos() {
  const texto = document.getElementById("buscar-pedido").value.toLowerCase();
  const estadoFiltro = document.getElementById("filtro-estado").value;

  const filtrados = pedidosCache.filter(p => {
    const coincideTexto = p.cliente.toLowerCase().includes(texto) || p.producto.toLowerCase().includes(texto);
    const coincideEstado = estadoFiltro === "Todos" || p.estado === estadoFiltro;
    return coincideTexto && coincideEstado;
  });

  if (filtrados.length === 0) {
    listaPedidos.innerHTML = `<p class="text-stone-500 text-center py-10 bg-white rounded-xl border border-stone-200">No hay pedidos que mostrar.</p>`;
    return;
  }

  listaPedidos.innerHTML = "";
  filtrados.forEach(pedido => {
    const colorEstado =
      pedido.estado === "Completado" ? "bg-emerald-100 text-emerald-800" :
      pedido.estado === "En proceso" ? "bg-amber-100 text-amber-800" :
      "bg-red-100 text-red-800";

    const card = document.createElement("div");
    card.className = "bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-col md:flex-row justify-between gap-4";
    card.innerHTML = `
      <div class="space-y-1">
        <div class="flex items-center gap-2">
          <span class="text-xs font-bold px-2.5 py-0.5 rounded-full ${colorEstado}">${pedido.estado}</span>
          <span class="text-xs text-stone-400">ID: #${pedido.id}</span>
        </div>
        <h3 class="text-lg font-bold text-stone-900">${pedido.producto} (x${pedido.cantidad})</h3>
        <p class="text-sm text-stone-700"><strong>Cliente:</strong> ${pedido.cliente} — <strong>Tel:</strong> ${pedido.telefono}</p>
        <p class="text-sm text-stone-500"><strong>Detalles:</strong> ${pedido.detalles}</p>
        <p class="text-sm font-bold text-amber-900 pt-1">Total estimado: S/ ${Number(pedido.totalEstimado || 0).toFixed(2)}</p>
      </div>

      <div class="flex sm:flex-row md:flex-col justify-end items-end gap-2">
        <select data-id="${pedido.id}" class="select-estado border border-stone-300 rounded-lg px-3 py-1.5 text-sm bg-stone-50">
          <option value="Pendiente" ${pedido.estado === "Pendiente" ? "selected" : ""}>Pendiente</option>
          <option value="En proceso" ${pedido.estado === "En proceso" ? "selected" : ""}>En proceso</option>
          <option value="Completado" ${pedido.estado === "Completado" ? "selected" : ""}>Completado</option>
        </select>
        <button data-id="${pedido.id}" class="btn-eliminar text-xs text-red-600 hover:underline px-2 py-1">
          Eliminar pedido
        </button>
      </div>
    `;
    listaPedidos.appendChild(card);
  });

  // ACTUALIZAR ESTADO (UPDATE)
  document.querySelectorAll(".select-estado").forEach(sel => {
    sel.addEventListener("change", async (e) => {
      await fetch(`${API_URL}/${e.target.dataset.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado: e.target.value })
      });
      mostrarToast("Estado actualizado");
      cargarPedidos();
    });
  });

  // ELIMINAR PEDIDO (DELETE)
  document.querySelectorAll(".btn-eliminar").forEach(btn => {
    btn.addEventListener("click", async (e) => {
      if (confirm("¿Seguro que deseas eliminar este pedido?")) {
        await fetch(`${API_URL}/${e.target.dataset.id}`, { method: "DELETE" });
        mostrarToast("Pedido eliminado");
        cargarPedidos();
      }
    });
  });
}

document.getElementById("buscar-pedido").addEventListener("input", renderizarPedidos);
document.getElementById("filtro-estado").addEventListener("change", renderizarPedidos);

// Arrancar vista inicial
inicializarSelect();
cargarCatalogo();
cargarPedidos();
setInterval(cargarPedidos, 5000);