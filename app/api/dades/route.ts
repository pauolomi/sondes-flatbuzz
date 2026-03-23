import { NextResponse } from "next/server";

const TABLE_URL = "https://iot.solidustech.cz/NBIoT/22120029/table.php";

export interface Record {
  dt: string;
  batt: number | null;
  signal: number | null;
  t1: number | null;
  sm1: number | null;
  perm1: number | null;
  t2: number | null;
  sm2: number | null;
  perm2: number | null;
}

function cleanVal(s: string): number | null {
  const cleaned = s.replace(/°C|%|dBm|dB|V/g, "").trim();
  if (!cleaned || cleaned === "-" || cleaned === "N/A") return null;
  const n = parseFloat(cleaned);
  return isNaN(n) ? null : n;
}

function parseTable(html: string): Record[] {
  const records: Record[] = [];

  // Extreu files de la taula HTML
  const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  const cellRe = /<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi;
  const stripTags = (s: string) => s.replace(/<[^>]+>/g, "").trim();

  let headers: string[] = [];

  for (const rowMatch of html.matchAll(rowRe)) {
    const cells: string[] = [];
    for (const cellMatch of rowMatch[1].matchAll(cellRe)) {
      cells.push(stripTags(cellMatch[1]));
    }
    if (cells.length < 3) continue;

    const lower = cells.map((c) => c.toLowerCase());
    if (lower.includes("date") || lower.includes("data") || lower.includes("time")) {
      headers = cells;
      continue;
    }
    if (headers.length === 0) continue;

    // Detecta índexs de columnes
    let iDate = 0, iTime = 1, iBatt = 2, iSig = 3;
    let iT1 = 4, iSM1 = 5, iPerm1 = 6, iT2 = 7, iSM2 = 8, iPerm2 = 9;
    headers.forEach((h, i) => {
      const hl = h.toLowerCase();
      if (/date|data/.test(hl)) iDate = i;
      if (/time|hora/.test(hl)) iTime = i;
      if (/batt/.test(hl)) iBatt = i;
      if (/signal|rssi/.test(hl)) iSig = i;
      if (hl === "t1") iT1 = i;
      if (hl === "sm1") iSM1 = i;
      if (/perm1/.test(hl)) iPerm1 = i;
      if (hl === "t2") iT2 = i;
      if (hl === "sm2") iSM2 = i;
      if (/perm2/.test(hl)) iPerm2 = i;
    });

    const get = (i: number) => (i < cells.length ? cells[i] : "");
    const dtStr = `${get(iDate)} ${get(iTime)}`.trim();

    // Parseja data
    let dt: Date | null = null;
    for (const fmt of ["Y-m-d H:i:s", "d/m/Y H:i:s", "Y-m-d H:i"]) {
      // Prova format ISO directament
      const d = new Date(dtStr);
      if (!isNaN(d.getTime())) { dt = d; break; }
      // Prova dd/MM/yyyy
      const m = dtStr.match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}:\d{2}:\d{2})$/);
      if (m) { dt = new Date(`${m[3]}-${m[2]}-${m[1]}T${m[4]}`); break; }
      break;
    }
    if (!dt || isNaN(dt.getTime())) continue;

    records.push({
      dt: dt.toISOString().slice(0, 19),
      batt: cleanVal(get(iBatt)),
      signal: cleanVal(get(iSig)),
      t1: cleanVal(get(iT1)),
      sm1: cleanVal(get(iSM1)),
      perm1: cleanVal(get(iPerm1)),
      t2: cleanVal(get(iT2)),
      sm2: cleanVal(get(iSM2)),
      perm2: cleanVal(get(iPerm2)),
    });
  }

  // Si no hi ha taula HTML, prova format CSV/text
  if (records.length === 0) {
    const lines = html.split("\n").filter((l) => l.trim());
    for (const line of lines) {
      let parts: string[] | null = null;
      for (const sep of [",", "\t", ";", "|"]) {
        const p = line.split(sep);
        if (p.length >= 8) { parts = p.map((s) => s.trim()); break; }
      }
      if (!parts) continue;
      const dtStr = `${parts[0]} ${parts[1]}`.trim();
      const d = new Date(dtStr);
      if (isNaN(d.getTime())) continue;
      records.push({
        dt: d.toISOString().slice(0, 19),
        batt: cleanVal(parts[2] ?? ""),
        signal: cleanVal(parts[3] ?? ""),
        t1: cleanVal(parts[4] ?? ""),
        sm1: cleanVal(parts[5] ?? ""),
        perm1: cleanVal(parts[6] ?? ""),
        t2: cleanVal(parts[7] ?? ""),
        sm2: cleanVal(parts[8] ?? ""),
        perm2: cleanVal(parts[9] ?? ""),
      });
    }
  }

  return records.sort((a, b) => a.dt.localeCompare(b.dt));
}

export async function GET() {
  try {
    const res = await fetch(TABLE_URL, {
      headers: { "User-Agent": "Mozilla/5.0" },
      next: { revalidate: 3600 }, // cache 1 hora a Vercel
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `HTTP ${res.status}` },
        { status: 502 }
      );
    }

    const html = await res.text();
    const records = parseTable(html);

    return NextResponse.json(
      { records, updated: new Date().toISOString(), count: records.length },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=300",
        },
      }
    );
  } catch (err) {
    return NextResponse.json(
      { error: String(err) },
      { status: 500 }
    );
  }
}
