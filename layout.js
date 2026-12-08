// layout.js
// Arma el menú lateral y la barra superior de las páginas internas,
// y reúne funciones de ayuda que usan todas las páginas.

// --- Íconos (SVG de línea) ---
const ICONOS = {
  logo: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="currentColor"/><path d="M9 23 16 9l7 14M12 18h8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  lista: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  documento: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  camion: '<path d="M1 3h15v13H1zM16 8h4l3 3v5h-7"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
  alerta: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>',
  salir: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  buscar: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  ojo: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
  lapiz: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  basura: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  circuloCheck: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4 12 14.01l-3-3"/>',
  equis: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>',
  descargar: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  flecha: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  caja: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
  billete: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  reloj: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  dinero: '<path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  siguiente: '<path d="M5 12h14M12 5l7 7-7 7"/>',
};

/** Devuelve el SVG de un ícono. */
function icono(nombre) {
  if (nombre === "logo") return ICONOS.logo;
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[nombre] || ""}</svg>`;
}

// --- Ayudas de formato ---

/** Evita que un texto escrito por el usuario rompa la página. */
function escapar(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

/** Muestra un monto como $1,234.50 */
function dinero(valor) {
  const n = parseFloat(valor);
  if (isNaN(n)) return "—";
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** "2026-12-08" → "8 dic 2026" */
function fechaBonita(iso) {
  if (!iso) return "Sin fecha";
  const f = new Date(iso + "T00:00:00");
  if (isNaN(f.getTime())) return "Fecha inválida";
  return f.toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric" }).replace(".", "");
}

/** Acepta "12,50", "12.50" o "$12.50" */
function leerMonto(texto) {
  return parseFloat(String(texto).replace("$", "").replace(",", ".").trim());
}

/** Color de la insignia según la demora (Regla 2). */
function claseDemora(estado) {
  return { "Demorado": "alerta", "En tiempo": "info", "Fecha inválida": "peligro" }[estado] || "neutro";
}

/** Color de la insignia según el estado del envío. */
function claseEstado(estado) {
  return { "En proceso": "neutro", "En tránsito": "info", "Listo para entrega": "ok", "Entregado": "ok" }[estado] || "neutro";
}

function insignia(texto, clase) {
  return `<span class="insignia ${clase}">${escapar(texto)}</span>`;
}

/** Opciones de proveedor para un <select>, incluyendo uno que no esté en la lista. */
function opcionesProveedor(seleccionado) {
  const lista = Object.keys(TIEMPOS_ESTIMADOS);
  if (seleccionado && !lista.includes(seleccionado)) lista.push(seleccionado);
  return lista.map((p) => `<option ${p === seleccionado ? "selected" : ""}>${escapar(p)}</option>`).join("");
}

function opcionesEstado(seleccionado) {
  return ESTADOS_PEDIDO.map((e) => `<option ${e === seleccionado ? "selected" : ""}>${e}</option>`).join("");
}

// --- Avisos flotantes y confirmación ---

function avisar(mensaje, tipo = "ok", enlace = null) {
  let caja = document.querySelector(".avisos");
  if (!caja) {
    caja = document.createElement("div");
    caja.className = "avisos";
    caja.setAttribute("aria-live", "polite");
    document.body.appendChild(caja);
  }
  const t = document.createElement("div");
  t.className = "toast" + (tipo === "error" ? " error" : "");
  t.innerHTML = icono(tipo === "error" ? "equis" : "circuloCheck") + `<span>${escapar(mensaje)}</span>` +
    (enlace ? `<a href="${enlace.href}">${escapar(enlace.texto)}</a>` : "");
  caja.appendChild(t);
  setTimeout(() => t.remove(), 4500);
}

/** Ventana para confirmar acciones peligrosas. Devuelve una promesa con true/false. */
function confirmar({ titulo, mensaje, boton = "Eliminar" }) {
  return new Promise((resolver) => {
    const d = document.createElement("dialog");
    d.className = "modal";
    d.innerHTML = `
      <div class="modal-cuerpo">
        <div class="modal-icono">${icono("alerta")}</div>
        <div><h3>${escapar(titulo)}</h3><p>${escapar(mensaje)}</p></div>
      </div>
      <div class="modal-acciones">
        <button type="button" class="btn btn-secundario" data-r="no">Cancelar</button>
        <button type="button" class="btn btn-peligro-lleno" data-r="si">${escapar(boton)}</button>
      </div>`;
    document.body.appendChild(d);
    d.addEventListener("click", (e) => {
      const r = e.target.closest("[data-r]");
      if (r) d.close(r.dataset.r);
      else if (e.target === d) d.close("no");
    });
    d.addEventListener("close", () => { resolver(d.returnValue === "si"); d.remove(); });
    d.showModal();
  });
}

// --- Menú lateral y barra superior ---

function montarLayout(paginaActiva, tituloPagina) {
  const usuario = usuarioActual();
  if (!usuario) return;

  const enlaces = [
    { id: "pedidos", href: "mis-pedidos.html", texto: "Mis pedidos", icono: "lista" },
    { id: "registrar", href: "registrar-pedido.html", texto: "Registrar pedido", icono: "mas" },
    { id: "detalle", href: "detalle-de-pedido.html", texto: "Detalle de pedido", icono: "documento" },
    { id: "estado", href: "estado-de-mi-pedido.html", texto: "Estado del pedido", icono: "camion" },
  ];
  const iniciales = usuario.nombre.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  const main = document.querySelector("main");
  const shell = document.createElement("div");
  shell.className = "app-shell";
  shell.innerHTML = `
    <aside class="sidebar" aria-label="Menú principal">
      <a href="index.html" class="logo logo--claro">${icono("logo")}<span>AlToque</span></a>
      <div class="menu-titulo">Gestión</div>
      <nav class="menu">
        ${enlaces.map((e) => `<a href="${e.href}" class="${e.id === paginaActiva ? "activo" : ""}" ${e.id === paginaActiva ? 'aria-current="page"' : ""}>${icono(e.icono)}<span>${e.texto}</span></a>`).join("")}
      </nav>
      <div class="menu-titulo">Herramientas</div>
      <nav class="menu">
        <a href="registrar-pedido.html#alerta">${icono("alerta")}<span>Alerta de retrasos</span></a>
      </nav>
      <div class="sidebar-pie">
        <div class="usuario">
          <div class="avatar">${escapar(iniciales)}</div>
          <div class="usuario-datos"><b>${escapar(usuario.nombre)}</b><small>${escapar(usuario.empresa || usuario.correo)}</small></div>
        </div>
        <button type="button" class="btn-salir" id="btn-salir">${icono("salir")}<span>Cerrar sesión</span></button>
      </div>
    </aside>
    <div class="fondo-menu"></div>
    <div class="app-main">
      <header class="topbar">
        <button type="button" class="btn-icono btn-menu" aria-label="Abrir menú">${icono("menu")}</button>
        <div class="topbar-ruta">AlToque / <b>${escapar(tituloPagina)}</b></div>
        <div class="topbar-derecha">
          <a href="registrar-pedido.html" class="btn btn-primario">${icono("mas")}<span>Nuevo pedido</span></a>
        </div>
      </header>
    </div>`;
  main.replaceWith(shell);
  main.classList.add("pagina");
  shell.querySelector(".app-main").appendChild(main);

  shell.querySelector("#btn-salir").addEventListener("click", cerrarSesion);
  shell.querySelector(".btn-menu").addEventListener("click", () => document.body.classList.add("menu-abierto"));
  shell.querySelector(".fondo-menu").addEventListener("click", () => document.body.classList.remove("menu-abierto"));
}
