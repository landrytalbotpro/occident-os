import { test } from "node:test";
import assert from "node:assert/strict";
import { ageFrom, isSoon, orderedProducts, parseImport, parseMonth, parsePrice, summary } from "./model.ts";

const today = { year: 2026, month: 12, day: 2 };

test("parseMonth acepta nombre, abreviatura y número", () => {
  assert.equal(parseMonth("Octubre"), 10);
  assert.equal(parseMonth("sept"), 9);
  assert.equal(parseMonth(3), 3);
  assert.equal(parseMonth("13"), null);
  assert.equal(parseMonth(""), null);
});

test("parseImport rellena cliente, perfil, pólizas y notas", () => {
  const v = parseImport(
    'Aquí va: {"perfil":"Jóven","nombre":"Sergio","nacimiento":"1997-01-19","seguros":{"coche":{"mes":"octubre","compania":"Línea Directa","precio":"409"},"hogar":{"compania":"Mapfre"}},"pasos":"Llamar"} fin',
    "2026-12-02",
    "Landry",
  );
  assert.equal(v.client.name, "Sergio");
  assert.equal(v.client.agent, "Landry");
  assert.equal(v.client.date, "2026-12-02");
  assert.equal(v.profile, "joven");
  assert.deepEqual(v.policies.coche, { month: 10, company: "Línea Directa", price: "409" });
  assert.deepEqual(v.policies.hogar, { month: null, company: "Mapfre", price: "" });
  assert.equal(v.notes.next, "Llamar");
});

test("parseImport rechaza texto sin bloque", () => {
  assert.throws(() => parseImport("hola", "2026-12-02"));
  assert.throws(() => parseImport("[1,2]", "2026-12-02"));
});

test("isSoon: mes en curso y los 90 días siguientes", () => {
  assert.equal(isSoon(12, today), true);
  assert.equal(isSoon(2, today), true);
  assert.equal(isSoon(4, today), false);
  assert.equal(isSoon(null, today), false);
});

test("ageFrom", () => {
  assert.equal(ageFrom("1997-01-19", today), 29);
  assert.equal(ageFrom("2003-12-03", today), 22);
  assert.equal(ageFrom("", today), null);
});

test("parsePrice entiende formato español", () => {
  assert.equal(parsePrice("1.234,56 €"), 1234.56);
  assert.equal(parsePrice("408,99"), 408.99);
  assert.equal(parsePrice(""), 0);
});

test("orderedProducts pone primero las claves del perfil y la empresa al final", () => {
  const ids = orderedProducts("familia").map((p) => p.id);
  assert.deepEqual(ids.slice(0, 5), ["vida", "hogar", "salud", "decesos", "ahorro"]);
  assert.equal(ids.at(-1), "convenio");
});

test("summary cuenta detectadas, pronto y faltan", () => {
  const v = parseImport('{"perfil":"senior","seguros":{"decesos":{"mes":"enero"}}}', "2026-12-02");
  const s = summary(v, today);
  assert.equal(s.detected.length, 1);
  assert.equal(s.soon.length, 1);
  assert.deepEqual(s.missing, ["salud", "vida"]);
  assert.equal(s.potential, "alto");
});

test("parseImport ignora valores que no son texto ni número", () => {
  const v = parseImport(
    '{"nombre":{"x":1},"necesidades":["a"],"perfil":{"p":1},"seguros":{"coche":{"mes":{"m":1},"compania":{"c":1},"precio":[409]},"hogar":"Mapfre"}}',
    "2026-12-02",
  );
  assert.equal(v.client.name, "");
  assert.equal(v.notes.need, "");
  assert.equal(v.profile, "");
  assert.deepEqual(v.policies.coche, { month: null, company: "", price: "" });
  assert.deepEqual(v.policies.hogar, { month: null, company: "", price: "" });
});
