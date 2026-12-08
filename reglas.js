// reglas.js
// Reglas de negocio de AlToque (gestión de pedidos de importación / dropshipping)

// Tiempos estimados de entrega por proveedor, en días
const TIEMPOS_ESTIMADOS = {
  "AliExpress": 25,
  "1688.com": 20,
  "DHgate": 30,
  "Temu": 15,
  "Shenzhen Dropship Ltd.": 35,
};

// Estados por los que pasa un pedido, en orden
const ESTADOS_PEDIDO = ["En proceso", "En tránsito", "Listo para entrega", "Entregado"];
const ESTADOS_SIN_DEMORA = ["Listo para entrega", "Entregado"];

/**
 * REGLA 1 — Saldo pendiente
 * saldo = precioTotal - montoAdelantado
 * - Nunca negativo (si adelantó de más, saldo = 0)
 * - Si ya está pagado, saldo = 0 sin importar el cálculo
 * - Si faltan datos, devuelve null (el llamador debe mostrar "Datos incompletos")
 */
function calcularSaldoPendiente(precioTotal, montoAdelantado, pagado) {
  if (pagado) {
    return 0;
  }
  const precio = parseFloat(precioTotal);
  const adelanto = parseFloat(montoAdelantado);

  if (isNaN(precio) || isNaN(adelanto)) {
    return null; // Datos incompletos
  }

  const saldo = precio - adelanto;
  return saldo < 0 ? 0 : saldo;
}

/**
 * REGLA 2 — Pedido demorado
 * Compara días transcurridos desde fechaPedido contra el tiempo estimado
 * del proveedor. Devuelve uno de:
 *   "Demorado" | "En tiempo" | "Sin estimar" | "Fecha no registrada" | "Fecha inválida"
 */
function calcularEstadoDemora(fechaPedido, proveedor, estadoActual, fechaHoy = new Date()) {
  if (ESTADOS_SIN_DEMORA.includes(estadoActual)) {
    return "En tiempo"; // ya llegó, nunca es demorado
  }

  if (!fechaPedido) {
    return "Fecha no registrada";
  }

  const fechaPed = new Date(fechaPedido);
  if (isNaN(fechaPed.getTime())) {
    return "Fecha inválida";
  }
  if (fechaPed > fechaHoy) {
    return "Fecha inválida"; // fecha en el futuro
  }

  const tiempoEstimado = TIEMPOS_ESTIMADOS[proveedor];
  if (tiempoEstimado === undefined) {
    return "Sin estimar";
  }

  const msPorDia = 1000 * 60 * 60 * 24;
  const diasTranscurridos = Math.floor((fechaHoy - fechaPed) / msPorDia);

  return diasTranscurridos > tiempoEstimado ? "Demorado" : "En tiempo";
}

/** Fecha estimada de llegada: fecha del pedido + días del proveedor. Devuelve "AAAA-MM-DD" o null. */
function calcularFechaEstimada(fechaPedido, proveedor) {
  const dias = TIEMPOS_ESTIMADOS[proveedor];
  if (!fechaPedido || dias === undefined) return null;
  const f = new Date(fechaPedido + "T00:00:00");
  if (isNaN(f.getTime())) return null;
  f.setDate(f.getDate() + dias);
  return fechaISO(f);
}

/** Convierte una fecha a texto "AAAA-MM-DD" (hora local). */
function fechaISO(fecha) {
  const f = new Date(fecha);
  f.setMinutes(f.getMinutes() - f.getTimezoneOffset());
  return f.toISOString().slice(0, 10);
}

// --- Comprobación de los dos ejemplos (revisar en la consola del navegador) ---
console.log(
  "Ejemplo Regla 1 (esperado $170):",
  calcularSaldoPendiente(250.0, 80.0, false)
);
console.log(
  "Ejemplo Regla 2 (esperado 'Demorado'):",
  calcularEstadoDemora("2026-08-18", "1688.com", "En tránsito", new Date("2026-09-12"))
);

// --- Almacenamiento de pedidos (localStorage, separado por usuario) ---

/** Cada usuario tiene su propia lista de pedidos. */
function clavePedidos() {
  const correo = localStorage.getItem("altoque_sesion") || "invitado";
  return "altoque_pedidos:" + correo;
}

