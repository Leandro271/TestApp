# RepoStart – Zähler Test-App

Eine kleine, moderne Angular-Zähler-App mit einfacher Projektstruktur und fertiger `README.md` für dein GitHub-Repository.

## Inhalt

- **Zähler-App**: Erhöhen, Verringern, Zurücksetzen, wählbare Schrittweite (`1`, `5`, `10`, `25`), optionaler Zielwert mit Fortschrittsanzeige, Tastaturkürzel und lokaler Verlauf.
- **README-Vorschau & Editor**: Direkte Bearbeitung, Kopierfunktion und Download der `README.md`.
- **Dateistruktur**: Übersicht über die wichtigsten Projektdateien im Repository.

## Schnellstart

```bash
# Abhängigkeiten installieren
npm install

# Entwicklungsserver starten (http://localhost:3000)
npm start

# Produktions-Build erstellen
npm run build
```

## Projektstruktur

```text
.
├── README.md
├── package.json
├── angular.json
└── src/
    ├── index.html
    ├── styles.css
    └── app/
        ├── app.ts
        └── components/
            ├── counter-app.ts
            ├── readme-studio.ts
            └── file-explorer.ts
```

## Lizenz

MIT
