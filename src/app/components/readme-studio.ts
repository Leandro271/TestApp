import {
  ChangeDetectionStrategy,
  Component,
  PLATFORM_ID,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import {
  DEFAULT_README_CONTENT,
  DEFAULT_README_FIELDS,
  buildReadmeMarkdown,
  parseMarkdownToBlocks,
} from '../data/repository-content';

type EditorMode = 'split' | 'preview' | 'source';

@Component({
  selector: 'app-readme-studio',
  imports: [ReactiveFormsModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <!-- Header & Action Toolbar -->
      <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight text-slate-900">
            README.md
          </h1>
          <p class="mt-1 text-sm text-slate-600">
            Direkt im Projektstamm gespeichert und bereit für dein neues GitHub-Repository.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <!-- Mode Segmented Control -->
          <div
            class="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-1"
            role="tablist"
            aria-label="Ansichtsmodus"
          >
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="mode() === 'split'"
              (click)="setMode('split')"
              class="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-slate-900"
              [class.bg-white]="mode() === 'split'"
              [class.text-slate-900]="mode() === 'split'"
              [class.shadow-xs]="mode() === 'split'"
              [class.text-slate-600]="mode() !== 'split'"
              [class.hover:text-slate-900]="mode() !== 'split'"
            >
              <mat-icon class="!text-[16px] !w-4 !h-4">vertical_split</mat-icon>
              <span>Geteilt</span>
            </button>
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="mode() === 'preview'"
              (click)="setMode('preview')"
              class="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-slate-900"
              [class.bg-white]="mode() === 'preview'"
              [class.text-slate-900]="mode() === 'preview'"
              [class.shadow-xs]="mode() === 'preview'"
              [class.text-slate-600]="mode() !== 'preview'"
              [class.hover:text-slate-900]="mode() !== 'preview'"
            >
              <mat-icon class="!text-[16px] !w-4 !h-4">visibility</mat-icon>
              <span>Vorschau</span>
            </button>
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="mode() === 'source'"
              (click)="setMode('source')"
              class="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-slate-900"
              [class.bg-white]="mode() === 'source'"
              [class.text-slate-900]="mode() === 'source'"
              [class.shadow-xs]="mode() === 'source'"
              [class.text-slate-600]="mode() !== 'source'"
              [class.hover:text-slate-900]="mode() !== 'source'"
            >
              <mat-icon class="!text-[16px] !w-4 !h-4">code</mat-icon>
              <span>Quelltext</span>
            </button>
          </div>

          <button
            type="button"
            (click)="copyMarkdown()"
            class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-slate-900"
          >
            <mat-icon class="!text-[16px] !w-4 !h-4">
              {{ copied() ? 'check' : 'content_copy' }}
            </mat-icon>
            <span>{{ copied() ? 'Kopiert' : 'Kopieren' }}</span>
          </button>

          <button
            type="button"
            (click)="resetDefaults()"
            class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-slate-900"
          >
            <mat-icon class="!text-[16px] !w-4 !h-4">restart_alt</mat-icon>
            <span>Zurücksetzen</span>
          </button>
        </div>
      </div>

      <!-- Quick Metadata Generator Bar -->
      <section class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 class="text-sm font-semibold text-slate-900">
              Repository-Angaben anpassen
            </h2>
            <p class="text-xs text-slate-500">
              Ändere Name, Beschreibung oder Lizenz und aktualisiere die README-Vorlage mit einem Klick.
            </p>
          </div>
          <button
            type="button"
            (click)="applyGeneratorFields()"
            class="inline-flex items-center gap-1.5 self-start rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-slate-900 sm:self-auto"
          >
            <mat-icon class="!text-[16px] !w-4 !h-4">sync</mat-icon>
            <span>Vorlage aktualisieren</span>
          </button>
        </div>

        <form
          [formGroup]="metaForm"
          class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4"
        >
          <label class="block">
            <span class="mb-1.5 block text-xs font-medium text-slate-700">Repository-Name</span>
            <input
              type="text"
              formControlName="repoName"
              placeholder="mein-test-repo"
              class="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 font-mono text-xs text-slate-900 transition-colors focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </label>

          <label class="block">
            <span class="mb-1.5 block text-xs font-medium text-slate-700">Projekttitel</span>
            <input
              type="text"
              formControlName="title"
              placeholder="RepoStart – Test-App"
              class="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-900 transition-colors focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </label>

          <label class="block">
            <span class="mb-1.5 block text-xs font-medium text-slate-700">Autor</span>
            <input
              type="text"
              formControlName="author"
              placeholder="Dein Name"
              class="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-900 transition-colors focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </label>

          <label class="block">
            <span class="mb-1.5 block text-xs font-medium text-slate-700">Lizenz</span>
            <select
              formControlName="license"
              class="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-900 transition-colors focus:border-slate-900 focus:bg-white focus:outline-none"
            >
              <option value="MIT">MIT</option>
              <option value="Apache-2.0">Apache-2.0</option>
              <option value="GPL-3.0">GPL-3.0</option>
              <option value="ISC">ISC</option>
            </select>
          </label>

          <label class="block md:col-span-2 xl:col-span-4">
            <span class="mb-1.5 block text-xs font-medium text-slate-700">Kurzbeschreibung</span>
            <input
              type="text"
              formControlName="description"
              placeholder="Kurze Beschreibung deiner Test-App"
              class="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-900 transition-colors focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </label>
        </form>
      </section>

      <!-- Workspace Surface: Source + Rendered Preview -->
      <section class="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <!-- File Meta Strip (zero pills, clean inline metadata) -->
        <div class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-50/70 px-5 py-3">
          <div class="flex items-center gap-2 text-xs text-slate-600">
            <mat-icon class="!text-[16px] !w-4 !h-4 text-slate-500">description</mat-icon>
            <span class="font-mono font-medium text-slate-900">README.md</span>
            <span aria-hidden="true" class="text-slate-300">·</span>
            <span class="tabular-nums">{{ lineCount() }} Zeilen</span>
            <span aria-hidden="true" class="text-slate-300">·</span>
            <span class="tabular-nums">{{ wordCount() }} Wörter</span>
            <span aria-hidden="true" class="text-slate-300">·</span>
            <span class="tabular-nums">{{ byteCount() }} Bytes</span>
          </div>

          <button
            type="button"
            (click)="downloadRequested.emit()"
            class="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-slate-900"
          >
            <mat-icon class="!text-[16px] !w-4 !h-4">download</mat-icon>
            <span>Als Datei speichern</span>
          </button>
        </div>

        <!-- Split / Single Content Panes -->
        <div
          class="grid divide-y divide-slate-200 lg:divide-y-0"
          [class.lg:grid-cols-2]="mode() === 'split'"
          [class.lg:divide-x]="mode() === 'split'"
          [class.grid-cols-1]="mode() !== 'split'"
        >
          @if (mode() === 'split' || mode() === 'source') {
            <div class="flex flex-col bg-slate-50/30">
              <div class="border-b border-slate-100 px-5 py-2.5 text-xs font-medium text-slate-500">
                Markdown-Quelltext
              </div>
              <textarea
                [formControl]="markdownControl"
                (input)="onTextareaInput()"
                aria-label="README.md Markdown Quelltext"
                spellcheck="false"
                rows="22"
                class="min-h-[460px] w-full flex-1 resize-y bg-transparent p-5 font-mono text-[13px] leading-6 text-slate-800 focus:outline-none"
              ></textarea>
            </div>
          }

          @if (mode() === 'split' || mode() === 'preview') {
            <div class="flex flex-col bg-white">
              <div class="border-b border-slate-100 px-5 py-2.5 text-xs font-medium text-slate-500">
                GitHub-Vorschau
              </div>
              <article class="min-h-[460px] space-y-4 p-6 text-[15px] leading-relaxed text-slate-700">
                @for (block of parsedBlocks(); track $index) {
                  @switch (block.kind) {
                    @case ('h1') {
                      <h1 class="border-b border-slate-200 pb-2.5 text-2xl font-bold tracking-tight text-slate-900">
                        @for (token of block.tokens ?? []; track $index) {
                          @switch (token.kind) {
                            @case ('bold') {
                              <strong class="font-semibold text-slate-900">{{ token.text }}</strong>
                            }
                            @case ('code') {
                              <code class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.85em] text-slate-900">{{ token.text }}</code>
                            }
                            @default {
                              <span>{{ token.text }}</span>
                            }
                          }
                        }
                      </h1>
                    }
                    @case ('h2') {
                      <h2 class="border-b border-slate-100 pt-2 pb-1.5 text-lg font-semibold tracking-tight text-slate-900">
                        @for (token of block.tokens ?? []; track $index) {
                          @switch (token.kind) {
                            @case ('bold') {
                              <strong class="font-semibold text-slate-900">{{ token.text }}</strong>
                            }
                            @case ('code') {
                              <code class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.85em] text-slate-900">{{ token.text }}</code>
                            }
                            @default {
                              <span>{{ token.text }}</span>
                            }
                          }
                        }
                      </h2>
                    }
                    @case ('h3') {
                      <h3 class="pt-1 text-base font-semibold text-slate-900">
                        @for (token of block.tokens ?? []; track $index) {
                          <span>{{ token.text }}</span>
                        }
                      </h3>
                    }
                    @case ('paragraph') {
                      <p class="text-[15px] leading-7 text-slate-700">
                        @for (token of block.tokens ?? []; track $index) {
                          @switch (token.kind) {
                            @case ('bold') {
                              <strong class="font-semibold text-slate-900">{{ token.text }}</strong>
                            }
                            @case ('code') {
                              <code class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[13px] text-slate-900">{{ token.text }}</code>
                            }
                            @default {
                              <span>{{ token.text }}</span>
                            }
                          }
                        }
                      </p>
                    }
                    @case ('list') {
                      <ul class="list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-slate-700">
                        @for (item of block.items ?? []; track $index) {
                          <li>
                            @for (token of item; track $index) {
                              @switch (token.kind) {
                                @case ('bold') {
                                  <strong class="font-semibold text-slate-900">{{ token.text }}</strong>
                                }
                                @case ('code') {
                                  <code class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[13px] text-slate-900">{{ token.text }}</code>
                                }
                                @default {
                                  <span>{{ token.text }}</span>
                                }
                              }
                            }
                          </li>
                        }
                      </ul>
                    }
                    @case ('code') {
                      <pre class="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-[13px] leading-6 text-slate-100"><code>{{ block.code }}</code></pre>
                    }
                  }
                }
              </article>
            </div>
          }
        </div>
      </section>
    </div>
  `,
})
export class ReadmeStudio {
  private readonly platformId = inject(PLATFORM_ID);

  readonly content = input.required<string>();
  readonly contentChange = output<string>();
  readonly downloadRequested = output<void>();

  readonly mode = signal<EditorMode>('split');
  readonly copied = signal(false);

  readonly markdownControl = new FormControl<string>(DEFAULT_README_CONTENT, {
    nonNullable: true,
  });

  readonly metaForm = new FormGroup({
    repoName: new FormControl(DEFAULT_README_FIELDS.repoName, { nonNullable: true }),
    title: new FormControl(DEFAULT_README_FIELDS.title, { nonNullable: true }),
    description: new FormControl(DEFAULT_README_FIELDS.description, { nonNullable: true }),
    author: new FormControl(DEFAULT_README_FIELDS.author, { nonNullable: true }),
    license: new FormControl(DEFAULT_README_FIELDS.license, { nonNullable: true }),
  });

  readonly parsedBlocks = computed(() => parseMarkdownToBlocks(this.content()));

  readonly lineCount = computed(() => {
    const value = this.content();
    return value.length === 0 ? 0 : value.split('\n').length;
  });

  readonly wordCount = computed(() => {
    const trimmed = this.content().trim();
    if (!trimmed) {
      return 0;
    }
    return trimmed.split(/\s+/).length;
  });

  readonly byteCount = computed(() => {
    return new TextEncoder().encode(this.content()).length;
  });

  setMode(nextMode: EditorMode): void {
    this.mode.set(nextMode);
  }

  onTextareaInput(): void {
    this.contentChange.emit(this.markdownControl.value);
  }

  applyGeneratorFields(): void {
    const raw = this.metaForm.getRawValue();
    const generated = buildReadmeMarkdown(raw);
    this.markdownControl.setValue(generated);
    this.contentChange.emit(generated);
  }

  resetDefaults(): void {
    this.metaForm.setValue({
      repoName: DEFAULT_README_FIELDS.repoName,
      title: DEFAULT_README_FIELDS.title,
      description: DEFAULT_README_FIELDS.description,
      author: DEFAULT_README_FIELDS.author,
      license: DEFAULT_README_FIELDS.license,
    });
    this.markdownControl.setValue(DEFAULT_README_CONTENT);
    this.contentChange.emit(DEFAULT_README_CONTENT);
  }

  async copyMarkdown(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    try {
      await navigator.clipboard.writeText(this.content());
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    } catch {
      this.copied.set(false);
    }
  }
}
