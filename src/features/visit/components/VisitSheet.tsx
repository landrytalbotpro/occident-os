"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  Car,
  ClipboardPaste,
  Copy,
  Cross,
  Ellipsis,
  Flower2,
  Heart,
  House,
  Landmark,
  PiggyBank,
  Printer,
  Scale,
  Store,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Badge, Button, Card, Input, Label, Select, Textarea } from "@/components/ui";
import { cn } from "@/lib/cn";
import { localDate } from "@/lib/dates";
import { MONTHS } from "@/features/renewals/schema";
import { parseYMD } from "@/features/renewals/occurrence";
import {
  ageFrom,
  COMPANIES,
  CONTACT_PREFS,
  emptyPolicy,
  emptyVisit,
  hasPolicy,
  isKey,
  isSoon,
  orderedProducts,
  parseImport,
  productLabel,
  PROFILES,
  summary,
  summaryText,
  type Block,
  type Client,
  type Policy,
  type ProductId,
  type ProfileId,
  type VisitData,
} from "../model";

const ICONS: Record<ProductId, LucideIcon> = {
  coche: Car,
  hogar: House,
  vida: Heart,
  decesos: Flower2,
  salud: Cross,
  ahorro: PiggyBank,
  depositos: Landmark,
  accidentes: Activity,
  local: Store,
  rc: Scale,
  flota: Truck,
  convenio: Users,
  otros: Ellipsis,
};

const BLOCK_TONE: Record<Block, { bar: string; tag: string }> = {
  Personal: { bar: "bg-cat-total", tag: "bg-cat-total/10 text-cat-total" },
  Familia: { bar: "bg-cat-vida", tag: "bg-cat-vida/10 text-cat-vida" },
  Ahorro: { bar: "bg-cat-ssgg", tag: "bg-cat-ssgg/10 text-cat-ssgg" },
  Empresa: { bar: "bg-cat-hogar", tag: "bg-cat-hogar/10 text-cat-hogar" },
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function SectionTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="text-strong text-[15px] font-semibold">{children}</h2>
      {aside}
    </div>
  );
}

