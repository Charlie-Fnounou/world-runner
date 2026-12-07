// ⚠️ BORRADOR GENERADO POR EL AGENTE AUTOMÁTICO — NO PROBADO TODAVÍA.
// Nadie lo revisó ni lo corrió todavía. No está conectado a route.ts ni a
// robots.ts, así que no hace nada hasta que alguien lo revise a mano, lo
// pruebe (npx tsx) y recién después lo active. Ver scripts/agente-recolectores/README.md.

import { TipoDistancia } from "@prisma/client";
import { upsertCarreraExterna, registrarEjecucion } from "./upsert";
import { paisDesdeCodigoIso } from "@/lib/paises";
import type { CarreraExterna } from "./types";

// Recolector de RetosVenezuela (retosvenezuela.com), organizador y
// plataforma de inscripciones de carreras de calle y trail en Venezuela.
//
// El listado de carreras se presenta en su sección "/eventos/" organizado
// por pestañas mensuales dentro de un bloque Elementor de WordPress.
// El HTML viene prerenderizado del lado del servidor e incluye los nombres
// y días de las carreras de la temporada.

const URL_EVENTOS = "https://www.retosvenezuela.com/eventos/";

const MESES_ES: Record<string, number> = {
  enero: 1,
  febrero: 2,
  marzo: 3,
  abril: 4,
  mayo: 5,
  junio: 6,
  julio: 7,
  agosto: 8,
  septiembre: 9,
  octubre: 10,
  noviembre: 11,
  diciembre: 12,
};

interface EventoRetosVenezuela {
  nombre: string;
  anio: number;
  mes: number;
  dia: number;
}

