import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  signal,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { REPOSITORY_FILES, RepoFile } from '../data/repository-content';

@Component({
  selector: 'app-file-explorer',
  imports: [ReactiveFormsModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <!-- Header & Search -->
      <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight text-slate-900">
            Dateistruktur
          </h1>
          <p class="mt-1 text-sm text-slate-600">
            Übersicht der wichtigsten Dateien, die beim Push in dein GitHub-Repository übertragen werden.
          </p>
        </div>

        <label class="relative block w-full sm:w-72">
          <mat-icon
            class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 !text-[18px] !w-[18px] !h-[18px] text-slate-400"
            aria-hidden="true"
          >
            search
          </mat-icon>
          <input
            type="search"
            [formControl]="searchControl"
            (input)="onSearchInput()"
            placeholder="Dateien durchsuchen..."
            aria-label="Dateien durchsuchen"
            class="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 transition-colors focus:border-slate-900 focus:outline-none"
          />
        </label>
      </div>

      <!-- High-Density Table + Preview Grid -->
      <div class="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <!-- File Table -->
        <section class="overflow-hidden rounded-xl border border-slate-200 bg-white xl:col-span-7">
          <div class="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-5 py-3 text-xs text-slate-600">
            <span class="font-medium text-slate-900">Repository-Inhalt</span>
            <span class="tabular-nums">{{ filteredFiles().length }} Dateien</span>
          </div>

          @if (filteredFiles().length === 0) {
            <div class="flex flex-col items-center justify-center px-6 py-12 text-center">
              <mat-icon class="!text-[32px] !w-8 !h-8 text-slate-300">folder_off</mat-icon>
              <p class="mt-3 text-sm font-medium text-slate-900">Keine passenden Dateien gefunden</p>
              <p class="mt-1 text-xs text-slate-500">
                Passe den Suchbegriff an oder setze den Filter zurück.
              </p>
              <button
                type="button"
                (click)="clearSearch()"
                class="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50"
              >
                <mat-icon class="!text-[16px] !w-4 !h-4">close</mat-icon>
                <span>Suche zurücksetzen</span>
              </button>
            </div>
          } @else {
            <div class="overflow-x-auto">
              <table class="w-full border-collapse text-left text-sm">
                <thead>
                  <tr class="border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th class="px-5 py-2.5 font-medium">Pfad</th>
                    <th class="px-4 py-2.5 font-medium">Typ</th>
                    <th class="px-4 py-2.5 text-right font-medium">Zeilen</th>
                    <th class="px-5 py-2.5 text-right font-medium">Größe</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (file of filteredFiles(); track file.path) {
                    <tr
                      (click)="selectFile(file.path)"
                      (keydown.enter)="selectFile(file.path)"
                      tabindex="0"
                      class="cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-slate-900"
                      [class.bg-slate-100/80]="selectedFile().path === file.path"
                      [class.hover:bg-slate-50]="selectedFile().path !== file.path"
                    >
                      <td class="px-5 py-2.5">
                        <div class="flex items-center gap-2.5">
                          <mat-icon class="!text-[18px] !w-[18px] !h-[18px] shrink-0 text-slate-400">
                            {{ file.type === 'Markdown' ? 'article' : 'code' }}
                          </mat-icon>
                          <div class="min-w-0">
                            <div class="truncate font-mono text-xs font-medium text-slate-900">
                              {{ file.path }}
                            </div>
                            <div class="truncate text-xs text-slate-500">
                              {{ file.summary }}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td class="px-4 py-2.5 text-xs whitespace-nowrap text-slate-600">
                        {{ file.type }}
                      </td>
                      <td class="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-slate-600">
                        {{ file.lines }}
                      </td>
                      <td class="px-5 py-2.5 text-right font-mono text-xs tabular-nums text-slate-600">
                        {{ formatBytes(file.sizeBytes) }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>

        <!-- Selected File Preview -->
        <section class="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white xl:col-span-5">
          <div class="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-5 py-3">
            <div class="flex items-center gap-2 text-xs">
              <span class="font-mono font-medium text-slate-900">{{ selectedFile().path }}</span>
              <span aria-hidden="true" class="text-slate-300">·</span>
              <span class="text-slate-500">{{ selectedFile().type }}</span>
            </div>
            <span class="font-mono text-xs tabular-nums text-slate-500">
              {{ formatBytes(selectedFile().sizeBytes) }}
            </span>
          </div>

          <div class="flex-1 bg-slate-950 p-5">
            <pre class="overflow-x-auto font-mono text-xs leading-6 text-slate-100"><code>{{ selectedFile().content }}</code></pre>
          </div>
        </section>
      </div>
    </div>
  `,
})
export class FileExplorer {
  readonly liveReadme = input.required<string>();

  readonly searchControl = new FormControl<string>('', { nonNullable: true });
  readonly searchQuery = signal('');
  readonly selectedPath = signal('README.md');

  readonly allFiles = computed<RepoFile[]>(() => {
    const readmeContent = this.liveReadme();
    const readmeLines = readmeContent.length === 0 ? 0 : readmeContent.split('\n').length;
    const readmeBytes = new TextEncoder().encode(readmeContent).length;

    return REPOSITORY_FILES.map((file) =>
      file.path === 'README.md'
        ? {
            ...file,
            content: readmeContent,
            lines: readmeLines,
            sizeBytes: readmeBytes,
          }
        : file
    );
  });

  readonly filteredFiles = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const files = this.allFiles();
    if (!q) {
      return files;
    }
    return files.filter(
      (file) =>
        file.path.toLowerCase().includes(q) ||
        file.summary.toLowerCase().includes(q) ||
        file.type.toLowerCase().includes(q)
    );
  });

  readonly selectedFile = computed<RepoFile>(() => {
    const files = this.allFiles();
    return files.find((f) => f.path === this.selectedPath()) ?? files[0];
  });

  onSearchInput(): void {
    this.searchQuery.set(this.searchControl.value);
  }

  clearSearch(): void {
    this.searchControl.setValue('');
    this.searchQuery.set('');
  }

  selectFile(path: string): void {
    this.selectedPath.set(path);
  }

  formatBytes(bytes: number): string {
    if (bytes < 1024) {
      return `${bytes} B`;
    }
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
}
