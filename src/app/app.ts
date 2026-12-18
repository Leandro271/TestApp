import {
  ChangeDetectionStrategy,
  Component,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { ReadmeStudio } from './components/readme-studio';
import { FileExplorer } from './components/file-explorer';
import { TestBench } from './components/test-bench';
import { CounterApp } from './components/counter-app';
import { DEFAULT_README_CONTENT } from './data/repository-content';

type WorkspaceView = 'counter' | 'readme' | 'files' | 'test';

interface NavItem {
  id: WorkspaceView;
  label: string;
  icon: string;
}

@Component({
  selector: 'app-root',
  imports: [MatIconModule, CounterApp, ReadmeStudio, FileExplorer, TestBench],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly platformId = inject(PLATFORM_ID);

  readonly navItems: readonly NavItem[] = [
    { id: 'counter', label: 'Zähler', icon: 'exposure_plus_1' },
    { id: 'readme', label: 'README.md', icon: 'description' },
    { id: 'files', label: 'Dateistruktur', icon: 'folder_open' },
    { id: 'test', label: 'Checkliste', icon: 'checklist' },
  ];

  readonly activeView = signal<WorkspaceView>('counter');
  readonly mobileNavOpen = signal(false);
  readonly readmeContent = signal<string>(DEFAULT_README_CONTENT);
  readonly downloadNotice = signal(false);

  readonly currentBreadcrumb = computed(() => {
    const view = this.activeView();
    if (view === 'counter') {
      return 'Zähler';
    }
    if (view === 'files') {
      return 'Dateistruktur';
    }
    if (view === 'test') {
      return 'Checkliste';
    }
    return 'README.md';
  });

  readonly readmeByteSize = computed(() => {
    return new TextEncoder().encode(this.readmeContent()).length;
  });

  selectView(view: WorkspaceView): void {
    this.activeView.set(view);
    this.mobileNavOpen.set(false);
  }

  toggleMobileNav(): void {
    this.mobileNavOpen.update((open) => !open);
  }

  updateReadme(nextContent: string): void {
    this.readmeContent.set(nextContent);
  }

  downloadReadme(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const blob = new Blob([this.readmeContent()], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'README.md';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    this.downloadNotice.set(true);
    setTimeout(() => this.downloadNotice.set(false), 2000);
  }
}
