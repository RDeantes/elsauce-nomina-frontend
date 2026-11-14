"use client";

import { useEffect, useState } from "react";
import { api } from "@/services/api";
import { NOMBRE_ROL, obtenerSesion } from "@/lib/auth";

const ROLES = ["ADMIN", "GERENTE", "CAJERA", "MESERAS"];

// Archivo: src/app/usuarios/page.tsx  (solo visible para ADMIN)
export default function UsuariosPage() {
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  // Nuevo usuario
  const [nuevoNombre, setNuevoNombre] = useState("");
  const [nuevoPassword, setNuevoPassword] = useState("");
  const [nuevoRol, setNuevoRol] = useState("MESERAS");
  const [creando, setCreando] = useState(false);

  // Cambio de contraseña
  const [usuarioPwd, setUsuarioPwd] = useState<any>(null);
  const [pwdNueva, setPwdNueva] = useState("");
  const [guardandoPwd, setGuardandoPwd] = useState(false);

  const miId = obtenerSesion()?.usuario.id;

  async function cargar() {
    try {
      const res = await api.get("/usuarios");
      setUsuarios(res.data);
      setError("");
    } catch (e: any) {
      setError(e?.response?.data?.error || "No se pudieron cargar los usuarios");
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
  }, []);

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    if (!nuevoNombre.trim() || nuevoPassword.length < 6) {
      alert("Escribe el nombre y una contraseña de al menos 6 caracteres");
      return;
    }
    setCreando(true);
    try {
      await api.post("/usuarios", { username: nuevoNombre.trim(), password: nuevoPassword, rol: nuevoRol });
      setNuevoNombre("");
      setNuevoPassword("");
      setNuevoRol("MESERAS");
      await cargar();
    } catch (e: any) {
      alert(e?.response?.data?.error || "Error creando el usuario");
    } finally {
      setCreando(false);
    }
  }

  async function actualizar(id: number, cambios: any) {
    try {
      await api.put(`/usuarios/${id}`, cambios);
      await cargar();
    } catch (e: any) {
      alert(e?.response?.data?.error || "Error actualizando el usuario");
    }
  }

  async function cambiarActivo(u: any) {
    const accion = u.activo ? "desactivar" : "activar";
    if (!confirm(`¿Quieres ${accion} a ${u.username}?`)) return;
    await actualizar(Number(u.id_usuario), { activo: !u.activo });
  }

  async function guardarPassword() {
    if (pwdNueva.length < 6) {
      alert("La contraseña debe tener al menos 6 caracteres");
      return;
    }
    setGuardandoPwd(true);
    try {
      await api.put(`/usuarios/${usuarioPwd.id_usuario}`, { password: pwdNueva });
      alert(`Contraseña de ${usuarioPwd.username} actualizada`);
      setUsuarioPwd(null);
      setPwdNueva("");
    } catch (e: any) {
      alert(e?.response?.data?.error || "Error cambiando la contraseña");
    } finally {
      setGuardandoPwd(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F5F6F8] p-4 sm:p-6">
      <div className="max-w-[1000px] mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-4xl font-bold text-[#111827]">Usuarios</h1>
          <p className="text-[#6B7280] mt-2 text-sm sm:text-base">
            Quién puede entrar al sistema y qué pestañas ve
          </p>
        </div>

        {/* NUEVO USUARIO */}
        <form onSubmit={crear} className="bg-white border border-[#E5E7EB] rounded-2xl p-4 sm:p-6 mb-6">
          <h2 className="text-lg font-semibold text-[#111827] mb-4">Nuevo usuario</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              placeholder="Nombre de usuario"
              value={nuevoNombre}
              onChange={(e) => setNuevoNombre(e.target.value)}
              autoCapitalize="none"
              className="h-12 rounded-xl border border-[#D1D5DB] px-3 outline-none focus:border-[#2563EB]"
            />
            <input
              type="text"
              placeholder="Contraseña (mín. 6)"
              value={nuevoPassword}
              onChange={(e) => setNuevoPassword(e.target.value)}
              autoComplete="off"
              className="h-12 rounded-xl border border-[#D1D5DB] px-3 outline-none focus:border-[#2563EB]"
            />
            <select
              value={nuevoRol}
              onChange={(e) => setNuevoRol(e.target.value)}
              className="h-12 rounded-xl border border-[#D1D5DB] px-3"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>{NOMBRE_ROL[r]}</option>
              ))}
            </select>
            <button
              type="submit"
              disabled={creando}
              className="h-12 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold disabled:opacity-50"
            >
              {creando ? "Creando..." : "Crear usuario"}
            </button>
          </div>
        </form>

        {cargando && <div className="text-center text-[#6B7280] py-8">Cargando...</div>}
        {error && <div className="text-center text-[#DC2626] py-8">{error}</div>}

        {/* LISTA */}
        <div className="flex flex-col gap-3">
          {usuarios.map((u) => {
            const esYo = miId === Number(u.id_usuario);
            return (
              <div
                key={u.id_usuario}
                className={`bg-white border border-[#E5E7EB] rounded-2xl p-4 sm:p-5 ${u.activo ? "" : "opacity-60"}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-[#111827]">
                      {u.username} {esYo && <span className="text-xs text-[#6B7280]">(tú)</span>}
                    </p>
                    <p className="text-xs text-[#9CA3AF]">
                      {u.activo ? "Activo" : "Desactivado"}
                    </p>
                  </div>

                  <select
                    value={u.rol}
                    onChange={(e) => actualizar(Number(u.id_usuario), { rol: e.target.value })}
                    className="h-11 rounded-xl border border-[#D1D5DB] px-3 text-sm w-full sm:w-64"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>{NOMBRE_ROL[r]}</option>
                    ))}
                  </select>

                  <div className="flex gap-2">
                    <button
                      onClick={() => { setUsuarioPwd(u); setPwdNueva(""); }}
                      className="flex-1 sm:flex-none h-11 px-4 rounded-xl border border-[#D1D5DB] text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
                    >
                      Cambiar contraseña
                    </button>
                    <button
                      onClick={() => cambiarActivo(u)}
                      disabled={esYo}
                      className={`flex-1 sm:flex-none h-11 px-4 rounded-xl text-sm font-medium disabled:opacity-40 ${
                        u.activo ? "bg-[#FEE2E2] text-[#B91C1C] hover:bg-[#FECACA]" : "bg-[#DCFCE7] text-[#166534] hover:bg-[#BBF7D0]"
                      }`}
                    >
                      {u.activo ? "Desactivar" : "Activar"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* MODAL CONTRASEÑA */}
      {usuarioPwd && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
            <h2 className="text-xl font-bold text-[#111827] mb-1">Cambiar contraseña</h2>
            <p className="text-sm text-[#6B7280] mb-4">{usuarioPwd.username}</p>
            <input
              type="text"
              autoFocus
              autoComplete="off"
              placeholder="Nueva contraseña (mín. 6)"
              value={pwdNueva}
              onChange={(e) => setPwdNueva(e.target.value)}
              className="w-full h-12 rounded-xl border border-[#D1D5DB] px-3 mb-6 outline-none focus:border-[#2563EB]"
            />
            <div className="flex gap-3">
              <button
                onClick={() => setUsuarioPwd(null)}
                className="flex-1 h-12 rounded-xl border border-[#D1D5DB] text-[#374151] font-medium hover:bg-[#F9FAFB]"
              >
                Cancelar
              </button>
              <button
                onClick={guardarPassword}
                disabled={guardandoPwd}
                className="flex-1 h-12 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold disabled:opacity-50"
              >
                {guardandoPwd ? "Guardando..." : "Guardar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
