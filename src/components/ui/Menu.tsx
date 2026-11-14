"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { obtenerSesion, pestanasDelRol, cerrarSesion, Usuario } from "@/lib/auth";

// Archivo: src/components/ui/Menu.tsx
export default function Menu() {
  const pathname = usePathname();
  const router = useRouter();
  const [usuario, setUsuario] = useState<Usuario | null>(null);

  useEffect(() => {
    setUsuario(obtenerSesion()?.usuario || null);
  }, [pathname]);

  if (pathname === "/login" || !usuario) return null;

  function salir() {
    cerrarSesion();
    setUsuario(null);
    router.replace("/login");
  }

  return (
    <div
      style={{
        background: "black",
        color: "white",
        padding: "16px 20px",
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "12px 20px",
      }}
    >
      {pestanasDelRol(usuario.rol).map((p) => (
        <Link
          key={p.href}
          href={p.href}
          style={{
            textDecoration: pathname.startsWith(p.href) ? "underline" : "none",
            fontWeight: pathname.startsWith(p.href) ? 700 : 400,
          }}
        >
          {p.nombre}
        </Link>
      ))}

      <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "12px" }}>
        <span style={{ opacity: 0.75, fontSize: "14px" }}>{usuario.username}</span>
        <button
          onClick={salir}
          style={{
            background: "transparent",
            color: "white",
            border: "1px solid #6B7280",
            borderRadius: "8px",
            padding: "6px 12px",
            cursor: "pointer",
            fontSize: "14px",
          }}
        >
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}
