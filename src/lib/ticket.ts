// Ticket de recibo de pago para impresora térmica (Nextep NE-510, rollo de 58 mm).
// Archivo: src/lib/ticket.ts

const ANCHO_MM = 58; // si algún día usas rollo de 80 mm, cambia a 80

const money = (n: number) =>
  `$${Number(n || 0).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const esc = (t: any) =>
  String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));

function fila(etiqueta: string, valor: string, negrita = false) {
  return `<div class="f${negrita ? " b" : ""}"><span>${esc(etiqueta)}</span><span>${esc(valor)}</span></div>`;
}

function copia(d: any, titulo: string, ultima: boolean) {
  const f = new Date(d.fecha);
  const fecha = `${String(f.getDate()).padStart(2, "0")}/${String(f.getMonth() + 1).padStart(2, "0")}/${f.getFullYear()} ${String(
    f.getHours()
  ).padStart(2, "0")}:${String(f.getMinutes()).padStart(2, "0")}`;

  const perc: string[] = [fila("Sueldo bruto", money(d.bruto))];
  if (d.bonos) perc.push(fila("Bonos", money(d.bonos)));
  if (d.otras_percepciones) perc.push(fila("Otros", money(d.otras_percepciones)));

  const ded: string[] = [];
  if (d.retardos) ded.push(fila("Retardos", "-" + money(d.retardos)));
  if (d.comidas) ded.push(fila("Comidas", "-" + money(d.comidas)));
  if (d.otras_deducciones) ded.push(fila("Otros", "-" + money(d.otras_deducciones)));
  if (ded.length === 0) ded.push(fila("Sin deducciones", money(0)));

  return `
  <section class="t"${ultima ? "" : ' style="page-break-after:always"'}>
    <div class="c b g">El Sauce Restaurante</div>
    <div class="c s">Av. Tamaulipas #702</div>
    <div class="c s">Col. Héroe de Nacozari</div>
    <div class="c s">89520 Cd. Madero, Tamps.</div>
    <div class="sep"></div>
    <div class="c b">RECIBO DE PAGO</div>
    <div class="c s">${esc(titulo)}</div>
    <div class="sep"></div>
    <div class="b">${esc(d.empleado)}</div>
    ${d.curp ? `<div class="s">CURP: ${esc(d.curp)}</div>` : ""}
    <div class="s">Puesto: ${esc(d.puesto)}</div>
    <div class="s">Depto: ${esc(d.departamento)}</div>
    <div class="s">Pago: ${esc(d.tipo_pago || "-")} · Días: ${esc(d.dias_pagados)}</div>
    <div class="s">Fecha: ${fecha}</div>
    <div class="sep"></div>
    <div class="b">PERCEPCIONES</div>
    ${perc.join("")}
    <div class="b" style="margin-top:2mm">DEDUCCIONES</div>
    ${ded.join("")}
    <div class="sep"></div>
    <div class="f b g"><span>NETO</span><span>${money(d.neto)}</span></div>
    <div class="sep"></div>
    <div class="firma"></div>
    <div class="c s">Firma del empleado</div>
    <div class="leg">Recibí a mi entera satisfacción la cantidad neta indicada por salarios y prestaciones del periodo, sin que se me adeude cantidad alguna.</div>
    <div class="pie"></div>
  </section>`;
}

export function imprimirTicket(d: any) {
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Recibo</title>
<style>
  @page { size: ${ANCHO_MM}mm auto; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; }
  body { width: ${ANCHO_MM}mm; font-family: "Courier New", monospace; font-size: 11px; line-height: 1.3; color: #000; }
  .t { width: ${ANCHO_MM}mm; padding: 3mm 5mm 0 5mm; }
  .c { text-align: center; }
  .b { font-weight: 700; }
  .g { font-size: 14px; }
  .s { font-size: 10px; }
  .sep { border-top: 1px dashed #000; margin: 2mm 0; }
  .f { display: flex; justify-content: space-between; gap: 4px; }
  .firma { border-bottom: 1px solid #000; height: 11mm; margin-bottom: 1mm; }
  .leg { font-size: 8px; text-align: justify; margin-top: 2mm; }
  .pie { height: 10mm; }
</style></head><body>
${copia(d, "Copia empleado", false)}
${copia(d, "Copia empresa", true)}
</body></html>`;

  const iframe = document.createElement("iframe");
  iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow!.document;
  doc.open();
  doc.write(html);
  doc.close();
  setTimeout(() => {
    iframe.contentWindow!.focus();
    iframe.contentWindow!.print();
    setTimeout(() => document.body.removeChild(iframe), 60000);
  }, 300);
}