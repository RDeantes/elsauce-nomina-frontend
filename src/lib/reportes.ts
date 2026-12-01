// Generadores de PDF para la pestaña Reportes.
// Archivo: src/lib/reportes.ts
// Requiere:  npm install jspdf@2.5.2 jspdf-autotable@3.8.4

const pad = (n: number) => String(n).padStart(2, "0");

const money = (n: number) =>
  `$${Number(n || 0).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// "2026-11-09T00:00:00.000Z" o "2026-11-09" -> "09/11/2026" (sin convertir zona horaria)
export function fechaCorta(iso: string) {
  const [y, m, d] = String(iso).split("T")[0].split("-");
  return `${d}/${m}/${y}`;
}

function hhmm(h?: string | null) {
  return h ? String(h).slice(0, 5) : "--";
}

function nombreCompleto(e: any, id: any) {
  const n = `${e?.nombre || ""} ${e?.apellido_paterno || ""}`.trim();
  return n || `ID ${id}`;
}

async function nuevoDoc(orientacion: "portrait" | "landscape") {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF({ orientation: orientacion, unit: "pt", format: "letter" });
  return { doc, autoTable };
}

function encabezado(doc: any, titulo: string, subtitulo: string) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("El Sauce Restaurante", 40, 40);
  doc.setFontSize(13);
  doc.text(titulo, 40, 60);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text(subtitulo, 40, 76);
  doc.setTextColor(0);
}

function pie(doc: any) {
  const total = doc.getNumberOfPages();
  const ahora = new Date();
  const generado = `Generado el ${pad(ahora.getDate())}/${pad(ahora.getMonth() + 1)}/${ahora.getFullYear()} ${pad(ahora.getHours())}:${pad(ahora.getMinutes())}`;
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120);
    const w = doc.internal.pageSize.getWidth();
    const h = doc.internal.pageSize.getHeight();
    doc.text(generado, 40, h - 20);
    doc.text(`Pagina ${i} de ${total}`, w - 40, h - 20, { align: "right" });
  }
}

// =========================================
// REPORTE DE ASISTENCIA
// =========================================

export async function generarPdfAsistencia(filas: any[], desde: string, hasta: string) {
  const { doc, autoTable } = await nuevoDoc("landscape");

  const ordenadas = [...filas].sort((a, b) => {
    const na = nombreCompleto(a.empleados, a.id_empleado);
    const nb = nombreCompleto(b.empleados, b.id_empleado);
    if (na !== nb) return na.localeCompare(nb, "es");
    return String(a.fecha).localeCompare(String(b.fecha));
  });

  let retardos = 0;
  let descuentos = 0;
  let faltas = 0;
  let descansos = 0;

  const cuerpo = ordenadas.map((f) => {
    const est = String(f.estatus || "").toUpperCase();
    if (est === "FALTA") faltas += 1;
    if (est === "DESCANSO") descansos += 1;
    const min = Number(f.minutos_retardo || 0);
    const desc = Number(f.descuento_retardo || 0);
    if (min > 0) retardos += 1;
    descuentos += desc;
    return [
      nombreCompleto(f.empleados, f.id_empleado),
      fechaCorta(f.fecha),
      hhmm(f.hora_entrada),
      hhmm(f.hora_salida),
      f.horas_trabajadas != null ? Number(f.horas_trabajadas).toFixed(2) : "--",
      min > 0 ? String(min) : "0",
      desc > 0 ? money(desc) : "$0.00",
      est || "--",
    ];
  });

  encabezado(doc, "Reporte de asistencia", `Del ${fechaCorta(desde)} al ${fechaCorta(hasta)}`);

  autoTable(doc, {
    startY: 90,
    head: [["Empleado", "Fecha", "Entrada", "Salida", "Horas", "Min. retardo", "Descuento", "Estatus"]],
    body: cuerpo,
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: [37, 99, 235] },
    columnStyles: {
      4: { halign: "right" },
      5: { halign: "right" },
      6: { halign: "right" },
    },
    margin: { left: 40, right: 40, bottom: 35 },
  });

  const y = (doc as any).lastAutoTable.finalY + 22;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(
    `Registros: ${ordenadas.length}    Retardos: ${retardos}    Faltas: ${faltas}    Descansos: ${descansos}    Total descuentos por retardo: ${money(descuentos)}`,
    40,
    y
  );

  pie(doc);
  return doc;
}

// =========================================
// REPORTE DE PAGOS REALIZADOS
// =========================================

// Agrupa los recibos pagados en una misma operacion (mismo empleado y misma fecha_pago).
export function agruparPagos(filas: any[]) {
  const mapa = new Map<string, any>();
  for (const f of filas) {
    const clave = f.fecha_pago ? `${f.id_empleado}|${f.fecha_pago}` : `${f.id_empleado}|sin|${f.id_nomina}`;
    let g = mapa.get(clave);
    if (!g) {
      let dia: string;
      if (f.fecha_pago) {
        const dt = new Date(f.fecha_pago);
        dia = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
      } else {
        dia = String(f.fecha_fin).split("T")[0];
      }
      g = {
        nombre: nombreCompleto(f.empleados, f.id_empleado),
        id_empleado: f.id_empleado,
        fecha_pago: f.fecha_pago,
        dia,
        inicio: f.fecha_inicio,
        fin: f.fecha_fin,
        recibos: 0,
        bruto: 0,
        descuentos: 0,
        percepciones: 0,
        neto: 0,
      };
      mapa.set(clave, g);
    }
    g.recibos += 1;
    if (f.fecha_inicio < g.inicio) g.inicio = f.fecha_inicio;
    if (f.fecha_fin > g.fin) g.fin = f.fecha_fin;
    g.bruto += Number(f.sueldo_bruto || 0);
    g.descuentos +=
      Number(f.total_descuentos_retardo || 0) + Number(f.comidas || 0) + Number(f.otras_deducciones || 0);
    g.percepciones += Number(f.bonos || 0) + Number(f.otras_percepciones || 0);
    g.neto += Number(f.total_neto || 0);
  }
  return Array.from(mapa.values());
}

export async function generarPdfPagos(filas: any[], desde: string, hasta: string) {
  const { doc, autoTable } = await nuevoDoc("portrait");

  const pagos = agruparPagos(filas)
    .filter((p) => (!desde || p.dia >= desde) && (!hasta || p.dia <= hasta))
    .sort((a, b) => (a.dia !== b.dia ? a.dia.localeCompare(b.dia) : a.nombre.localeCompare(b.nombre, "es")));

  const total = pagos.reduce((a, p) => a + p.neto, 0);
  const sinFecha = pagos.filter((p) => !p.fecha_pago).length;

  const cuerpo = pagos.map((p) => {
    let fecha = "Fecha no registrada";
    if (p.fecha_pago) {
      const dt = new Date(p.fecha_pago);
      fecha = `${pad(dt.getDate())}/${pad(dt.getMonth() + 1)}/${dt.getFullYear()} ${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
    }
    const periodo = p.inicio === p.fin ? fechaCorta(p.inicio) : `${fechaCorta(p.inicio)} al ${fechaCorta(p.fin)}`;
    return [p.nombre, fecha, periodo, money(p.bruto), money(p.descuentos), money(p.neto)];
  });

  encabezado(doc, "Reporte de pagos realizados", `Del ${fechaCorta(desde)} al ${fechaCorta(hasta)}`);

  autoTable(doc, {
    startY: 90,
    head: [["Empleado", "Fecha de pago", "Periodo", "Bruto", "Descuentos", "Neto"]],
    body: cuerpo,
    foot: [["", "", "Total pagado", "", "", money(total)]],
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: [37, 99, 235] },
    footStyles: { fillColor: [243, 244, 246], textColor: 20, fontStyle: "bold" },
    columnStyles: {
      3: { halign: "right" },
      4: { halign: "right" },
      5: { halign: "right" },
    },
    margin: { left: 40, right: 40, bottom: 35 },
  });

  const y = (doc as any).lastAutoTable.finalY + 18;
  doc.setFontSize(9);
  doc.setTextColor(90);
  doc.text(
    `Pagos: ${pagos.length}${sinFecha ? `   (${sinFecha} sin fecha de pago registrada; se ubican por el fin de su periodo)` : ""}`,
    40,
    y
  );
  doc.setTextColor(0);

  pie(doc);
  return doc;
}

