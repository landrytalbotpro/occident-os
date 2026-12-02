/**
 * Ficha de visita: modelo y lógica pura (sin dependencias de React ni de la base).
 *
 * IMPORTANTE (RGPD): la ficha de visita NO se guarda en ningún sitio. Vive solo en la
 * pantalla mientras está abierta; se imprime o se guarda en PDF para subirla a la
 * plataforma de Occident. No añadir aquí lecturas ni escrituras en Supabase.
 */
import { MONTHS } from "../renewals/schema.ts";
import { currentOccurrence, DUE_WINDOW_DAYS, type YMD } from "../renewals/occurrence.ts";

export type Block = "Personal" | "Familia" | "Ahorro" | "Empresa";

export const PRODUCTS = [
  { id: "coche", label: "Coche", block: "Personal" },
  { id: "hogar", label: "Hogar", block: "Personal" },
  { id: "vida", label: "Vida", block: "Familia" },
  { id: "decesos", label: "Decesos", block: "Familia" },
  { id: "salud", label: "Salud", block: "Familia" },
  { id: "ahorro", label: "Ahorro / PP", block: "Ahorro" },
  { id: "depositos", label: "Depósitos", block: "Ahorro" },
  { id: "accidentes", label: "Accidentes / baja", block: "Personal" },
  { id: "local", label: "Local / comercio", block: "Empresa" },
  { id: "rc", label: "Resp. civil", block: "Empresa" },
  { id: "flota", label: "Vehículos empresa", block: "Empresa" },
  { id: "convenio", label: "Convenio trabajadores", block: "Empresa" },
  { id: "otros", label: "Otros", block: "Personal" },
] as const satisfies readonly { id: string; label: string; block: Block }[];

export type ProductId = (typeof PRODUCTS)[number]["id"];
export const BLOCKS: Block[] = ["Personal", "Familia", "Ahorro", "Empresa"];

export const PROFILES = {
  joven: {
    label: "Joven",
    desc: "18 a 30 años",
    keys: ["coche", "salud", "accidentes"],
    reco: "Arrancar bien: coche, salud y un accidentes barato.",
  },
  familia: {
    label: "Familia",
    desc: "Pareja, hijos, hipoteca",
    keys: ["vida", "hogar", "salud", "decesos", "ahorro"],
    reco: "Proteger a los suyos y la casa.",
  },
  senior: {
    label: "Senior",
    desc: "Más de 60 años",
    keys: ["decesos", "salud", "vida"],
    reco: "Tranquilidad: decesos, salud y vida senior.",
  },
  autonomo: {
    label: "Autónomo",
    desc: "Trabaja por su cuenta",
    keys: ["accidentes", "rc", "vida", "salud", "flota"],
    reco: "Si para, no cobra: baja, RC y vida con invalidez.",
  },
  empresa: {
    label: "Empresa",
    desc: "Pyme con local o equipo",
    keys: ["local", "rc", "convenio", "flota", "accidentes"],
    reco: "El negocio, el local y el equipo.",
  },
} as const satisfies Record<
  string,
  { label: string; desc: string; keys: readonly ProductId[]; reco: string }
>;

export type ProfileId = keyof typeof PROFILES;

export const COMPANIES = [
  "Mapfre",
  "Mutua Madrileña",
  "Allianz",
  "AXA",
  "Generali",
  "Zurich",
  "Reale",
  "Liberty",
  "Occident",
  "Pelayo",
  "Helvetia",
  "Caser",
  "Línea Directa",
  "Verti",
  "Sanitas",
  "Adeslas",
  "DKV",
  "Asisa",
  "Banco",
  "Otros",
];

export const CONTACT_PREFS = ["Teléfono", "WhatsApp", "Email", "Presencial"] as const;

/** month: 1-12 o null. price: texto tal cual lo escribe el agente. */
export type Policy = { month: number | null; company: string; price: string };

export type Client = {
  name: string;
  tel: string;
  birth: string;
  job: string;
  dni: string;
  email: string;
  pref: string;
  next: string;
  agent: string;
  date: string;
  goal: string;
};

export type VisitData = {
  profile: ProfileId | "";
  client: Client;
  policies: Record<ProductId, Policy>;
  notes: { need: string; ref: string; next: string };
};

export const emptyPolicy = (): Policy => ({ month: null, company: "", price: "" });

