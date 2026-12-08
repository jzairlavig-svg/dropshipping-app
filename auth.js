// auth.js
// Inicio de sesión de AlToque.
// Las cuentas se guardan en este navegador (localStorage). La contraseña nunca
// se guarda tal cual: se guarda su "huella" SHA-256.

const CLAVE_USUARIOS = "altoque_usuarios";
const CLAVE_SESION = "altoque_sesion";
const CUENTA_DEMO = { nombre: "Usuario Demo", empresa: "Importaciones Demo", correo: "demo@altoque.pe" };

function obtenerUsuarios() {
  return JSON.parse(localStorage.getItem(CLAVE_USUARIOS) || "[]");
}

function guardarUsuarios(usuarios) {
  localStorage.setItem(CLAVE_USUARIOS, JSON.stringify(usuarios));
}

/** Convierte la contraseña en una huella SHA-256 (no se puede volver atrás). */
async function huellaClave(clave) {
  const datos = new TextEncoder().encode("altoque:" + clave);
  if (window.crypto && crypto.subtle) {
    const hash = await crypto.subtle.digest("SHA-256", datos);
    return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  // Respaldo para navegadores sin crypto.subtle (por ejemplo, al abrir el archivo directo)
  let h = 0;
  for (const b of datos) h = (h * 31 + b) | 0;
  return "s" + h;
}

function correoValido(correo) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
}

/** Crea una cuenta nueva y deja la sesión iniciada. */
async function registrarUsuario({ nombre, empresa, correo, clave }) {
  nombre = (nombre || "").trim();
  empresa = (empresa || "").trim();
  correo = (correo || "").trim().toLowerCase();

  if (!nombre) throw new Error("Escribe tu nombre.");
  if (!correoValido(correo)) throw new Error("Escribe un correo válido.");
  if (!clave || clave.length < 6) throw new Error("La contraseña debe tener al menos 6 caracteres.");

  const usuarios = obtenerUsuarios();
  if (usuarios.some((u) => u.correo === correo)) {
    throw new Error("Ya existe una cuenta con ese correo. Inicia sesión.");
  }
  usuarios.push({ nombre, empresa, correo, clave: await huellaClave(clave), creado: new Date().toISOString() });
  guardarUsuarios(usuarios);
  localStorage.setItem(CLAVE_SESION, correo);
}

/** Revisa correo y contraseña; si son correctos, inicia la sesión. */
async function iniciarSesion(correo, clave) {
  correo = (correo || "").trim().toLowerCase();
  const usuario = obtenerUsuarios().find((u) => u.correo === correo);
  if (!usuario || usuario.clave !== (await huellaClave(clave || ""))) {
    throw new Error("Correo o contraseña incorrectos.");
  }
  localStorage.setItem(CLAVE_SESION, correo);
}

/** Entra con una cuenta de prueba (útil para la exposición). */
function entrarDemo() {
  const usuarios = obtenerUsuarios();
  if (!usuarios.some((u) => u.correo === CUENTA_DEMO.correo)) {
    usuarios.push({ ...CUENTA_DEMO, clave: null, creado: new Date().toISOString() });
    guardarUsuarios(usuarios);
  }
  localStorage.setItem(CLAVE_SESION, CUENTA_DEMO.correo);
}

function usuarioActual() {
  const correo = localStorage.getItem(CLAVE_SESION);
  if (!correo) return null;
  return obtenerUsuarios().find((u) => u.correo === correo) || null;
}

function cerrarSesion() {
  localStorage.removeItem(CLAVE_SESION);
  window.location.href = "login.html";
}

/** Si no hay sesión, manda al inicio de sesión y luego regresa a esta página. */
function exigirSesion() {
  const usuario = usuarioActual();
  if (!usuario) {
    const aqui = window.location.pathname.split("/").pop() + window.location.search;
    window.location.replace("login.html?volver=" + encodeURIComponent(aqui));
  }
  return usuario;
}

/** Página a la que se vuelve después de entrar (solo páginas de este sitio). */
function paginaDeRegreso() {
  const volver = new URLSearchParams(window.location.search).get("volver") || "";
  return /^[a-z-]+\.html(\?[\w=&%-]*)?$/.test(volver) ? volver : "mis-pedidos.html";
}