export function VisitSheet() {
  const todayStr = localDate();
  const today = parseYMD(todayStr);
  const [v, setV] = useState<VisitData>(() => emptyVisit(todayStr));
  const [open, setOpen] = useState<ProductId | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [msg, setMsg] = useState("");
  const [copyText, setCopyText] = useState("");
  const [armed, setArmed] = useState(false);

  const s = useMemo(() => summary(v, today), [v, today.year, today.month, today.day]); // eslint-disable-line react-hooks/exhaustive-deps
  const age = ageFrom(v.client.birth, today);

  const setClient = (k: keyof Client, val: string) =>
    setV((x) => ({ ...x, client: { ...x.client, [k]: val } }));
  const setNote = (k: keyof VisitData["notes"], val: string) =>
    setV((x) => ({ ...x, notes: { ...x.notes, [k]: val } }));
  const setPolicy = (id: ProductId, patch: Partial<Policy>) =>
    setV((x) => ({ ...x, policies: { ...x.policies, [id]: { ...x.policies[id], ...patch } } }));
  const setProfile = (p: ProfileId) => setV((x) => ({ ...x, profile: x.profile === p ? "" : p }));

  function doImport() {
    try {
      setV(parseImport(importText, todayStr, v.client.agent));
      setOpen(null);
      setImportText("");
      setImportMsg({ ok: true, text: "Ficha rellenada. Revisa y completa lo que falte." });
      setTimeout(() => {
        setImportOpen(false);
        setImportMsg(null);
      }, 1500);
    } catch {
      setImportMsg({ ok: false, text: "No entiendo el bloque. Cópialo entero, desde { hasta }." });
    }
  }

  async function copySummary() {
    const txt = summaryText(v, today);
    try {
      await navigator.clipboard.writeText(txt);
      setCopyText("");
      setMsg("Resumen copiado.");
    } catch {
      setCopyText(txt);
      setMsg("Copia el texto de abajo.");
    }
  }

  function clearAll() {
    if (!armed) {
      setArmed(true);
      setTimeout(() => setArmed(false), 4000);
      return;
    }
    setArmed(false);
    setV(emptyVisit(todayStr, v.client.agent));
    setOpen(null);
    setMsg("");
    setCopyText("");
    window.scrollTo(0, 0);
  }

  const field = (
    id: keyof Client,
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <div className="space-y-1.5">
      <Label htmlFor={`v-${id}`}>{label}</Label>
      <Input
        id={`v-${id}`}
        autoComplete="off"
        value={v.client[id]}
        onChange={(e) => setClient(id, e.target.value)}
        {...props}
      />
    </div>
  );

  const potentialTone = s.potential === "alto" ? "danger" : s.potential === "medio" ? "warning" : "success";

  return (
    <div className="space-y-4 print:space-y-2">
      <div className="from-ink via-ink to-brand text-on-brand print:text-strong flex flex-wrap items-end justify-between gap-3 rounded-md bg-gradient-to-br p-5 print:bg-none print:p-0">
        <div className="min-w-0">
          <h1 className="text-[22px] leading-[30px] font-semibold">Ficha de visita</h1>
          <p className="text-on-brand/80 mt-0.5 print:hidden">
            Rellena solo lo que sepas. No se guarda nada: imprímela o guárdala en PDF para la plataforma.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button variant="secondary" onClick={() => setImportOpen((o) => !o)} aria-expanded={importOpen}>
            <ClipboardPaste className="size-4" aria-hidden />
            Importar de Claude
          </Button>
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer className="size-4" aria-hidden />
            Imprimir / PDF
          </Button>
        </div>
      </div>

      {importOpen && (
        <Card className="space-y-3 print:hidden">
          <Label htmlFor="v-import">Pega aquí el bloque que te ha dado Claude</Label>
          <Textarea
            id="v-import"
            rows={6}
            spellCheck={false}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={doImport}>Rellenar ficha</Button>
            <Button variant="ghost" onClick={() => setImportOpen(false)}>
              Cerrar
            </Button>
            {importMsg && (
              <p role="status" className={cn("text-[13px]", importMsg.ok ? "text-success" : "text-danger")}>
                {importMsg.text}
              </p>
            )}
          </div>
        </Card>
      )}

      <Card className="grid gap-3 sm:grid-cols-3">
        {field("agent", "Agente")}
        {field("date", "Fecha", { type: "date" })}
        {field("goal", "Objetivo visita", { placeholder: "Revisar vencimientos, propuesta…" })}
      </Card>

      <Card className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {field("name", "Nombre cliente", { placeholder: "Nombre y apellidos" })}
        {field("tel", "Teléfono", { inputMode: "tel" })}
        {field("birth", "Fecha nacimiento", { type: "date" })}
        {field("job", "Profesión")}
        {field("dni", "DNI / NIE")}
        {field("email", "Email", { type: "email" })}
        <div className="space-y-1.5">
          <Label htmlFor="v-pref">Preferencia contacto</Label>
          <Select id="v-pref" value={v.client.pref} onChange={(e) => setClient("pref", e.target.value)}>
            {CONTACT_PREFS.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </Select>
        </div>
        {field("next", "Próxima visita", { type: "date" })}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="print:hidden">
          <SectionTitle aside={<span className="text-muted text-xs">Ordena los seguros</span>}>
            Perfil del cliente
          </SectionTitle>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(PROFILES) as ProfileId[]).map((id, i, all) => (
              <button
                key={id}
                type="button"
                aria-pressed={v.profile === id}
                onClick={() => setProfile(id)}
                className={cn(
                  "rounded-sm border px-3 py-2 text-left",
                  i === all.length - 1 && "col-span-2",
                  v.profile === id
                    ? "border-brand bg-brand-soft"
                    : "border-border bg-surface-0 hover:bg-surface-1",
                )}
              >
                <span className="text-strong block font-semibold">{PROFILES[id].label}</span>
                <span className="text-muted text-xs">{PROFILES[id].desc}</span>
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <SectionTitle aside={<Badge>{v.profile ? PROFILES[v.profile].label : "Sin perfil"}</Badge>}>
            Recomendaciones
          </SectionTitle>
          <p className="text-strong font-semibold">
            {v.profile ? `Cliente ${PROFILES[v.profile].label.toLowerCase()}` : "Elige un perfil"}
          </p>
          <p className="text-muted text-[13px]">
            {age !== null && `${age} años · `}
            {v.profile
              ? PROFILES[v.profile].reco
              : "O rellena los seguros directamente: nada es obligatorio."}
          </p>
          {(s.soon.length > 0 || s.missing.length > 0) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {s.soon.map((p) => (
                <Badge key={`s-${p.id}`} tone="danger">
                  Comparar {p.label.toLowerCase()}
                </Badge>
              ))}
              {s.missing.map((id) => (
                <Badge key={`m-${id}`} tone="info">
                  {productLabel(id)}
                </Badge>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card>
        <SectionTitle>Resumen</SectionTitle>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          <Kpi label="Pólizas detectadas" value={String(s.detected.length)} hint="con algún dato" />
          <Kpi
            label="Vencen en 90 días"
            value={String(s.soon.length)}
            hint="acción inmediata"
            className={s.soon.length ? "text-danger" : undefined}
          />
          <Kpi
            label="Prima total"
            value={new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0 }).format(s.total) + " €"}
            hint="al año, declarado"
          />
          <div className="border-border rounded-sm border p-3">
            <p className="text-muted text-xs">Potencial comercial</p>
            <p className="text-strong mt-1 text-2xl leading-8 font-semibold">{cap(s.potential)}</p>
            <Badge tone={potentialTone} className="mt-1">
              {s.potential === "alto"
                ? "Acción prioritaria"
                : s.potential === "medio"
                  ? "Preparar seguimiento"
                  : "Cliente tranquilo"}
            </Badge>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card>
          <SectionTitle aside={<Badge tone="danger">En rojo: 90 días</Badge>}>
            Mapa de vencimientos
          </SectionTitle>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 12 }, (_, k) => {
              const m = ((today.month - 1 + k) % 12) + 1;
              const soon = isSoon(m, today);
              const items = s.detected.filter((p) => v.policies[p.id].month === m);
              return (
                <div
                  key={m}
                  className={cn(
                    "flex min-h-16 flex-col gap-1 rounded-sm border p-1.5",
                    soon ? "border-danger/40 bg-danger/10" : "border-border",
                  )}
                >
                  <span className={cn("text-xs font-semibold", soon ? "text-danger" : "text-muted")}>
                    {k === 0 ? "Este mes" : cap(MONTHS[m - 1].slice(0, 3))}
                  </span>
                  {items.map((p) => (
                    <span
                      key={p.id}
                      className={cn(
                        "truncate rounded-[4px] px-1.5 py-0.5 text-[11px] font-semibold",
                        soon ? "bg-danger text-on-brand" : "bg-strong text-surface-0",
                      )}
                    >
                      {p.label}
                    </span>
                  ))}
                </div>
              );
            })}
          </div>
        </Card>
        <Card>
          <SectionTitle>Cobertura por bloque</SectionTitle>
          <div className="space-y-3">
            {s.blocks.map((b) => (
              <div
                key={b.block}
                className="grid grid-cols-[5rem_minmax(0,1fr)_2.5rem] items-center gap-2 text-[13px]"
              >
                <span className="text-strong font-semibold">{b.block}</span>
                <div className="bg-surface-2 rounded-pill h-2 overflow-hidden">
                  <div
                    className={cn("rounded-pill h-full", BLOCK_TONE[b.block].bar)}
                    style={{ width: `${b.pct}%` }}
                  />
                </div>
                <span className="text-muted text-right">{b.pct}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <SectionTitle aside={<span className="text-muted text-xs print:hidden">Toca cada tarjeta</span>}>
          Vencimientos por producto
        </SectionTitle>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {orderedProducts(v.profile).map((p) => {
            const x = v.policies[p.id];
            const isOpen = open === p.id;
            const has = hasPolicy(x);
            const Icon = ICONS[p.id];
            const companies =
              !x.company || COMPANIES.includes(x.company) ? COMPANIES : [x.company, ...COMPANIES];
            return (
              <div
                key={p.id}
                className={cn(
                  "flex flex-col rounded-sm border",
                  has ? "border-brand bg-brand-soft/40" : "border-border",
                  isOpen && "ring-focus/30 ring-2",
                  !has && "print:hidden",
                )}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : p.id)}
                  className="flex min-h-14 items-start gap-2 p-2.5 text-left"
                >
                  <Icon className="text-muted mt-0.5 size-5 shrink-0" aria-hidden />
                  <span className="min-w-0">
                    <span className="text-strong block font-semibold">{p.label}</span>
                    <span className="mt-1 flex flex-wrap gap-1">
                      <span
                        className={cn(
                          "rounded-pill px-1.5 text-[11px] font-semibold",
                          BLOCK_TONE[p.block].tag,
                        )}
                      >
                        {p.block}
                      </span>
                      {isKey(v.profile, p.id) && (
                        <span className="bg-brand text-on-brand rounded-pill px-1.5 text-[11px] font-semibold">
                          Clave
                        </span>
                      )}
                    </span>
                  </span>
                </button>
                {isOpen ? (
                  <div className="space-y-2 px-2.5 pb-2.5 print:hidden">
                    <div className="space-y-1">
                      <Label htmlFor={`m-${p.id}`}>Vence</Label>
                      <Select
                        id={`m-${p.id}`}
                        value={x.month ?? ""}
                        onChange={(e) =>
                          setPolicy(p.id, { month: e.target.value ? Number(e.target.value) : null })
                        }
                      >
                        <option value="">Mes…</option>
                        {MONTHS.map((m, i) => (
                          <option key={m} value={i + 1}>
                            {m}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`c-${p.id}`}>Compañía</Label>
                      <Select
                        id={`c-${p.id}`}
                        value={x.company}
                        onChange={(e) => setPolicy(p.id, { company: e.target.value })}
                      >
                        <option value="">Compañía…</option>
                        {companies.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`p-${p.id}`}>Precio aprox.</Label>
                      <Input
                        id={`p-${p.id}`}
                        inputMode="decimal"
                        placeholder="€ / año"
                        value={x.price}
                        onChange={(e) => setPolicy(p.id, { price: e.target.value })}
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          setPolicy(p.id, emptyPolicy());
                          setOpen(null);
                        }}
                      >
                        Borrar
                      </Button>
                      <Button size="sm" className="flex-1" onClick={() => setOpen(null)}>
                        Listo
                      </Button>
                    </div>
                  </div>
                ) : (
                  has && (
                    <div className="flex flex-wrap gap-1 px-2.5 pb-2.5">
                      {x.month && (
                        <Badge tone={isSoon(x.month, today) ? "danger" : "neutral"}>
                          {MONTHS[x.month - 1]}
                        </Badge>
                      )}
                      {x.company && <Badge tone="info">{x.company}</Badge>}
                      {x.price && <Badge tone="success">{x.price} €</Badge>}
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        {(
          [
            ["need", "Análisis de necesidades", "Hipoteca, hijos, salud, ahorro…"],
            ["ref", "Referencias", "Personas o empresas recomendadas…"],
            ["next", "Próximos pasos", "Pedir recibos, preparar propuesta…"],
          ] as const
        ).map(([k, label, ph]) => (
          <Card key={k} className="space-y-1.5">
            <Label htmlFor={`n-${k}`}>{label}</Label>
            <Textarea
              id={`n-${k}`}
              rows={4}
              placeholder={ph}
              value={v.notes[k]}
              onChange={(e) => setNote(k, e.target.value)}
            />
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <Button onClick={() => window.print()}>
          <Printer className="size-4" aria-hidden />
          Imprimir / PDF
        </Button>
        <Button variant="secondary" onClick={copySummary}>
          <Copy className="size-4" aria-hidden />
          Copiar resumen
        </Button>
        <Button variant="ghost" onClick={clearAll} className={armed ? "text-danger" : undefined}>
          {armed ? "¿Borrar todo? Pulsa otra vez" : "Limpiar ficha"}
        </Button>
        {msg && (
          <p role="status" className="text-success text-[13px]">
            {msg}
          </p>
        )}
      </div>
      {copyText && (
        <Textarea
          readOnly
          rows={8}
          value={copyText}
          aria-label="Resumen para copiar"
          className="print:hidden"
        />
      )}
      <p className="text-muted text-center text-xs">
        Ficha de apoyo comercial · Uso interno · No se guarda nada
      </p>
    </div>
  );
}

function Kpi({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: string;
  hint: string;
  className?: string;
}) {
  return (
    <div className="border-border rounded-sm border p-3">
      <p className="text-muted text-xs">{label}</p>
      <p className={cn("text-strong mt-1 text-2xl leading-8 font-semibold whitespace-nowrap", className)}>
        {value}
      </p>
      <p className="text-muted text-xs">{hint}</p>
    </div>
  );
}