export function emptyVisit(today: string, agent = ""): VisitData {
  return {
    profile: "",
    client: {
      name: "",
      tel: "",
      birth: "",
      job: "",
      dni: "",
      email: "",
      pref: "Teléfono",
      next: "",
      agent,
      date: today,
      goal: "",
    },
    policies: Object.fromEntries(PRODUCTS.map((p) => [p.id, emptyPolicy()])) as Record<ProductId, Policy>,
    notes: { need: "", ref: "", next: "" },
  };
}

/** Una póliza cuenta como detectada en cuanto tiene algún dato. */
export const hasPolicy = (p: Policy) => p.month !== null || p.company !== "" || p.price.trim() !== "";

export const productLabel = (id: ProductId) => PRODUCTS.find((p) => p.id === id)!.label;

export function isKey(profile: VisitData["profile"], id: ProductId) {
  return profile !== "" && (PROFILES[profile].keys as readonly ProductId[]).includes(id);
}

/** Orden de las tarjetas: primero las claves del perfil, la empresa al final si no es negocio. */
export function orderedProducts(profile: VisitData["profile"]) {
  if (!profile) return [...PRODUCTS];
  const keys = PROFILES[profile].keys as readonly ProductId[];
  const business = profile === "autonomo" || profile === "empresa";
  const rank = (p: (typeof PRODUCTS)[number], i: number) =>
    keys.includes(p.id) ? keys.indexOf(p.id) : p.block === "Empresa" && !business ? 200 + i : 100 + i;
  return PRODUCTS.map((p, i) => ({ p, r: rank(p, i) }))
    .sort((a, b) => a.r - b.r)
    .map((x) => x.p);
}

export function ageFrom(birth: string, today: YMD): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birth);
  if (!m) return null;
  const [y, mo, d] = [+m[1], +m[2], +m[3]];
  let age = today.year - y;
  if (today.month < mo || (today.month === mo && today.day < d)) age--;
  return age >= 0 && age < 130 ? age : null;
}

/** Vence en la ventana de 90 días (el mes en curso cuenta). */
export const isSoon = (month: number | null, today: YMD) =>
  month !== null && currentOccurrence(month, today).daysUntil <= DUE_WINDOW_DAYS;

export function parsePrice(price: string): number {
  const n = parseFloat(
    price
      .replace(/\s|€/g, "")
      .replace(/\.(?=\d{3}(\D|$))/g, "")
      .replace(",", "."),
  );
  return Number.isFinite(n) ? n : 0;
}

export function summary(v: VisitData, today: YMD) {
  const detected = PRODUCTS.filter((p) => hasPolicy(v.policies[p.id]));
  const soon = detected.filter((p) => isSoon(v.policies[p.id].month, today));
  const missing = v.profile
    ? (PROFILES[v.profile].keys as readonly ProductId[]).filter((id) => !hasPolicy(v.policies[id]))
    : [];
  const total = detected.reduce((a, p) => a + parsePrice(v.policies[p.id].price), 0);
  const score = soon.length + missing.length;
  const potential = score >= 3 ? "alto" : score >= 1 ? "medio" : "bajo";
  const blocks = BLOCKS.map((b) => {
    const ps = PRODUCTS.filter((p) => p.block === b && p.id !== "otros");
    const n = ps.filter((p) => hasPolicy(v.policies[p.id])).length;
    return { block: b, n, total: ps.length, pct: Math.round((n / ps.length) * 100) };
  });
  return { detected, soon, missing, total, potential, blocks } as const;
}

/* ───────────── Importar el bloque que prepara Claude ───────────── */

const norm = (s: unknown) =>
  String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

const PRODUCT_ALIASES: Record<string, ProductId> = {
  coche: "coche",
  auto: "coche",
  furgoneta: "coche",
  moto: "otros",
  hogar: "hogar",
  casa: "hogar",
  vida: "vida",
  decesos: "decesos",
  salud: "salud",
  ahorro: "ahorro",
  pp: "ahorro",
  "plan de pensiones": "ahorro",
  depositos: "depositos",
  deposito: "depositos",
  depo: "depositos",
  accidentes: "accidentes",
  acc: "accidentes",
  baja: "accidentes",
  it: "accidentes",
  local: "local",
  comercio: "local",
  rc: "rc",
  "responsabilidad civil": "rc",
  flota: "flota",
  furgo: "flota",
  "vehiculos empresa": "flota",
  convenio: "convenio",
  conv: "convenio",
  otros: "otros",
};