// =========================================
// NOMINA DESGLOSADA POR PERSONA (dias elegidos)
// =========================================

const DIAS_SEMANA = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

export function diaSemana(iso: string) {
  const [y, m, d] = String(iso).split("T")[0].split("-").map(Number);
  return DIAS_SEMANA[new Date(y, m - 1, d).getDay()];
}

// Calcula el desglose a partir de las asistencias ya filtradas (de una persona y solo los dias elegidos).
// Pago = horas trabajadas x pago por hora - descuento por retardo (misma regla que el sistema de nomina).
export function calcularNominaPersona(filas: any[], pagoHora: number) {
  const ordenadas = [...filas].sort((a, b) =>
    String(a.fecha).localeCompare(String(b.fecha)) || String(a.hora_entrada || "").localeCompare(String(b.hora_entrada || ""))
  );
  const lineas = ordenadas.map((f) => {
    const horas = Number(f.horas_trabajadas || 0);
    const bruto = Math.round(horas * pagoHora * 100) / 100;
    const desc = Number(f.descuento_retardo || 0);
    return {
      fecha: String(f.fecha).split("T")[0],
      estatus: String(f.estatus || "").toUpperCase(),
      entrada: f.hora_entrada,
      salida: f.hora_salida,
      horas,
      retardo: Number(f.minutos_retardo || 0),
      bruto,
      desc,
      neto: bruto - desc,
    };
  });
  const tot = lineas.reduce(
    (a, l) => ({ horas: a.horas + l.horas, bruto: a.bruto + l.bruto, desc: a.desc + l.desc, neto: a.neto + l.neto }),
    { horas: 0, bruto: 0, desc: 0, neto: 0 }
  );
  return { lineas, tot };
}

