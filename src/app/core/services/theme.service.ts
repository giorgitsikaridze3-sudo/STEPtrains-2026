import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly storageKey = 'step-trains-theme';
  readonly darkMode = signal(false);

  constructor() {
    const savedTheme = this.document.defaultView?.localStorage.getItem(this.storageKey);
    this.setDarkMode(savedTheme === 'dark', false);
  }

  toggle(): void {
    this.setDarkMode(!this.darkMode());
  }

  private setDarkMode(enabled: boolean, persist = true): void {
    this.darkMode.set(enabled);
    this.document.documentElement.dataset['theme'] = enabled ? 'dark' : 'light';

    if (persist) {
      this.document.defaultView?.localStorage.setItem(
        this.storageKey,
        enabled ? 'dark' : 'light',
      );
    }
  }
}
