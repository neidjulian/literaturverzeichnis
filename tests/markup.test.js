import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../docs/index.html", import.meta.url), "utf8");
const script = readFileSync(new URL("../docs/app.js", import.meta.url), "utf8");

test("Alle im Skript verwendeten Element-IDs existieren im HTML", () => {
  const ids = [...script.matchAll(/byId\("([^"]+)"\)/g)].map((match) => match[1]);
  assert.ok(ids.length > 0);

  for (const id of new Set(ids)) {
    assert.match(html, new RegExp(`id="${id}"`), `Fehlende ID: ${id}`);
  }
});

test("Alle Eingabefelder besitzen ein zugeordnetes Label", () => {
  for (const id of ["title", "author", "publisher", "edition", "pages", "isbn", "category", "search"]) {
    assert.match(html, new RegExp(`<label[^>]*for="${id}"`));
    assert.match(html, new RegExp(`<input[^>]*id="${id}"`));
  }

  assert.match(html, /<label[^>]*for="category-filter"/);
  assert.match(html, /<select[^>]*id="category-filter"/);
});

test("Das HTML ist deutsch, responsiv und ohne externe Ressourcen", () => {
  assert.match(html, /<html lang="de">/);
  assert.match(html, /<meta name="viewport"/);
  assert.doesNotMatch(html, /(?:src|href)="https?:\/\//);
});

test("Benutzereingaben werden nicht über innerHTML ausgegeben", () => {
  assert.doesNotMatch(script, /\.innerHTML\s*=/);
  assert.match(script, /\.textContent\s*=/);
});
