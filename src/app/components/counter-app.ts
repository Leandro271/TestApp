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
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

interface CounterHistoryEntry {
  id: string;
  time: string;
  label: string;
  delta: number;
  result: number;
}

interface PersistedCounterState {
  value: number;
  step: number;
  target: number | null;
  totalClicks: number;
  history: CounterHistoryEntry[];
}

const COUNTER_STORAGE_KEY = 'repostart_counter_app_v1';

@Component({
  selector: 'app-counter',
  imports: [ReactiveFormsModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown)': 'handleKeydown($event)',
  },
  template: `
    <div class="space-y-6">
      <!-- Page Title -->
      <div class="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight text-slate-900">
            Zähler
          </h1>
          <p class="mt-1 text-sm text-slate-600">
            Einfache Zähler-App mit wählbarer Schrittweite, optionalem Zielwert und lokalem Verlauf.
          </p>
        </div>

        <div class="flex items-center gap-2 text-xs text-slate-500">
          <span class="tabular-nums">{{ totalClicks() }} Klicks</span>
          <span aria-hidden="true">·</span>
          <span>Lokal gespeichert</span>
        </div>
      </div>

      <!-- Main 2-Column Workspace -->
      <div class="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <!-- Focal Counter Surface -->
        <section class="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 sm:p-8 xl:col-span-8">
          <div class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div class="flex items-center gap-2 text-xs text-slate-500">
              <span>Schrittweite</span>
              <span aria-hidden="true">·</span>
              <span class="font-mono font-medium tabular-nums text-slate-900">±{{ step() }}</span>
            </div>

            <!-- Step Size Segmented Control -->
            <div
              class="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-1"
              role="group"
              aria-label="Schrittweite wählen"
            >
              @for (preset of stepPresets; track preset) {
                <button
                  type="button"
                  (click)="setStep(preset)"
                  class="rounded-md px-3 py-1 font-mono text-xs font-medium tabular-nums whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-slate-900"
                  [class.bg-white]="step() === preset"
                  [class.text-slate-900]="step() === preset"
                  [class.shadow-xs]="step() === preset"
                  [class.text-slate-600]="step() !== preset"
                  [class.hover:text-slate-900]="step() !== preset"
                >
                  {{ preset }}
                </button>
              }
            </div>
          </div>

          <!-- Primary Counter Readout -->
          <div class="py-10 text-center sm:py-14">
            <div
              class="font-mono text-7xl font-semibold tracking-tight tabular-nums text-slate-900 sm:text-8xl"
              aria-live="polite"
            >
              {{ count() }}
            </div>

            @if (target() !== null) {
              <div class="mx-auto mt-6 max-w-md space-y-2">
                <div class="flex items-center justify-between text-xs">
                  <span class="text-slate-500 tabular-nums">
                    Zielwert: {{ target() }}
                  </span>
                  @if (goalReached()) {
                    <span class="inline-flex items-center gap-1 font-medium text-emerald-700">
                      <mat-icon class="!text-[15px] !w-[15px] !h-[15px]">check_circle</mat-icon>
                      <span>Ziel erreicht</span>
                    </span>
                  } @else {
                    <span class="font-mono tabular-nums text-slate-600">
                      {{ progressPercent() }}%
                    </span>
                  }
                </div>
                <div class="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    class="h-full rounded-full transition-transform duration-200 origin-left"
                    [class.bg-emerald-600]="goalReached()"
                    [class.bg-slate-900]="!goalReached()"
                    [style.transform]="'scaleX(' + progressFraction() + ')'"
                  ></div>
                </div>
              </div>
            }
          </div>

          <!-- Primary Action Controls -->
          <div class="flex flex-wrap items-center justify-center gap-3 border-t border-slate-100 pt-6">
            <button
              type="button"
              (click)="decrement()"
              class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-slate-50 hover:border-slate-300 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-slate-900"
            >
              <mat-icon class="!text-[20px] !w-5 !h-5">remove</mat-icon>
              <span class="tabular-nums">Minus {{ step() }}</span>
            </button>

            <button
              type="button"
              (click)="increment()"
              class="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-slate-800 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-slate-900"
            >
              <mat-icon class="!text-[20px] !w-5 !h-5">add</mat-icon>
              <span class="tabular-nums">Plus {{ step() }}</span>
            </button>

            <button
              type="button"
              (click)="reset()"
              [disabled]="count() === 0"
              class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-slate-900"
            >
              <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">restart_alt</mat-icon>
              <span>Zurücksetzen</span>
            </button>
          </div>

          <div class="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-400">
            <span>Tastatur: + oder Pfeil hoch zum Erhöhen</span>
            <span aria-hidden="true">·</span>
            <span>− oder Pfeil runter zum Verringern</span>
            <span aria-hidden="true">·</span>
            <span>R zum Zurücksetzen</span>
          </div>
        </section>

        <!-- Right Column: Goal Setting & History -->
        <div class="flex flex-col gap-6 xl:col-span-4">
          <!-- Optional Goal Input -->
          <section class="rounded-xl border border-slate-200 bg-white p-5">
            <h2 class="text-sm font-semibold text-slate-900">Zielwert festlegen</h2>
            <p class="mt-1 text-xs text-slate-500">
              Optionales Ziel für eine Fortschrittsanzeige im Zähler.
            </p>

            <div class="mt-4 flex items-center gap-2">
              <input
                type="number"
                min="1"
                [formControl]="targetControl"
                (keydown.enter)="applyTarget()"
                placeholder="z. B. 25"
                aria-label="Zielwert"
                class="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 transition-colors focus:border-slate-900 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                (click)="applyTarget()"
                class="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-slate-900"
              >
                <mat-icon class="!text-[16px] !w-4 !h-4">flag</mat-icon>
                <span>Setzen</span>
              </button>
              @if (target() !== null) {
                <button
                  type="button"
                  (click)="clearTarget()"
                  aria-label="Zielwert entfernen"
                  class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900"
                >
                  <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">close</mat-icon>
                </button>
              }
            </div>
          </section>

          <!-- Recent History -->
          <section class="flex flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div class="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h2 class="text-sm font-semibold text-slate-900">Verlauf</h2>
              @if (history().length > 0) {
                <button
                  type="button"
                  (click)="clearHistory()"
                  class="inline-flex items-center gap-1 text-xs font-medium text-slate-500 whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
                >
                  <mat-icon class="!text-[15px] !w-[15px] !h-[15px]">delete_sweep</mat-icon>
                  <span>Leeren</span>
                </button>
              }
            </div>

            @if (history().length === 0) {
              <div class="flex flex-1 flex-col items-center justify-center px-5 py-10 text-center">
                <mat-icon class="!text-[28px] !w-7 !h-7 text-slate-300">history</mat-icon>
                <p class="mt-2 text-xs font-medium text-slate-700">Noch keine Änderungen</p>
                <p class="mt-1 text-xs text-slate-500">
                  Jede Erhöhung oder Verringerung wird hier protokolliert.
                </p>
              </div>
            } @else {
              <ul class="divide-y divide-slate-100">
                @for (entry of history(); track entry.id) {
                  <li class="flex items-center justify-between px-5 py-2.5 text-xs">
                    <div class="flex items-center gap-2.5">
                      <span class="font-mono tabular-nums text-slate-400">
                        {{ entry.time }}
                      </span>
                      <span
                        class="font-mono font-medium tabular-nums"
                        [class.text-emerald-700]="entry.delta > 0"
                        [class.text-rose-700]="entry.delta < 0"
                        [class.text-slate-600]="entry.delta === 0"
                      >
                        {{ entry.label }}
                      </span>
                    </div>
                    <span class="font-mono font-medium tabular-nums text-slate-900">
                      = {{ entry.result }}
                    </span>
                  </li>
                }
              </ul>
            }
          </section>
        </div>
      </div>
    </div>
  `,
})
export class CounterApp {
  private readonly platformId = inject(PLATFORM_ID);

