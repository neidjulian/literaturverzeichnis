# Literaturverzeichnis

Eine statische, browserbasierte Anwendung zur Verwaltung eines persönlichen Literaturverzeichnisses. Die Oberfläche ist auf Deutsch, responsiv und benötigt keine externen Bibliotheken oder Laufzeitabhängigkeiten.

## Funktionen

- Einträge mit **Titel**, **Autor**, **Verlag**, **Auflage**, **Seitenzahl**, **ISBN-Nr.** und **Kategorie** anlegen
- Titel und Autor als Pflichtfelder validieren
- Vorhandene Einträge bearbeiten und nach Rückfrage löschen
- Kategorien frei vergeben, als Vorschläge wiederverwenden und über einen eigenen Filter eingrenzen
- Gesamtbestand einschließlich Verlag, Auflage und Kategorie durchsuchen
- Einträge automatisch im `localStorage` des Browsers speichern
- Vollständigen Bestand als JSON-Datei exportieren und validiert wieder importieren
- Bedienung per Tastatur, fehlerverständliche Meldungen und optimierte Darstellung für Smartphones
- Druckansicht für die eingetragene Literaturliste

## Lokal starten

Voraussetzung ist Python 3. Im Repository-Hauptverzeichnis ausführen:

```bash
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Danach im Browser `http://127.0.0.1:8000` öffnen. Die Anwendung besteht ausschließlich aus statischen Dateien; ein eigener Anwendungsserver oder eine Datenbank ist nicht erforderlich.

## Tests und Syntaxprüfung

Voraussetzung ist Node.js 22. Es sind keine Pakete zu installieren.

```bash
npm test
npm run check
```

Die Tests prüfen die Eingabevalidierung, das Anlegen und Aktualisieren von Einträgen, das Lesen lokaler Speicherdaten, JSON-Export und -Import, die Suche, den Kategoriefilter sowie die Verbindung zwischen HTML und JavaScript.

Der Workflow `.github/workflows/ci.yml` führt beide Befehle automatisch bei jedem Pull Request, bei Pushes auf `main` und auf manuelle Anforderung über GitHub Actions aus.

## Datenspeicherung und Datenschutz

Die Einträge werden ausschließlich unter dem Schlüssel `literaturverzeichnis.entries.v1` im lokalen Speicher des verwendeten Browsers abgelegt. Es werden keine Daten an einen Server übertragen.

Verlag, Auflage und Kategorie sind optional. Ältere gespeicherte Einträge und JSON-Exporte ohne diese Felder bleiben kompatibel; die neuen Angaben werden beim Lesen mit leeren Werten ergänzt.

Wichtig:

- Die Daten gelten nur für das aktuelle Browserprofil und das aktuelle Gerät.
- Es gibt ohne Backend keine automatische Synchronisation zwischen Browsern oder Geräten.
- Das Löschen der Website-Daten oder die Verwendung eines anderen Browserprofils entfernt beziehungsweise verbirgt die Einträge.
- Blockiert der Browser die lokale Speicherung, weist die Anwendung darauf hin.

## Backup und Übertragung auf ein anderes Gerät

1. Auf dem Quellgerät **„JSON exportieren“** auswählen. Die heruntergeladene Datei enthält immer den vollständigen Bestand, unabhängig von einer aktiven Suche.
2. Die JSON-Datei auf das Zielgerät übertragen und dort **„JSON importieren“** auswählen.
3. Die Datei auswählen und die Rückfrage bestätigen.

Der Import prüft das JSON-Format, Pflichtfelder, Seitenzahlen und eindeutige IDs, bevor Daten übernommen werden. Nach der Bestätigung **ersetzt der importierte Bestand den aktuellen Bestand auf dem Zielgerät**. Eine automatische Synchronisation findet weiterhin nicht statt; nach späteren Änderungen ist ein neuer Export und Import erforderlich. Die JSON-Datei enthält die Literaturdaten und sollte wie ein Backup aufbewahrt werden.

## Veröffentlichung mit GitHub Pages

Die Anwendung ist über [**GitHub Pages**](https://neidjulian.github.io/literaturverzeichnis/) veröffentlicht. Der Workflow `.github/workflows/pages.yml` veröffentlicht den Inhalt des `docs`-Ordners bei jedem Push auf `main` und auf manuelle Anforderung über GitHub Actions.

Das Repository ist öffentlich, damit GitHub Pages im kostenlosen Tarif genutzt werden kann. Die eingegebenen Literaturdaten werden nicht im Repository gespeichert, sondern bleiben im lokalen Speicher des jeweiligen Browsers.

## Projektstruktur

- `docs/index.html` – semantische Oberfläche
- `docs/styles.css` – responsives Layout und Druckansicht
- `docs/app.js` – Datenmodell, lokale Speicherung und Bedienlogik
- `docs/favicon.svg` – Anwendungsicon
- `tests/` – automatisierte Tests ohne externe Abhängigkeiten
- `.github/workflows/ci.yml` – automatische Tests und Syntaxprüfung
- `.github/workflows/pages.yml` – automatisierte Pages-Bereitstellung
