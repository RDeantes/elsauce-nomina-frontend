"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/services/api";
import { guardarSesion, rutaInicial } from "@/lib/auth";

// Archivo: src/app/login/page.tsx
export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [verPassword, setVerPassword] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError("Escribe tu usuario y contraseña");
      return;
    }
    setCargando(true);
    setError("");
    try {
      const res = await api.post("/auth/login", { username: username.trim(), password });
      guardarSesion(res.data.token, res.data.usuario);
      router.replace(rutaInicial(res.data.usuario.rol));
    } catch (err: any) {
      setError(err?.response?.data?.error || "No se pudo iniciar sesión. Revisa tu conexión.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F5F6F8] flex items-center justify-center p-4">
      <form
        onSubmit={entrar}
        className="w-full max-w-sm bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 shadow-sm"
      >
        <h1 className="text-2xl font-bold text-[#111827]">El Sauce</h1>
        <p className="text-sm text-[#6B7280] mt-1 mb-6">Sistema de nómina y asistencia</p>

        <label className="block text-sm font-medium text-[#374151] mb-2">Usuario</label>
        <input
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full h-12 rounded-xl border border-[#D1D5DB] px-3 mb-4 outline-none focus:border-[#2563EB]"
        />

        <label className="block text-sm font-medium text-[#374151] mb-2">Contraseña</label>
        <div className="relative mb-2">
          <input
            type={verPassword ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full h-12 rounded-xl border border-[#D1D5DB] pl-3 pr-16 outline-none focus:border-[#2563EB]"
          />
          <button
            type="button"
            onClick={() => setVerPassword((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-[#2563EB]"
          >
            {verPassword ? "Ocultar" : "Ver"}
          </button>
        </div>

        {error && <p className="text-sm text-[#DC2626] mt-2">{error}</p>}

        <button
          type="submit"
          disabled={cargando}
          className="w-full h-12 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold mt-6 disabled:opacity-50 transition-colors"
        >
          {cargando ? "Entrando..." : "Entrar"}
        </button>

        <p className="text-xs text-[#9CA3AF] text-center mt-4">
          La sesión se queda abierta en este dispositivo.
        </p>
      </form>
    </main>
  );
}
