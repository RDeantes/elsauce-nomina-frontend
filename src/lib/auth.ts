// Sesión y permisos del frontend.
// Archivo: src/lib/auth.ts

export type Rol = "ADMIN" | "GERENTE" | "CAJERA" | "MESERAS";

export type Usuario = { id: number; username: string; rol: Rol };

const KEY_TOKEN = "sauce_token";
const KEY_USUARIO = "sauce_usuario";

export const TODAS_LAS_PESTANAS = [
  { href: "/empleados", nombre: "Empleados" },
  { href: "/asistencias", nombre: "Asistencias" },
  { href: "/descansos", nombre: "Descansos" },
  { href: "/nominas", nombre: "Nómina" },
  { href: "/historial", nombre: "Historial" },
  { href: "/reportes", nombre: "Reportes" },
  { href: "/usuarios", nombre: "Usuarios" },
];

// Qué pestañas ve cada rol (el backend aplica las mismas reglas por su cuenta).
const PESTANAS_POR_ROL: Record<Rol, string[]> = {
  ADMIN: ["/empleados", "/asistencias", "/descansos", "/nominas", "/historial", "/reportes", "/usuarios"],
  GERENTE: ["/empleados", "/asistencias", "/descansos", "/nominas", "/historial", "/reportes"],
  CAJERA: ["/asistencias", "/nominas", "/historial"],
  MESERAS: ["/descansos"],
};

export const NOMBRE_ROL: Record<string, string> = {
  ADMIN: "Admin",
  GERENTE: "Gerente (encargada / dueña)",
  CAJERA: "Cajera",
  MESERAS: "Meseras (solo descansos)",
};

export function pestanasDelRol(rol: string) {
  const permitidas = PESTANAS_POR_ROL[rol as Rol] || [];
  return TODAS_LAS_PESTANAS.filter((p) => permitidas.includes(p.href));
}

export function puedeEntrar(rol: string, ruta: string) {
  const permitidas = PESTANAS_POR_ROL[rol as Rol] || [];
  return permitidas.some((p) => ruta === p || ruta.startsWith(p + "/"));
}

export function rutaInicial(rol: string) {
  return (PESTANAS_POR_ROL[rol as Rol] || [])[0] || "/login";
}

export function guardarSesion(token: string, usuario: Usuario) {
  try {
    localStorage.setItem(KEY_TOKEN, token);
    localStorage.setItem(KEY_USUARIO, JSON.stringify(usuario));
  } catch {}
}

export function actualizarToken(token: string) {
  try {
    localStorage.setItem(KEY_TOKEN, token);
  } catch {}
}

export function obtenerToken(): string | null {
  try {
    return localStorage.getItem(KEY_TOKEN);
  } catch {
    return null;
  }
}

export function obtenerSesion(): { token: string; usuario: Usuario } | null {
  try {
    const token = localStorage.getItem(KEY_TOKEN);
    const u = localStorage.getItem(KEY_USUARIO);
    if (!token || !u) return null;
    return { token, usuario: JSON.parse(u) };
  } catch {
    return null;
  }
}

export function cerrarSesion() {
  try {
    localStorage.removeItem(KEY_TOKEN);
    localStorage.removeItem(KEY_USUARIO);
  } catch {}
}