function decodificarHtml(texto: string): string {
  return texto
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, cod) => String.fromCodePoint(Number(cod)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, cod) => String.fromCodePoint(parseInt(cod, 16)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#8211;/g, "-")
    .replace(/&#8212;/g, "-")
    .replace(/<[^>]+>/g, "")
    .trim();
}

function normalizarSlug(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function anioDesdeHtml(html: string): number {
  const m = html.match(/CALENDARIO\s+(\d{4})/i);
  return m ? parseInt(m[1], 10) : new Date().getFullYear();
}

function parsearEventos(html: string): EventoRetosVenezuela[] {
  const anio = anioDesdeHtml(html);
  const eventos: EventoRetosVenezuela[] = [];

  // Extrae los nombres de los meses en las pestañas en orden de aparición
  const mesesNombres: string[] = [];
  const mesRe = /<span class="nav-link-text wd-tabs-title">([\s\S]*?)<\/span>/g;
  let mesMatch: RegExpExecArray | null;
  while ((mesMatch = mesRe.exec(html))) {
    const mesLimpio = decodificarHtml(mesMatch[1]).toLowerCase();
    mesesNombres.push(mesLimpio);
  }

  // Divide el HTML según cada contenedor de contenido de pestaña
  const bloquesContenido = html.split(/<div class="wd-tab-content[^>]*>/).slice(1);
  const total = Math.min(mesesNombres.length, bloquesContenido.length);

  for (let i = 0; i < total; i++) {
    const mesTexto = mesesNombres[i];
    const mesNumero = MESES_ES[mesTexto];
    if (!mesNumero) continue;

    const bloque = bloquesContenido[i];
    const h4Re = /<h4>([\s\S]*?)<\/h4>/g;
    let h4Match: RegExpExecArray | null;

    while ((h4Match = h4Re.exec(bloque))) {
      const linea = decodificarHtml(h4Match[1]);
      // Formato típico: "DOM 30 - Catania Automercados", "SÁB 07 - Ultra Race"
      const itemMatch = linea.match(/(?:DOM|LUN|MAR|MI[ÉE]|JUE|VIE|S[ÁA]B)?\s*(\d{1,2})\s*[-–—]\s*(.+)/i);
      if (!itemMatch) continue;

      const dia = parseInt(itemMatch[1], 10);
      const nombre = itemMatch[2].replace(/\s+/g, " ").trim();

      if (dia >= 1 && dia <= 31 && nombre) {
        eventos.push({
          nombre,
          anio,
          mes: mesNumero,
          dia,
        });
      }
    }
  }

  return eventos;
}

function kmDesdeNombre(nombre: string): number {
  const n = nombre.toLowerCase();
  if (/half[\s-]?marathon|media[\s-]?marat[oó]n/.test(n)) return 21.0975;
  if (/marathon|marat[oó]n/.test(n)) return 42.195;
  const m = n.match(/(\d+(?:\.\d+)?)\s*k(?:m)?\b/);
  return m ? parseFloat(m[1]) : 0;
}

function tipoDistanciaDesdeKm(km: number, nombre: string): TipoDistancia {
  const n = nombre.toLowerCase();
  if (n.includes("ultra")) return TipoDistancia.ULTRA;
  if (km <= 0) return TipoDistancia.OTRA;
  if (km <= 6) return TipoDistancia.KM_5;
  if (km <= 12) return TipoDistancia.KM_10;
  if (km <= 17) return TipoDistancia.KM_15;
  if (km <= 20.5) return TipoDistancia.KM_20;
  if (km <= 22) return TipoDistancia.MEDIA_MARATON;
  if (km <= 27) return TipoDistancia.KM_25;
  if (km <= 35) return TipoDistancia.KM_30;
  if (km <= 43) return TipoDistancia.MARATON;
  return TipoDistancia.ULTRA;
}

function ciudadDesdeNombre(nombre: string): string {
  const n = nombre.toLowerCase();
  if (n.includes("caracas") || n.includes("warairarepano") || n.includes("ávila") || n.includes("avila")) {
    return "Caracas";
  }
  if (n.includes("carrizal")) {
    return "Carrizal";
  }
  // La gran mayoría de eventos de RetosVenezuela se celebran en Caracas
  return "Caracas";
}

function aCarreraExterna(evento: EventoRetosVenezuela): CarreraExterna | null {
  const mesPad = String(evento.mes).padStart(2, "0");
  const diaPad = String(evento.dia).padStart(2, "0");
  const fecha = new Date(Date.UTC(evento.anio, evento.mes - 1, evento.dia, 12, 0, 0));

  if (isNaN(fecha.getTime())) return null;

  const slug = normalizarSlug(evento.nombre);
  const externalId = `retos-${evento.anio}-${mesPad}-${diaPad}-${slug}`;
  const km = kmDesdeNombre(evento.nombre);
  const esTrail = /trail|cross|monta[ñn]a|ultra/i.test(evento.nombre);
  const { pais, continente } = paisDesdeCodigoIso("VE");

  return {
    fuenteTipo: "sitio_oficial",
    fuenteNombre: "RetosVenezuela",
    fuenteUrl: URL_EVENTOS,
    externalId,
    nombre: evento.nombre,
    ciudad: ciudadDesdeNombre(evento.nombre),
    pais,
    codigoPais: "VE",
    continente,
    lat: 0,
    lng: 0,
    sitioWeb: URL_EVENTOS,
    anio: evento.anio,
    fecha,
    urlInscripcionOficial: URL_EVENTOS,
    distancias: [
      {
        tipo: tipoDistanciaDesdeKm(km, evento.nombre),
        km,
        terreno: esTrail ? "TRAIL" : "ASFALTO",
      },
    ],
  };
}

export async function correrCollectorRetosVenezuela() {
  return registrarEjecucion("retosvenezuela", async () => {
    let nuevas = 0;
    let actualizadas = 0;
    let errores = 0;

    const res = await fetch(URL_EVENTOS, {
      headers: { "User-Agent": "WorldRunnerBot/1.0 (+https://theworldrunner.com)" },
    });
    if (!res.ok) throw new Error(`RetosVenezuela respondió ${res.status}`);
    const html = await res.text();
    const eventos = parsearEventos(html);

    for (const evento of eventos) {
      try {
        const externa = aCarreraExterna(evento);
        if (!externa) continue;
        const { creada } = await upsertCarreraExterna(externa);
        if (creada) nuevas++;
        else actualizadas++;
      } catch {
        errores++;
      }
    }

    return { nuevas, actualizadas, errores };
  });
}
