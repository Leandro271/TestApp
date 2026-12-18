import {
  ChangeDetectionStrategy,
  Component,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ChecklistItem, INITIAL_CHECKLIST } from '../data/repository-content';

type ChecklistFilter = 'all' | 'open' | 'done';

const STORAGE_KEY = 'repostart_test_checklist_v1';

@Component({
  selector: 'app-test-bench',
  imports: [ReactiveFormsModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight text-slate-900">
          Interaktiver Test
        </h1>
        <p class="mt-1 text-sm text-slate-600">
          Überprüfe State-Management, Formularverarbeitung und lokale Speicherung direkt in der laufenden Test-App.
        </p>
      </div>

      <div class="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <!-- Repository Checklist -->
        <section class="overflow-hidden rounded-xl border border-slate-200 bg-white xl:col-span-8">
          <div class="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 class="text-sm font-semibold text-slate-900">Repository-Checkliste</h2>
              <p class="mt-0.5 text-xs text-slate-500 tabular-nums">
                {{ doneCount() }} von {{ items().length }} Punkten erledigt
              </p>
            </div>

            <div class="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-1">
              <button
                type="button"
                (click)="setFilter('all')"
                class="rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
                [class.bg-white]="filter() === 'all'"
                [class.text-slate-900]="filter() === 'all'"
                [class.shadow-xs]="filter() === 'all'"
                [class.text-slate-600]="filter() !== 'all'"
              >
                Alle
              </button>
              <button
                type="button"
                (click)="setFilter('open')"
                class="rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
                [class.bg-white]="filter() === 'open'"
                [class.text-slate-900]="filter() === 'open'"
                [class.shadow-xs]="filter() === 'open'"
                [class.text-slate-600]="filter() !== 'open'"
              >
                Offen
              </button>
              <button
                type="button"
                (click)="setFilter('done')"
                class="rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
                [class.bg-white]="filter() === 'done'"
                [class.text-slate-900]="filter() === 'done'"
                [class.shadow-xs]="filter() === 'done'"
                [class.text-slate-600]="filter() !== 'done'"
              >
                Erledigt
              </button>
            </div>
          </div>

          <!-- Add Task Form -->
          <form
            [formGroup]="taskForm"
            (ngSubmit)="addTask()"
            class="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/50 px-5 py-3.5 sm:flex-row"
          >
            <input
              type="text"
              formControlName="title"
              placeholder="Neuen Prüfpunkt hinzufügen..."
              aria-label="Neuen Prüfpunkt hinzufügen"
              class="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
            <select
              formControlName="category"
              aria-label="Kategorie"
              class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-900 focus:outline-none"
            >
              <option value="Repository">Repository</option>
              <option value="Dokumentation">Dokumentation</option>
              <option value="App">App</option>
            </select>
            <button
              type="submit"
              [disabled]="taskForm.invalid"
              class="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <mat-icon class="!text-[16px] !w-4 !h-4">add</mat-icon>
              <span>Hinzufügen</span>
            </button>
          </form>

          <!-- Task List -->
          @if (filteredItems().length === 0) {
            <div class="flex flex-col items-center justify-center px-6 py-12 text-center">
              <mat-icon class="!text-[30px] !w-8 !h-8 text-slate-300">task_alt</mat-icon>
              <p class="mt-2.5 text-sm font-medium text-slate-900">Keine Einträge in dieser Ansicht</p>
              <p class="mt-1 text-xs text-slate-500">
                Füge oben einen neuen Prüfpunkt hinzu oder wechsle den Filter.
              </p>
            </div>
          } @else {
            <ul class="divide-y divide-slate-100">
              @for (item of filteredItems(); track item.id) {
                <li class="flex items-center justify-between gap-4 px-5 py-3 transition-colors hover:bg-slate-50/80">
                  <button
                    type="button"
                    (click)="toggleItem(item.id)"
                    class="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-slate-900"
                  >
                    <mat-icon
                      class="!text-[20px] !w-5 !h-5 shrink-0 transition-colors"
                      [class.text-emerald-600]="item.done"
                      [class.text-slate-300]="!item.done"
                    >
                      {{ item.done ? 'check_circle' : 'radio_button_unchecked' }}
                    </mat-icon>
                    <div class="min-w-0">
                      <div
                        class="truncate text-sm font-medium transition-colors"
                        [class.text-slate-400]="item.done"
                        [class.line-through]="item.done"
                        [class.text-slate-900]="!item.done"
                      >
                        {{ item.title }}
                      </div>
                      <div class="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                        <span>{{ item.category }}</span>
                        <span aria-hidden="true">·</span>
                        <span>{{ item.done ? 'Erledigt' : 'Offen' }}</span>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    (click)="removeItem(item.id)"
                    aria-label="Eintrag entfernen"
                    class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-slate-900"
                  >
                    <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">delete_outline</mat-icon>
                  </button>
                </li>
              }
            </ul>
          }
        </section>

        <!-- Signal Counter Verification -->
        <section class="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 xl:col-span-4">
          <div>
            <h2 class="text-sm font-semibold text-slate-900">Zustands-Test</h2>
            <p class="mt-1 text-xs text-slate-500">
              Prüft reaktive Angular-Signals und sofortige DOM-Aktualisierung ohne Zonen-Overhead.
            </p>

            <div class="mt-6 border-y border-slate-100 py-8 text-center">
              <div class="text-xs font-medium text-slate-500">Aktueller Zählerstand</div>
              <div class="mt-2 font-mono text-5xl font-semibold tracking-tight tabular-nums text-slate-900">
                {{ counter() }}
              </div>
              <div class="mt-2 text-xs text-slate-500 tabular-nums">
                Gesamte Klicks: {{ clickCount() }}
              </div>
            </div>

            <div class="mt-6 flex items-center justify-center gap-2">
              <button
                type="button"
                (click)="decrement()"
                class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50 hover:text-slate-900"
              >
                <mat-icon class="!text-[16px] !w-4 !h-4">remove</mat-icon>
                <span>Minus 1</span>
              </button>
              <button
                type="button"
                (click)="increment()"
                class="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-slate-800"
              >
                <mat-icon class="!text-[16px] !w-4 !h-4">add</mat-icon>
                <span>Plus 1</span>
              </button>
            </div>
          </div>

          <div class="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
            <span class="text-xs text-slate-500">Lokal im Browser gespeichert</span>
            <button
              type="button"
              (click)="resetCounter()"
              class="inline-flex items-center gap-1 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:text-slate-900"
            >
              <mat-icon class="!text-[16px] !w-4 !h-4">refresh</mat-icon>
              <span>Zurücksetzen</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  `,
})
export class TestBench {
  private readonly platformId = inject(PLATFORM_ID);

  readonly items = signal<ChecklistItem[]>(this.loadChecklist());
  readonly filter = signal<ChecklistFilter>('all');
  readonly counter = signal(0);
  readonly clickCount = signal(0);

  readonly taskForm = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2)],
    }),
    category: new FormControl<'Repository' | 'App' | 'Dokumentation'>('Repository', {
      nonNullable: true,
    }),
  });

  readonly doneCount = computed(
    () => this.items().filter((item) => item.done).length
  );

  readonly filteredItems = computed(() => {
    const mode = this.filter();
    const list = this.items();
    if (mode === 'open') {
      return list.filter((item) => !item.done);
    }
    if (mode === 'done') {
      return list.filter((item) => item.done);
    }
    return list;
  });

  constructor() {
    effect(() => {
      const current = this.items();
      if (isPlatformBrowser(this.platformId)) {
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
        } catch {
          // Ignore storage quota errors
        }
      }
    });
  }

  private loadChecklist(): ChecklistItem[] {
    if (!isPlatformBrowser(this.platformId)) {
      return INITIAL_CHECKLIST;
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return INITIAL_CHECKLIST;
      }
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as ChecklistItem[];
      }
      return INITIAL_CHECKLIST;
    } catch {
      return INITIAL_CHECKLIST;
    }
  }

  setFilter(next: ChecklistFilter): void {
    this.filter.set(next);
  }

  addTask(): void {
    const title = this.taskForm.controls.title.value.trim();
    if (!title) {
      return;
    }
    const category = this.taskForm.controls.category.value;
    const nextItem: ChecklistItem = {
      id: `chk-${Date.now()}`,
      title,
      category,
      done: false,
    };
    this.items.update((list) => [nextItem, ...list]);
    this.taskForm.controls.title.setValue('');
  }

  toggleItem(id: string): void {
    this.items.update((list) =>
      list.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      )
    );
  }

  removeItem(id: string): void {
    this.items.update((list) => list.filter((item) => item.id !== id));
  }

  increment(): void {
    this.counter.update((v) => v + 1);
    this.clickCount.update((v) => v + 1);
  }

  decrement(): void {
    this.counter.update((v) => v - 1);
    this.clickCount.update((v) => v + 1);
  }

  resetCounter(): void {
    this.counter.set(0);
    this.clickCount.set(0);
  }
}