  readonly stepPresets = [1, 5, 10, 25] as const;

  private readonly initialState = this.loadState();

  readonly count = signal<number>(this.initialState.value);
  readonly step = signal<number>(this.initialState.step);
  readonly target = signal<number | null>(this.initialState.target);
  readonly totalClicks = signal<number>(this.initialState.totalClicks);
  readonly history = signal<CounterHistoryEntry[]>(this.initialState.history);

  readonly targetControl = new FormControl<string>(
    this.initialState.target !== null ? String(this.initialState.target) : '',
    { nonNullable: true }
  );

  readonly goalReached = computed(() => {
    const goal = this.target();
    return goal !== null && goal > 0 && this.count() >= goal;
  });

  readonly progressFraction = computed(() => {
    const goal = this.target();
    if (goal === null || goal <= 0) {
      return 0;
    }
    const ratio = this.count() / goal;
    return Math.max(0, Math.min(1, ratio));
  });

  readonly progressPercent = computed(() => {
    return Math.round(this.progressFraction() * 100);
  });

  constructor() {
    effect(() => {
      const payload: PersistedCounterState = {
        value: this.count(),
        step: this.step(),
        target: this.target(),
        totalClicks: this.totalClicks(),
        history: this.history(),
      };
      if (isPlatformBrowser(this.platformId)) {
        try {
          window.localStorage.setItem(COUNTER_STORAGE_KEY, JSON.stringify(payload));
        } catch {
          // Ignore storage quota errors
        }
      }
    });
  }

