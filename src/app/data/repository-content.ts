export interface RepoFile {
  path: string;
  name: string;
  folder: string;
  type: 'Markdown' | 'TypeScript' | 'JSON' | 'HTML' | 'CSS';
  lines: number;
  sizeBytes: number;
  summary: string;
  content: string;
}

export interface ChecklistItem {
  id: string;
  title: string;
  category: 'Repository' | 'App' | 'Dokumentation';
  done: boolean;
}

export interface InlineToken {
  kind: 'text' | 'bold' | 'code';
  text: string;
}

export interface MarkdownBlock {
  kind: 'h1' | 'h2' | 'h3' | 'paragraph' | 'list' | 'code';
  tokens?: InlineToken[];
  items?: InlineToken[][];
  code?: string;
  language?: string;
}

export const DEFAULT_README_FIELDS = {
  repoName: 'repostart-test-app',
  title: 'RepoStart – Zähler Test-App',
  description:
    'Eine kleine, moderne Angular-Zähler-App mit einfacher Projektstruktur und fertiger README.md für dein GitHub-Repository.',
  author: 'GitHub-Benutzer',
  license: 'MIT',
};

export function buildReadmeMarkdown(fields: {
  title: string;
  description: string;
  repoName: string;
  author: string;
  license: string;
}): string {
  const safeTitle = fields.title.trim() || 'RepoStart – Test-App';
  const safeDescription =
    fields.description.trim() ||
    'Eine einfache Test-App mit fertiger README.md für dein GitHub-Repository.';
  const safeRepo = fields.repoName.trim() || 'repostart-test-app';
  const safeAuthor = fields.author.trim() || 'GitHub-Benutzer';
  const safeLicense = fields.license.trim() || 'MIT';

  return `# ${safeTitle}

${safeDescription}

## Inhalt

- **README-Vorschau & Editor**: Direkte Bearbeitung, Kopierfunktion und Download der \`README.md\`.
- **Dateistruktur**: Übersicht über die wichtigsten Projektdateien im Repository.
- **Interaktive Test-Checkliste**: Lokale Aufgabenliste und Zustandstest zur Überprüfung der App im Browser.

## Schnellstart

\`\`\`bash
# Repository klonen
git clone https://github.com/<dein-benutzername>/${safeRepo}.git
cd ${safeRepo}

# Abhängigkeiten installieren
npm install

# Entwicklungsserver starten (http://localhost:3000)
npm start

# Produktions-Build erstellen
npm run build
\`\`\`

## Projektstruktur

\`\`\`text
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
\`\`\`

## Autor & Lizenz

Erstellt von **${safeAuthor}** · Lizenz: \`${safeLicense}\`
`;
}

export const DEFAULT_README_CONTENT = `# RepoStart – Zähler Test-App

Eine kleine, moderne Angular-Zähler-App mit einfacher Projektstruktur und fertiger \`README.md\` für dein GitHub-Repository.

## Inhalt

- **Zähler-App**: Erhöhen, Verringern, Zurücksetzen, wählbare Schrittweite (\`1\`, \`5\`, \`10\`, \`25\`), optionaler Zielwert mit Fortschrittsanzeige, Tastaturkürzel und lokaler Verlauf.
- **README-Vorschau & Editor**: Direkte Bearbeitung, Kopierfunktion und Download der \`README.md\`.
- **Dateistruktur**: Übersicht über die wichtigsten Projektdateien im Repository.

## Schnellstart

\`\`\`bash
# Abhängigkeiten installieren
npm install

# Entwicklungsserver starten (http://localhost:3000)
npm start

# Produktions-Build erstellen
npm run build
\`\`\`

## Projektstruktur

\`\`\`text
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
\`\`\`

## Lizenz

MIT
`;

export function parseInlineMarkdown(input: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null = pattern.exec(input);

  while (match !== null) {
    if (match.index > lastIndex) {
      tokens.push({ kind: 'text', text: input.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push({ kind: 'bold', text: raw.slice(2, -2) });
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push({ kind: 'code', text: raw.slice(1, -1) });
    }
    lastIndex = match.index + raw.length;
    match = pattern.exec(input);
  }

  if (lastIndex < input.length) {
    tokens.push({ kind: 'text', text: input.slice(lastIndex) });
  }

  return tokens.length > 0 ? tokens : [{ kind: 'text', text: input }];
}

export function parseMarkdownToBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim() || 'text';
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) {
        i += 1;
      }
      blocks.push({
        kind: 'code',
        language,
        code: codeLines.join('\n'),
      });
      continue;
    }

    if (trimmed.startsWith('### ')) {
      blocks.push({
        kind: 'h3',
        tokens: parseInlineMarkdown(trimmed.slice(4)),
      });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('## ')) {
      blocks.push({
        kind: 'h2',
        tokens: parseInlineMarkdown(trimmed.slice(3)),
      });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('# ')) {
      blocks.push({
        kind: 'h1',
        tokens: parseInlineMarkdown(trimmed.slice(2)),
      });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const items: InlineToken[][] = [];
      while (
        i < lines.length &&
        (lines[i].trim().startsWith('- ') || lines[i].trim().startsWith('* '))
      ) {
        items.push(parseInlineMarkdown(lines[i].trim().slice(2)));
        i += 1;
      }
      blocks.push({ kind: 'list', items });
      continue;
    }

    const paragraphLines: string[] = [trimmed];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('- ') &&
      !lines[i].trim().startsWith('* ')
    ) {
      paragraphLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push({
      kind: 'paragraph',
      tokens: parseInlineMarkdown(paragraphLines.join(' ')),
    });
  }

  return blocks;
}

