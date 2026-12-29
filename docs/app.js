export const STORAGE_KEY = "literaturverzeichnis.entries.v1";

export function cleanText(value) {
  return typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
}

export function normalizeEntryInput(input) {
  return {
    title: cleanText(input?.title),
    author: cleanText(input?.author),
    publisher: cleanText(input?.publisher),
    edition: cleanText(input?.edition),
    pages: cleanText(input?.pages),
    isbn: cleanText(input?.isbn),
    category: cleanText(input?.category)
  };
}

export function validateEntry(input) {
  const values = normalizeEntryInput(input);
  const errors = {};

  if (!values.title) {
    errors.title = "Bitte gib einen Titel ein.";
  }

  if (!values.author) {
    errors.author = "Bitte gib einen Autor ein.";
  }

  if (values.pages && !/^[1-9]\d*$/.test(values.pages)) {
    errors.pages = "Bitte gib eine positive ganze Seitenzahl ein.";
  }

  return errors;
}

export function createId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `entry-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createEntry(input, id = createId(), timestamp = new Date().toISOString()) {
  return {
    id,
    ...normalizeEntryInput(input),
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

export function updateEntry(entry, input, timestamp = new Date().toISOString()) {
  return {
    ...entry,
    ...normalizeEntryInput(input),
    updatedAt: timestamp
  };
}

export function serializeEntries(entries) {
  return JSON.stringify(entries, null, 2);
}

export function deserializeEntries(raw) {
  if (!raw) {
    return [];
  }

  const parsed = JSON.parse(raw);

  if (!Array.isArray(parsed)) {
    throw new Error("Ungültiges Datenformat.");
  }

  return parsed.flatMap((value) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return [];
    }

    const normalized = normalizeEntryInput(value);

    if (typeof value.id !== "string" || !value.id || !normalized.title || !normalized.author) {
      return [];
    }

    return [{
      id: value.id,
      ...normalized,
      createdAt: typeof value.createdAt === "string" ? value.createdAt : "",
      updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : ""
    }];
  });
}

export function deserializeImport(raw) {
  const parsed = JSON.parse(raw);

  if (!Array.isArray(parsed)) {
    throw new Error("Ungültiges Datenformat.");
  }

  const entries = deserializeEntries(raw);
  const uniqueIds = new Set(entries.map((entry) => entry.id));
  const hasInvalidEntries = parsed.some((entry) => Object.keys(validateEntry(entry)).length > 0);

  if (hasInvalidEntries || entries.length !== parsed.length) {
    throw new Error("Die Datei enthält ungültige Einträge.");
  }

  if (uniqueIds.size !== entries.length) {
    throw new Error("Die Datei enthält doppelte IDs.");
  }

  return entries;
}

export function getCategories(entries) {
  const categories = entries
    .map((entry) => cleanText(entry.category))
    .filter(Boolean);

  return [...new Set(categories)].sort((a, b) => a.localeCompare(b, "de"));
}

export function filterEntries(entries, query, category = "") {
  const normalizedQuery = cleanText(query).toLocaleLowerCase("de-DE");
  const normalizedCategory = cleanText(category).toLocaleLowerCase("de-DE");

  return entries.filter((entry) => {
    const entryCategory = cleanText(entry.category).toLocaleLowerCase("de-DE");

    if (normalizedCategory && entryCategory !== normalizedCategory) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    return [
      entry.title,
      entry.author,
      entry.publisher,
      entry.edition,
      entry.pages,
      entry.isbn,
      entry.category
    ].some((value) => {
      return cleanText(value).toLocaleLowerCase("de-DE").includes(normalizedQuery);
    });
  });
}

function initApp() {
  const byId = (id) => document.getElementById(id);
  const form = byId("entry-form");
  const formPanel = document.querySelector(".form-panel");
  const formTitle = byId("form-title");
  const formDescription = byId("form-description");
  const submitButton = byId("submit-button");
  const submitLabel = byId("submit-label");
  const cancelEdit = byId("cancel-edit");
  const searchInput = byId("search");
  const categoryFilter = byId("category-filter");
  const categorySuggestions = byId("category-suggestions");
  const clearSearch = byId("clear-search");
  const entriesContainer = byId("entries");
  const entryCount = byId("entry-count");
  const emptyState = byId("empty-state");
  const noResults = byId("no-results");
  const storageWarning = byId("storage-warning");
  const status = byId("status");
  const exportData = byId("export-data");
  const importData = byId("import-data");
  const importFile = byId("import-file");
  const fields = {
    title: byId("title"),
    author: byId("author"),
    publisher: byId("publisher"),
    edition: byId("edition"),
    pages: byId("pages"),
    isbn: byId("isbn"),
    category: byId("category")
  };
  const errorElements = {
    title: byId("title-error"),
    author: byId("author-error"),
    pages: byId("pages-error"),
    isbn: byId("isbn-error")
  };

  let entries = [];
  let editingId = null;

  function showStatus(message) {
    status.textContent = message;
  }

  function showStorageWarning(message) {
    storageWarning.textContent = message;
    storageWarning.hidden = false;
  }

  function loadEntries() {
    try {
      entries = deserializeEntries(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      entries = [];
      showStorageWarning("Die lokalen Daten konnten nicht geladen werden. Du kannst die App weiter nutzen; der bisherige Datenstand wurde jedoch nicht übernommen.");
    }
  }

  function persistEntries() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
      storageWarning.hidden = true;
      return true;
    } catch {
      showStorageWarning("Die lokale Speicherung ist blockiert oder voll. Deine Änderung ist nur solange sichtbar, bis diese Seite neu geladen wird.");
      return false;
    }
  }

  function clearFieldError(name) {
    fields[name].removeAttribute("aria-invalid");
    const errorElement = errorElements[name];

    if (errorElement) {
      errorElement.textContent = "";
      errorElement.hidden = true;
    }
  }

  function clearErrors() {
    Object.keys(fields).forEach(clearFieldError);
  }

  function showErrors(validationErrors) {
    clearErrors();

    Object.entries(validationErrors).forEach(([name, message]) => {
      fields[name].setAttribute("aria-invalid", "true");
      errorElements[name].textContent = message;
      errorElements[name].hidden = false;
    });

    const firstInvalidField = Object.keys(fields).find((name) => validationErrors[name]);
    if (firstInvalidField) {
      fields[firstInvalidField].focus();
    }
  }

  function readForm() {
    return Object.fromEntries(Object.entries(fields).map(([name, input]) => [name, input.value]));
  }

  function resetForm() {
    form.reset();
    editingId = null;
    formTitle.textContent = "Neuer Eintrag";
    formDescription.textContent = "Füge deiner Sammlung eine Quelle hinzu.";
    submitLabel.textContent = "Eintrag hinzufügen";
    submitButton.firstElementChild.textContent = "+";
    cancelEdit.hidden = true;
    clearErrors();
  }

  function createMetaItem(label, value) {
    const wrapper = document.createElement("div");
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.textContent = value;
    wrapper.append(term, description);
    return wrapper;
  }

  function createEntryCard(entry) {
    const card = document.createElement("article");
    const title = document.createElement("h3");
    const author = document.createElement("p");
    const category = document.createElement("span");
    const meta = document.createElement("dl");
    const actions = document.createElement("div");
    const editButton = document.createElement("button");
    const deleteButton = document.createElement("button");

    card.className = "entry-card";
    card.dataset.id = entry.id;
    title.className = "entry-title";
    title.textContent = entry.title;
    author.className = "entry-author";
    author.textContent = entry.author;
    category.className = "entry-category";
    category.textContent = cleanText(entry.category);
    category.hidden = !entry.category;
    meta.className = "entry-meta";
    meta.append(
      createMetaItem("Verlag", entry.publisher || "–"),
      createMetaItem("Auflage", entry.edition || "–"),
      createMetaItem("Seitenzahl", entry.pages ? `${entry.pages} Seiten` : "–"),
      createMetaItem("ISBN-Nr.", entry.isbn || "–")
    );

    actions.className = "entry-actions";
    editButton.type = "button";
    editButton.dataset.action = "edit";
    editButton.dataset.id = entry.id;
    editButton.textContent = "Bearbeiten";
    editButton.setAttribute("aria-label", `${entry.title} bearbeiten`);
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.dataset.action = "delete";
    deleteButton.dataset.id = entry.id;
    deleteButton.textContent = "Löschen";
    deleteButton.setAttribute("aria-label", `${entry.title} löschen`);
    actions.append(editButton, deleteButton);
    card.append(category, title, author, meta, actions);
    return card;
  }

  function renderCategoryOptions() {
    const selectedCategory = categoryFilter.value;
    const categories = getCategories(entries);
    const allCategories = document.createElement("option");

    allCategories.value = "";
    allCategories.textContent = "Alle Kategorien";
    categoryFilter.replaceChildren(allCategories);
    categorySuggestions.replaceChildren();

    categories.forEach((category) => {
      const filterOption = document.createElement("option");
      const suggestion = document.createElement("option");

      filterOption.value = category;
      filterOption.textContent = category;
      suggestion.value = category;
      categoryFilter.append(filterOption);
      categorySuggestions.append(suggestion);
    });

    categoryFilter.value = categories.includes(selectedCategory) ? selectedCategory : "";
  }

  function render() {
    renderCategoryOptions();
    const orderedEntries = [...entries].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const visibleEntries = filterEntries(orderedEntries, searchInput.value, categoryFilter.value);
    const hasFilters = Boolean(cleanText(searchInput.value) || cleanText(categoryFilter.value));

    entryCount.textContent = hasFilters
      ? `${visibleEntries.length} Treffer bei ${entries.length} ${entries.length === 1 ? "Eintrag" : "Einträgen"}`
      : `${entries.length} ${entries.length === 1 ? "Eintrag" : "Einträge"}`;

    emptyState.hidden = entries.length !== 0;
    noResults.hidden = !(entries.length > 0 && visibleEntries.length === 0);
    entriesContainer.hidden = visibleEntries.length === 0;
    entriesContainer.replaceChildren(...visibleEntries.map(createEntryCard));
  }

  function startEdit(id) {
    const entry = entries.find((item) => item.id === id);
    if (!entry) {
      return;
    }

    editingId = id;
    Object.entries(fields).forEach(([name, input]) => {
      input.value = entry[name] || "";
    });
    clearErrors();
    formTitle.textContent = "Eintrag bearbeiten";
    formDescription.textContent = "Aktualisiere die Angaben zu dieser Quelle.";
    submitLabel.textContent = "Änderungen speichern";
    submitButton.firstElementChild.textContent = "✓";
    cancelEdit.hidden = false;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    formPanel.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    fields.title.focus({ preventScroll: true });
  }

  function handleSubmit(event) {
    event.preventDefault();
    const values = readForm();
    const validationErrors = validateEntry(values);

    if (Object.keys(validationErrors).length > 0) {
      showErrors(validationErrors);
      return;
    }

    const timestamp = new Date().toISOString();
    const existingEntry = entries.find((entry) => entry.id === editingId);
    let message = "Eintrag hinzugefügt.";

    if (existingEntry) {
      entries = entries.map((entry) => entry.id === editingId ? updateEntry(entry, values, timestamp) : entry);
      message = "Eintrag aktualisiert.";
    } else {
      entries = [...entries, createEntry(values, createId(), timestamp)];
    }

    const persisted = persistEntries();
    render();
    resetForm();
    showStatus(persisted ? message : `${message} Die Änderung konnte nicht dauerhaft gespeichert werden.`);
  }

  function deleteEntry(id) {
    const entry = entries.find((item) => item.id === id);
    if (!entry || !window.confirm(`„${entry.title}“ wirklich löschen?`)) {
      return;
    }

    entries = entries.filter((item) => item.id !== id);
    if (editingId === id) {
      resetForm();
    }

    const persisted = persistEntries();
    render();
    showStatus(persisted ? "Eintrag gelöscht." : "Eintrag entfernt, aber die Löschung konnte nicht dauerhaft gespeichert werden.");
  }

  function exportEntries() {
    const blob = new Blob([serializeEntries(entries)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `literaturverzeichnis-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    showStatus("JSON-Datei exportiert.");
  }

  async function importEntries(file) {
    try {
      const importedEntries = deserializeImport(await file.text());
      const confirmed = window.confirm(
        `${importedEntries.length} ${importedEntries.length === 1 ? "Eintrag" : "Einträge"} importieren? Der aktuelle Bestand wird dabei ersetzt.`
      );

      if (!confirmed) {
        return;
      }

      entries = importedEntries;
      searchInput.value = "";
      categoryFilter.value = "";
      const persisted = persistEntries();
      resetForm();
      render();
      showStatus(
        persisted
          ? "JSON-Datei erfolgreich importiert."
          : "Die Daten wurden nur vorübergehend importiert, weil die lokale Speicherung blockiert ist."
      );
    } catch {
      window.alert("Die Datei konnte nicht importiert werden. Bitte wähle eine unveränderte JSON-Datei, die mit dieser App exportiert wurde.");
    } finally {
      importFile.value = "";
    }
  }

  exportData.addEventListener("click", exportEntries);
  importData.addEventListener("click", () => importFile.click());
  importFile.addEventListener("change", () => {
    const file = importFile.files?.[0];
    if (file) {
      void importEntries(file);
    }
  });

  form.addEventListener("submit", handleSubmit);
  cancelEdit.addEventListener("click", resetForm);
  searchInput.addEventListener("input", render);
  categoryFilter.addEventListener("change", render);
  clearSearch.addEventListener("click", () => {
    searchInput.value = "";
    categoryFilter.value = "";
    render();
    searchInput.focus();
  });

  Object.entries(fields).forEach(([name, input]) => {
    input.addEventListener("input", () => clearFieldError(name));
  });

  entriesContainer.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }

    const button = event.target.closest("button[data-action]");
    if (!button) {
      return;
    }

    if (button.dataset.action === "edit") {
      startEdit(button.dataset.id);
    }

    if (button.dataset.action === "delete") {
      deleteEntry(button.dataset.id);
    }
  });

  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) {
      return;
    }

    try {
      entries = deserializeEntries(event.newValue);
      if (editingId && !entries.some((entry) => entry.id === editingId)) {
        resetForm();
      }
      render();
      showStatus("Die Einträge wurden aus einem anderen Tab aktualisiert.");
    } catch {
      showStorageWarning("Die aus einem anderen Tab übernommenen Daten konnten nicht gelesen werden.");
    }
  });

  loadEntries();
  render();
}

if (typeof document !== "undefined") {
  initApp();
}