  private loadState(): PersistedCounterState {
    const fallback: PersistedCounterState = {
      value: 0,
      step: 1,
      target: 10,
      totalClicks: 0,
      history: [],
    };
    if (!isPlatformBrowser(this.platformId)) {
      return fallback;
    }
    try {
      const raw = window.localStorage.getItem(COUNTER_STORAGE_KEY);
      if (!raw) {
        return fallback;
      }
      const parsed = JSON.parse(raw) as Partial<PersistedCounterState>;
      return {
        value: typeof parsed.value === 'number' ? parsed.value : 0,
        step: typeof parsed.step === 'number' && parsed.step > 0 ? parsed.step : 1,
        target: typeof parsed.target === 'number' && parsed.target > 0 ? parsed.target : null,
        totalClicks: typeof parsed.totalClicks === 'number' ? parsed.totalClicks : 0,
        history: Array.isArray(parsed.history) ? parsed.history.slice(0, 8) : [],
      };
    } catch {
      return fallback;
    }
  }

  setStep(nextStep: number): void {
    this.step.set(nextStep);
  }

  increment(): void {
    const delta = this.step();
    const nextValue = this.count() + delta;
    this.count.set(nextValue);
    this.totalClicks.update((n) => n + 1);
    this.recordHistory(`+${delta}`, delta, nextValue);
  }

  decrement(): void {
    const delta = this.step();
    const nextValue = this.count() - delta;
    this.count.set(nextValue);
    this.totalClicks.update((n) => n + 1);
    this.recordHistory(`-${delta}`, -delta, nextValue);
  }

  reset(): void {
    if (this.count() === 0) {
      return;
    }
    this.count.set(0);
    this.totalClicks.update((n) => n + 1);
    this.recordHistory('Reset', 0, 0);
  }

  applyTarget(): void {
    const parsed = Number.parseInt(this.targetControl.value.trim(), 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      this.target.set(parsed);
      this.targetControl.setValue(String(parsed));
    } else {
      this.target.set(null);
      this.targetControl.setValue('');
    }
  }

  clearTarget(): void {
    this.target.set(null);
    this.targetControl.setValue('');
  }

  clearHistory(): void {
    this.history.set([]);
  }

  handleKeydown(event: KeyboardEvent): void {
    const activeTag = (event.target as HTMLElement | null)?.tagName?.toLowerCase();
    if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') {
      return;
    }

    if (event.key === '+' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.increment();
    } else if (event.key === '-' || event.key === 'ArrowDown') {
      event.preventDefault();
      this.decrement();
    } else if (event.key === 'r' || event.key === 'R') {
      event.preventDefault();
      this.reset();
    }
  }

  private recordHistory(label: string, delta: number, result: number): void {
    const now = new Date();
    const time = now.toLocaleTimeString('de-DE', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const entry: CounterHistoryEntry = {
      id: `${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
      time,
      label,
      delta,
      result,
    };
    this.history.update((entries) => [entry, ...entries].slice(0, 8));
  }
}
