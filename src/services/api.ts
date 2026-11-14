import axios from "axios";
import { obtenerToken, cerrarSesion } from "@/lib/auth";

export const api = axios.create({
  baseURL: "https://elsauce-nomina-backend-production.up.railway.app", // <-- Tu backend real de Railway
});

// Cada petición lleva la sesión (token) si existe
api.interceptors.request.use((config) => {
  const token = obtenerToken();
  if (token) {
    config.headers = config.headers || {};
    (config.headers as any).Authorization = `Bearer ${token}`;
  }
  return config;
});

// Si el servidor dice que la sesión ya no es válida, se regresa al login
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error?.response?.status;
    const url = String(error?.config?.url || "");
    if (status === 401 && !url.includes("/auth/login") && typeof window !== "undefined") {
      cerrarSesion();
      if (window.location.pathname !== "/login") window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);