export const INITIAL_CHECKLIST: ChecklistItem[] = [
  {
    id: 'chk-1',
    title: 'Einfache README.md im Projektstammverzeichnis angelegt',
    category: 'Dokumentation',
    done: true,
  },
  {
    id: 'chk-2',
    title: 'GitHub-Konto über den GitHub-Sync-Dialog verbinden',
    category: 'Repository',
    done: false,
  },
  {
    id: 'chk-3',
    title: 'Neues Repository im eigenen GitHub-Profil erstellen und pushen',
    category: 'Repository',
    done: false,
  },
  {
    id: 'chk-4',
    title: 'Interaktive Komponenten und Produktions-Build verifizieren',
    category: 'App',
    done: true,
  },
];

export const REPOSITORY_FILES: RepoFile[] = [
  {
    path: 'README.md',
    name: 'README.md',
    folder: '/',
    type: 'Markdown',
    lines: 43,
    sizeBytes: 912,
    summary: 'Startdokumentation des Repositories mit Schnellstart-Anleitung',
    content: DEFAULT_README_CONTENT,
  },
  {
    path: 'package.json',
    name: 'package.json',
    folder: '/',
    type: 'JSON',
    lines: 34,
    sizeBytes: 1120,
    summary: 'Projekt-Abhängigkeiten und NPM-Skripte (start, build, lint)',
    content: `{
  "name": "repostart-test-app",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "start": "ng serve --port 3000 --host 0.0.0.0",
    "build": "ng build",
    "lint": "ng lint"
  }
}`,
  },
  {
    path: 'src/index.html',
    name: 'index.html',
    folder: '/src',
    type: 'HTML',
    lines: 29,
    sizeBytes: 1094,
    summary: 'HTML-Einstiegspunkt mit Metadaten und Schriftarten',
    content: `<!doctype html>
<html lang="de">
  <head>
    <meta charset="utf-8" />
    <title>RepoStart Test-App</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </head>
  <body>
    <app-root></app-root>
  </body>
</html>`,
  },
  {
    path: 'src/app/components/counter-app.ts',
    name: 'counter-app.ts',
    folder: '/src/app/components',
    type: 'TypeScript',
    lines: 295,
    sizeBytes: 8420,
    summary: 'Eigenständige Zähler-App mit Schrittweite, Zielwert und lokalem Verlauf',
    content: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

@Component({
  selector: 'app-counter',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CounterApp {
  readonly count = signal(0);
  readonly step = signal(1);

  increment(): void {
    this.count.update((v) => v + this.step());
  }

  decrement(): void {
    this.count.update((v) => v - this.step());
  }

  reset(): void {
    this.count.set(0);
  }
}`,
  },
  {
    path: 'src/app/app.ts',
    name: 'app.ts',
    folder: '/src/app',
    type: 'TypeScript',
    lines: 96,
    sizeBytes: 2840,
    summary: 'Hauptkomponente mit Sidebar-Navigation und Export-Funktionen',
    content: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
})
export class App {
  readonly activeView = signal<'readme' | 'files' | 'test'>('readme');
}`,
  },
  {
    path: 'src/styles.css',
    name: 'styles.css',
    folder: '/src',
    type: 'CSS',
    lines: 34,
    sizeBytes: 760,
    summary: 'Globales Styling mit Tailwind CSS v4 und Typografie-Tokens',
    content: `@import url('https://fonts.googleapis.com/icon?family=Material+Icons');
@import "tailwindcss";

@theme {
  --font-sans: "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;
}`,
  },
  {
    path: 'angular.json',
    name: 'angular.json',
    folder: '/',
    type: 'JSON',
    lines: 88,
    sizeBytes: 2450,
    summary: 'Angular-CLI Build- und SSR-Konfiguration',
    content: `{
  "version": 1,
  "projects": {
    "app": {
      "projectType": "application",
      "sourceRoot": "src",
      "prefix": "app"
    }
  }
}`,
  },
];