export async function generarPdfNominaPersona(nombre: string, pagoHora: number, lineas: any[], tot: any) {
  const { doc, autoTable } = await nuevoDoc("portrait");
  const fechas = lineas.map((l) => l.fecha).sort();
  const periodo = fechas.length
    ? `${fechaCorta(fechas[0])} al ${fechaCorta(fechas[fechas.length - 1])}`
    : "";
  encabezado(doc, "Nómina desglosada", `${nombre}   |   ${periodo}   |   Pago por hora: ${money(pagoHora)}`);

  let prev = "";
  const cuerpo = lineas.map((l) => {
    const primera = l.fecha !== prev;
    prev = l.fecha;
    return [
      primera ? diaSemana(l.fecha) : "",
      primera ? fechaCorta(l.fecha) : "",
      hhmm(l.entrada),
      hhmm(l.salida),
      l.horas.toFixed(2),
      money(l.bruto),
      l.desc > 0 ? `-${money(l.desc)}` : "-",
      money(l.neto),
    ];
  });

  autoTable(doc, {
    startY: 92,
    head: [["Día", "Fecha", "Entrada", "Salida", "Horas", "Sueldo", "Desc. retardo", "Total día"]],
    body: cuerpo,
    foot: [["TOTAL", "", "", "", tot.horas.toFixed(2), money(tot.bruto), tot.desc > 0 ? `-${money(tot.desc)}` : "-", money(tot.neto)]],
    styles: { fontSize: 9, cellPadding: 4 },
    headStyles: { fillColor: [37, 99, 235] },
    footStyles: { fillColor: [243, 244, 246], textColor: 20, fontStyle: "bold" },
    columnStyles: { 4: { halign: "right" }, 5: { halign: "right" }, 6: { halign: "right" }, 7: { halign: "right" } },
    margin: { left: 40, right: 40, bottom: 35 },
  });

  const y = (doc as any).lastAutoTable.finalY + 22;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(`Total a pagar: ${money(tot.neto)}`, 40, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(110);
  doc.text("Sueldo = horas trabajadas x pago por hora. Los días con dos turnos aparecen en filas separadas.", 40, y + 16);
  doc.setTextColor(0);
  pie(doc);
  return doc;
}