const CLIENT_KEYS: Record<string, keyof Client> = {
  nombre: "name",
  tel: "tel",
  telefono: "tel",
  nacimiento: "birth",
  profesion: "job",
  dni: "dni",
  email: "email",
  pref: "pref",
  proxima: "next",
  agente: "agent",
  fecha: "date",
  objetivo: "goal",
};
const NOTE_KEYS: Record<string, keyof VisitData["notes"]> = {
  necesidades: "need",
  referencias: "ref",
  pasos: "next",
};

/** Solo valores escalares: un objeto o una lista se ignoran (nada de "[object Object]"). */
const scalar = (x: unknown): string => (typeof x === "string" || typeof x === "number" ? String(x) : "");

/** "octubre", "oct", "10" → 10. Desconocido → null. */
export function parseMonth(v: unknown): number | null {
  const t = norm(scalar(v));
  if (!t) return null;
  if (/^\d+$/.test(t)) {
    const n = +t;
    return n >= 1 && n <= 12 ? n : null;
  }
  const i = MONTHS.findIndex((m) => t.startsWith(m.slice(0, 3)));
  return i < 0 ? null : i + 1;
}

/** Lee el bloque JSON que da Claude (tolera texto alrededor y comillas tipográficas). Lanza si no es válido. */
export function parseImport(txt: string, today: string, agent = ""): VisitData {
  const a = txt.indexOf("{");
  const b = txt.lastIndexOf("}");
  if (a < 0 || b < a) throw new Error("Sin bloque");
  const raw: unknown = JSON.parse(txt.slice(a, b + 1).replace(/[“”]/g, '"'));
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Bloque no válido");
  const d = raw as Record<string, unknown>;
  const v = emptyVisit(today, agent);

  for (const [k, val] of Object.entries(d)) {
    if (scalar(val) === "") continue;
    const ck = CLIENT_KEYS[norm(k)];
    if (ck) v.client[ck] = String(val);
    const nk = NOTE_KEYS[norm(k)];
    if (nk) v.notes[nk] = String(val);
  }
  const pref = CONTACT_PREFS.find((p) => norm(p) === norm(v.client.pref));
  v.client.pref = pref ?? "Teléfono";
  if (!v.client.date) v.client.date = today;

  const profile = norm(scalar(d.perfil));
  if (profile in PROFILES) v.profile = profile as ProfileId;

  const seguros = d.seguros;
  if (seguros && typeof seguros === "object" && !Array.isArray(seguros)) {
    for (const [k, val] of Object.entries(seguros as Record<string, unknown>)) {
      const id = PRODUCT_ALIASES[norm(k)];
      if (!id) continue;
      const s = val && typeof val === "object" ? (val as Record<string, unknown>) : {};
      v.policies[id] = { month: parseMonth(s.mes), company: scalar(s.compania), price: scalar(s.precio) };
    }
  }
  return v;
}

/* ───────────── Texto para copiar ───────────── */

export function summaryText(v: VisitData, today: YMD): string {
  const c = v.client;
  const age = ageFrom(c.birth, today);
  const s = summary(v, today);
  const out = [`Revisión de seguros · ${c.name || "Cliente"} · ${c.date}`];
  out.push(
    `Perfil: ${v.profile ? PROFILES[v.profile].label : "-"}${age !== null ? ` · ${age} años` : ""}${c.job ? ` · ${c.job}` : ""}`,
  );
  if (c.tel) out.push(`Teléfono: ${c.tel}`);
  if (c.email) out.push(`Email: ${c.email}`);
  if (c.dni) out.push(`DNI/NIE: ${c.dni}`);
  out.push(`Contacto preferido: ${c.pref}`);
  if (s.detected.length) {
    out.push("", "Pólizas:");
    for (const p of s.detected) {
      const x = v.policies[p.id];
      out.push(
        `- ${p.label}: ${x.company || "compañía ?"}${x.month ? `, vence en ${MONTHS[x.month - 1]}` : ""}${x.price ? `, ${x.price} €/año` : ""}`,
      );
    }
  }
  if (s.missing.length) out.push("", `Recomendado: ${s.missing.map(productLabel).join(", ")}`);
  if (v.notes.need) out.push("", `Necesidades: ${v.notes.need}`);
  if (v.notes.ref) out.push("", `Referencias: ${v.notes.ref}`);
  if (v.notes.next) out.push("", `Próximos pasos: ${v.notes.next}`);
  if (c.goal) out.push("", `Objetivo visita: ${c.goal}`);
  if (c.next) out.push("", `Próxima visita: ${c.next}`);
  return out.join("\n");
}
