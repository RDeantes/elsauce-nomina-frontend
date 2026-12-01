"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/services/api";
import {
  generarPdfAsistencia, generarPdfPagos, agruparPagos,
  calcularNominaPersona, generarPdfNominaPersona, fechaCorta, diaSemana,
} from "@/lib/reportes";

function hoyISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function TarjetaReporte({
  titulo,
  descripcion,
  boton,
  onGenerar,
}: {
  titulo: string;
  descripcion: string;
  boton: string;
  onGenerar: (desde: string, hasta: string) => Promise<string | void>;
}) {
  const [desde, setDesde] = useState(hoyISO());
  const [hasta, setHasta] = useState(hoyISO());
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState("");

  async function generar() {
    if (!desde || !hasta) {
      setMensaje("Elige las dos fechas");
      return;
    }
    if (desde > hasta) {
      setMensaje("La fecha 'Desde' no puede ser mayor que 'Hasta'");
      return;
    }
    setCargando(true);
    setMensaje("");
    try {
      const aviso = await onGenerar(desde, hasta);
      if (aviso) setMensaje(aviso);
    } catch (e) {
      console.error(e);
      setMensaje("No se pudo generar el reporte");
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
      <div>
        <h2 className="text-lg sm:text-xl font-semibold text-[#111827]">{titulo}</h2>
        <p className="text-sm text-[#6B7280] mt-1">{descripcion}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-xs text-[#6B7280]">
          Desde
          <input
            type="date"
            value={desde}
            onChange={(e) => setDesde(e.target.value)}
            className="w-full h-11 rounded-xl border border-[#D1D5DB] px-3 text-sm text-[#111827]"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-[#6B7280]">
          Hasta
          <input
            type="date"
            value={hasta}
            onChange={(e) => setHasta(e.target.value)}
            className="w-full h-11 rounded-xl border border-[#D1D5DB] px-3 text-sm text-[#111827]"
          />
        </label>
      </div>

      <button
        onClick={generar}
        disabled={cargando}
        className="h-12 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold disabled:opacity-50 transition-colors"
      >
        {cargando ? "Generando..." : boton}
      </button>

      {mensaje && <p className="text-sm text-[#DC2626]">{mensaje}</p>}
    </div>
  );
}


const money = (n: number) =>
  `$${Number(n || 0).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const hhmm = (h?: string | null) => (h ? String(h).slice(0, 5) : "--");

function NominaPersona() {
  const [empleados, setEmpleados] = useState<any[]>([]);
  const [idEmp, setIdEmp] = useState("");
  const [desde, setDesde] = useState(hoyISO());
  const [hasta, setHasta] = useState(hoyISO());
  const [filas, setFilas] = useState<any[]>([]);
  const [excluidos, setExcluidos] = useState<Set<string>>(new Set());
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    api.get("/empleados").then((r) => setEmpleados(r.data || [])).catch(() => setMensaje("No se pudo cargar la lista de empleados"));
  }, []);

  const lista = useMemo(
    () =>
      empleados
        .filter((e) => e.activo !== false)
        .map((e) => ({ ...e, _n: `${e.nombre || ""} ${e.apellido_paterno || ""} ${e.apellido_materno || ""}`.trim() }))
        .sort((a, b) => a._n.localeCompare(b._n, "es")),
    [empleados]
  );
  const emp = lista.find((e) => String(e.id_empleado) === idEmp);
  const pagoHora = Number(emp?.Pago_hora || 0);

  async function buscar() {
    setMensaje("");
    setFilas([]);
    if (!idEmp) return setMensaje("Elige a la persona");
    if (!desde || !hasta || desde > hasta) return setMensaje("Revisa las fechas");
    setCargando(true);
    try {
      const res = await api.get("/asistencias", { params: { desde, hasta } });
      const suyas = (res.data || []).filter(
        (f: any) => String(f.id_empleado) === idEmp && f.hora_entrada && f.hora_salida
      );
      setExcluidos(new Set());
      setFilas(suyas);
      if (suyas.length === 0) setMensaje("No hay asistencias con entrada y salida en ese rango");
    } catch (e) {
      console.error(e);
      setMensaje("No se pudieron cargar las asistencias");
    } finally {
      setCargando(false);
    }
  }

  const dias = useMemo(() => Array.from(new Set(filas.map((f) => String(f.fecha).split("T")[0]))).sort(), [filas]);
  const elegidas = filas.filter((f) => !excluidos.has(String(f.fecha).split("T")[0]));
  const { lineas, tot } = useMemo(() => calcularNominaPersona(elegidas, pagoHora), [elegidas, pagoHora]);

  function alternar(d: string) {
    const n = new Set(excluidos);
    n.has(d) ? n.delete(d) : n.add(d);
    setExcluidos(n);
  }

  async function descargar() {
    const doc = await generarPdfNominaPersona(emp._n, pagoHora, lineas, tot);
    doc.save(`nomina_${emp._n.replace(/\s+/g, "_")}_${lineas[0].fecha}_a_${lineas[lineas.length - 1].fecha}.pdf`);
  }

  return (
    <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 flex flex-col gap-4 lg:col-span-2">
      <div>
        <h2 className="text-lg sm:text-xl font-semibold text-[#111827]">Nómina por persona</h2>
        <p className="text-sm text-[#6B7280] mt-1">
          Elige a la persona y el rango, marca los días que quieres incluir y descarga el desglose en PDF.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <label className="flex flex-col gap-1 text-xs text-[#6B7280]">
          Persona
          <select value={idEmp} onChange={(e) => { setIdEmp(e.target.value); setFilas([]); }}
            className="w-full h-11 rounded-xl border border-[#D1D5DB] px-3 text-sm text-[#111827] bg-white">
            <option value="">Selecciona...</option>
            {lista.map((e) => (<option key={e.id_empleado} value={e.id_empleado}>{e._n}</option>))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-[#6B7280]">
          Desde
          <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)}
            className="w-full h-11 rounded-xl border border-[#D1D5DB] px-3 text-sm text-[#111827]" />
        </label>
        <label className="flex flex-col gap-1 text-xs text-[#6B7280]">
          Hasta
          <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)}
            className="w-full h-11 rounded-xl border border-[#D1D5DB] px-3 text-sm text-[#111827]" />
        </label>
      </div>

      <button onClick={buscar} disabled={cargando}
        className="h-12 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold disabled:opacity-50 transition-colors">
        {cargando ? "Buscando..." : "Ver días trabajados"}
      </button>

      {mensaje && <p className="text-sm text-[#DC2626]">{mensaje}</p>}
      {emp && !pagoHora && filas.length > 0 && (
        <p className="text-sm text-[#DC2626]">Esta persona no tiene pago por hora registrado; el sueldo saldrá en $0.</p>
      )}

      {dias.length > 0 && (
        <>
          <div className="flex flex-wrap gap-2">
            {dias.map((d) => {
              const on = !excluidos.has(d);
              return (
                <button key={d} onClick={() => alternar(d)}
                  className={`px-3 h-9 rounded-full text-sm border ${on ? "bg-[#2563EB] border-[#2563EB] text-white" : "bg-white border-[#D1D5DB] text-[#6B7280]"}`}>
                  {diaSemana(d).slice(0, 3)} {fechaCorta(d).slice(0, 5)}
                </button>
              );
            })}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[#6B7280] border-b border-[#E5E7EB]">
                  <th className="py-2 pr-3">Día</th><th className="pr-3">Entrada</th><th className="pr-3">Salida</th>
                  <th className="pr-3 text-right">Horas</th><th className="pr-3 text-right">Sueldo</th>
                  <th className="pr-3 text-right">Retardo</th><th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {lineas.map((l, i) => (
                  <tr key={i} className="border-b border-[#F3F4F6]">
                    <td className="py-2 pr-3">{diaSemana(l.fecha)} {fechaCorta(l.fecha).slice(0, 5)}</td>
                    <td className="pr-3">{hhmm(l.entrada)}</td><td className="pr-3">{hhmm(l.salida)}</td>
                    <td className="pr-3 text-right">{l.horas.toFixed(2)}</td>
                    <td className="pr-3 text-right">{money(l.bruto)}</td>
                    <td className="pr-3 text-right text-[#DC2626]">{l.desc > 0 ? `-${money(l.desc)}` : "-"}</td>
                    <td className="text-right font-medium">{money(l.neto)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-semibold">
                  <td className="py-3" colSpan={3}>Total ({lineas.length} turnos)</td>
                  <td className="pr-3 text-right">{tot.horas.toFixed(2)}</td>
                  <td className="pr-3 text-right">{money(tot.bruto)}</td>
                  <td className="pr-3 text-right text-[#DC2626]">{tot.desc > 0 ? `-${money(tot.desc)}` : "-"}</td>
                  <td className="text-right">{money(tot.neto)}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <button onClick={descargar} disabled={lineas.length === 0}
            className="h-12 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold disabled:opacity-50 transition-colors">
            Descargar PDF de {emp?._n} — {money(tot.neto)}
          </button>
        </>
      )}
    </div>
  );
}

export default function ReportesPage() {
  async function reporteAsistencia(desde: string, hasta: string) {
    const res = await api.get("/asistencias", { params: { desde, hasta } });
    if (!res.data || res.data.length === 0) return "No hay asistencias en ese rango de fechas";
    const doc = await generarPdfAsistencia(res.data, desde, hasta);
    doc.save(`asistencia_${desde}_a_${hasta}.pdf`);
  }

  async function reportePagos(desde: string, hasta: string) {
    const res = await api.get("/nominas/historial");
    const hay = agruparPagos(res.data).some((p: any) => p.dia >= desde && p.dia <= hasta);
    if (!hay) return "No hay pagos en ese rango de fechas";
    const doc = await generarPdfPagos(res.data, desde, hasta);
    doc.save(`pagos_${desde}_a_${hasta}.pdf`);
  }

  return (
    <main className="min-h-screen bg-[#F5F6F8] p-4 sm:p-6">
      <div className="max-w-[1100px] mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-4xl font-bold text-[#111827]">Reportes</h1>
          <p className="text-[#6B7280] mt-2 text-sm sm:text-base">Elige el rango de fechas y descarga el PDF</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <TarjetaReporte
            titulo="Reporte de asistencia"
            descripcion="Entradas, salidas, retardos, faltas y descansos de todo el personal."
            boton="Descargar PDF de asistencia"
            onGenerar={reporteAsistencia}
          />
          <TarjetaReporte
            titulo="Reporte de pagos realizados"
            descripcion="Pagos ya liquidados en el rango, con bruto, descuentos, neto y total."
            boton="Descargar PDF de pagos"
            onGenerar={reportePagos}
          />
          <NominaPersona />
        </div>
      </div>
    </main>
  );
}
