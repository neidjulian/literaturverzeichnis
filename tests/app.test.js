import test from "node:test";
import assert from "node:assert/strict";
import {
  createEntry,
  deserializeEntries,
  deserializeImport,
  filterEntries,
  serializeEntries,
  updateEntry,
  validateEntry
} from "../docs/app.js";

const validInput = {
  title: "Die Verwandlung",
  author: "Franz Kafka",
  pages: "128",
  isbn: "978-3-16-148410-0"
};

test("Titel und Autor sind Pflichtfelder", () => {
  assert.deepEqual(validateEntry({}), {
    title: "Bitte gib einen Titel ein.",
    author: "Bitte gib einen Autor ein."
  });
  assert.deepEqual(validateEntry({ title: "  ", author: "" }), {
    title: "Bitte gib einen Titel ein.",
    author: "Bitte gib einen Autor ein."
  });
});

test("Vollständige Eingaben und optionale Felder werden akzeptiert", () => {
  assert.deepEqual(validateEntry(validInput), {});
  assert.deepEqual(validateEntry({ title: "Titel", author: "Autor" }), {});
});

test("Die Seitenzahl muss eine positive ganze Zahl sein", () => {
  for (const pages of ["0", "-1", "1.5", "abc", "1e3"]) {
    assert.ok(validateEntry({ ...validInput, pages }).pages, `Ungültiger Wert akzeptiert: ${pages}`);
  }

  assert.deepEqual(validateEntry({ ...validInput, pages: "1" }), {});
  assert.deepEqual(validateEntry({ ...validInput, pages: "9999" }), {});
});

test("Neue Einträge werden normalisiert und mit Metadaten versehen", () => {
  const timestamp = "2026-01-02T03:04:05.000Z";
  const entry = createEntry({
    title: "  Die Verwandlung  ",
    author: " Franz Kafka ",
    pages: 128,
    isbn: " 978-3-16-148410-0 "
  }, "test-id", timestamp);

  assert.deepEqual(entry, {
    id: "test-id",
    title: "Die Verwandlung",
    author: "Franz Kafka",
    pages: "128",
    isbn: "978-3-16-148410-0",
    createdAt: timestamp,
    updatedAt: timestamp
  });
});

test("Beim Aktualisieren bleiben ID und Erstellungsdatum erhalten", () => {
  const original = createEntry(validInput, "test-id", "2026-01-01T00:00:00.000Z");
  const updated = updateEntry(original, {
    title: "Neuer Titel",
    author: "Neue Autorin",
    pages: "256",
    isbn: ""
  }, "2026-02-01T00:00:00.000Z");

  assert.equal(updated.id, "test-id");
  assert.equal(updated.createdAt, "2026-01-01T00:00:00.000Z");
  assert.equal(updated.updatedAt, "2026-02-01T00:00:00.000Z");
  assert.equal(updated.title, "Neuer Titel");
  assert.equal(updated.author, "Neue Autorin");
  assert.equal(updated.pages, "256");
  assert.equal(updated.isbn, "");
});

test("Gültige Speicherdaten werden vollständig eingelesen", () => {
  const entry = createEntry(validInput, "test-id", "2026-01-01T00:00:00.000Z");
  assert.deepEqual(deserializeEntries(JSON.stringify([entry])), [entry]);
  assert.deepEqual(deserializeEntries(""), []);
  assert.deepEqual(deserializeEntries(null), []);
});

test("Ungültige Einträge im lokalen Speicher werden ignoriert", () => {
  const valid = createEntry(validInput, "valid-id", "2026-01-01T00:00:00.000Z");
  const raw = JSON.stringify([
    null,
    42,
    {},
    { ...valid, id: "" },
    { ...valid, title: " " },
    { ...valid, author: "" },
    valid
  ]);

  assert.deepEqual(deserializeEntries(raw), [valid]);
});

test("Beschädigte Speicherdaten werden als Fehler gemeldet", () => {
  assert.throws(() => deserializeEntries("{kaputt"), SyntaxError);
  assert.throws(() => deserializeEntries("{}"), /Ungültiges Datenformat/);
});

test("JSON-Export und -Import bilden einen vollständigen Roundtrip", () => {
  const entries = [
    createEntry(validInput, "1", "2026-01-01T00:00:00.000Z"),
    createEntry({ title: "1984", author: "George Orwell" }, "2", "2026-01-02T00:00:00.000Z")
  ];

  assert.deepEqual(deserializeImport(serializeEntries(entries)), entries);
  assert.deepEqual(deserializeImport(serializeEntries([])), []);
});

test("Der Import lehnt beschädigte oder falsche JSON-Daten ab", () => {
  assert.throws(() => deserializeImport("{kaputt"), SyntaxError);
  assert.throws(() => deserializeImport("{}"), /Ungültiges Datenformat/);
});

test("Der Import lehnt ungültige Einträge ab", () => {
  const valid = createEntry(validInput, "1", "2026-01-01T00:00:00.000Z");

  assert.throws(() => deserializeImport(JSON.stringify([valid, { ...valid, id: "2", title: "" }])), /ungültige Einträge/);
  assert.throws(() => deserializeImport(JSON.stringify([{ ...valid, pages: "0" }])), /ungültige Einträge/);
});

test("Der Import lehnt doppelte IDs ab", () => {
  const entry = createEntry(validInput, "1", "2026-01-01T00:00:00.000Z");
  assert.throws(() => deserializeImport(JSON.stringify([entry, entry])), /doppelte IDs/);
});

test("Die Suche durchsucht alle angezeigten Felder ohne Groß-/Kleinschreibung", () => {
  const kafka = createEntry(validInput, "1", "2026-01-01T00:00:00.000Z");
  const orwell = createEntry({
    title: "1984",
    author: "George Orwell",
    pages: "336",
    isbn: "978-0-45-152493-5"
  }, "2", "2026-01-02T00:00:00.000Z");
  const entries = [kafka, orwell];

  assert.deepEqual(filterEntries(entries, "kafka"), [kafka]);
  assert.deepEqual(filterEntries(entries, "VERWANDLUNG"), [kafka]);
  assert.deepEqual(filterEntries(entries, "152493"), [orwell]);
  assert.deepEqual(filterEntries(entries, "336"), [orwell]);
  assert.deepEqual(filterEntries(entries, "nicht vorhanden"), []);
});

test("Eine leere Suche gibt eine unveränderte Kopie aller Einträge zurück", () => {
  const entries = [createEntry(validInput, "1", "2026-01-01T00:00:00.000Z")];
  const result = filterEntries(entries, "  ");
  assert.notStrictEqual(result, entries);
  assert.deepEqual(result, entries);
});
