"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/services/api";
import { obtenerSesion, actualizarToken, puedeEntrar, rutaInicial } from "@/lib/auth";

// Protege las páginas: sin sesión -> /login; sin permiso -> su pestaña inicial.
// Archivo: src/components/AuthGuard.tsx
export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [listo, setListo] = useState(false);

  // Revisa sesión y permisos en cada cambio de página
  useEffect(() => {
    const s = obtenerSesion();
    if (!s) {
      if (pathname === "/login") setListo(true);
      else {
        setListo(false);
        router.replace("/login");
      }
      return;
    }
    const rol = s.usuario.rol;
    if (pathname === "/login" || pathname === "/" || !puedeEntrar(rol, pathname)) {
      setListo(false);
      router.replace(rutaInicial(rol));
      return;
    }
    setListo(true);
  }, [pathname, router]);

  // Al abrir el sistema se renueva la sesión (otros 30 días)
  useEffect(() => {
    if (!obtenerSesion()) return;
    api
      .get("/auth/me")
      .then((res) => {
        if (res.data?.token) actualizarToken(res.data.token);
      })
      .catch(() => {});
  }, []);

  if (!listo) return null;
  return <>{children}</>;
}