/** Fecha de hace N días, para que los ejemplos siempre se vean actuales. */
function haceDias(n) {
  const f = new Date();
  f.setDate(f.getDate() - n);
  return fechaISO(f);
}

function pedidosDeEjemplo() {
  return [
    { id: 1, cliente: "Carlos Méndez", producto: "Smartwatch Xiaomi Band 8", proveedor: "1688.com", fechaPedido: haceDias(28), estadoActual: "En tránsito", precioTotal: 150.0, montoAdelantado: 50.0, pagado: false },
    { id: 2, cliente: "María González", producto: "Auriculares Bluetooth JBL", proveedor: "AliExpress", fechaPedido: haceDias(10), estadoActual: "En tránsito", precioTotal: 120.0, montoAdelantado: 60.0, pagado: false },
    { id: 3, cliente: "Lucía Herrera", producto: "Funda iPhone 15 Pro Max", proveedor: "DHgate", fechaPedido: haceDias(33), estadoActual: "Listo para entrega", precioTotal: 45.0, montoAdelantado: 45.0, pagado: true },
    { id: 4, cliente: "Andrés Ríos", producto: "Cargador inalámbrico 65W", proveedor: "Temu", fechaPedido: haceDias(4), estadoActual: "En proceso", precioTotal: 60.0, montoAdelantado: 20.0, pagado: false },
    { id: 5, cliente: "Sofía Vargas", producto: "Cable USB-C trenzado 2m", proveedor: "Proveedor Nuevo SAC", fechaPedido: haceDias(12), estadoActual: "En tránsito", precioTotal: 25.0, montoAdelantado: 0, pagado: false },
    { id: 6, cliente: "Diego Castillo", producto: "Lámpara LED de escritorio", proveedor: "Shenzhen Dropship Ltd.", fechaPedido: haceDias(41), estadoActual: "En tránsito", precioTotal: 80.0, montoAdelantado: 30.0, pagado: false },
    { id: 7, cliente: "Valeria Paredes", producto: "Mini proyector portátil", proveedor: "AliExpress", fechaPedido: haceDias(45), estadoActual: "Entregado", precioTotal: 210.0, montoAdelantado: 100.0, pagado: true },
  ];
}

function guardarPedidos(pedidos) {
  localStorage.setItem(clavePedidos(), JSON.stringify(pedidos));
}

/** Devuelve todos los pedidos del usuario. Si es la primera vez, carga los de ejemplo. */
function obtenerPedidos() {
  const guardado = localStorage.getItem(clavePedidos());
  if (guardado === null) {
    const ejemplos = pedidosDeEjemplo();
    guardarPedidos(ejemplos);
    return ejemplos;
  }
  return JSON.parse(guardado);
}

/** Guarda un pedido nuevo (le asigna un id automático) y lo devuelve. */
function agregarPedido(pedido) {
  const pedidos = obtenerPedidos();
  const nuevoId = pedidos.length > 0 ? Math.max(...pedidos.map((p) => p.id)) + 1 : 1;
  const pedidoConId = { id: nuevoId, ...pedido };
  pedidos.push(pedidoConId);
  guardarPedidos(pedidos);
  return pedidoConId;
}

/** Busca un pedido por id. */
function obtenerPedidoPorId(id) {
  return obtenerPedidos().find((p) => p.id === Number(id));
}

/** Actualiza campos de un pedido existente (editar, marcar como pagado, cambiar estado). */
function actualizarPedido(id, cambios) {
  const pedidos = obtenerPedidos();
  const index = pedidos.findIndex((p) => p.id === Number(id));
  if (index === -1) return null;
  pedidos[index] = { ...pedidos[index], ...cambios };
  guardarPedidos(pedidos);
  return pedidos[index];
}

/** Elimina un pedido. Devuelve true si lo encontró. */
function eliminarPedido(id) {
  const pedidos = obtenerPedidos();
  const restantes = pedidos.filter((p) => p.id !== Number(id));
  if (restantes.length === pedidos.length) return false;
  guardarPedidos(restantes);
  return true;
}
