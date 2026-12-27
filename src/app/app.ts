import { Component, HostListener, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { Footer } from './shared/footer/footer';
import { Navbar } from './shared/navbar/navbar';
import { ThemeService } from './core/services/theme.service';

/** Provides the persistent application shell and routed page outlet. */
@Component({
  standalone: true,
  imports: [
    RouterOutlet,
    Navbar,
    Footer,
  ],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly theme = inject(ThemeService);
  readonly movementStatus = signal('');
  readonly movementFailed = signal(false);
  private movementStatusTimer: number | undefined;

  @HostListener('mousemove', ['$event'])
  onMouseMove(event: MouseEvent): void {
    const isValidMovement =
      Number.isFinite(event.clientX) && Number.isFinite(event.clientY);

    this.movementFailed.set(!isValidMovement);
    this.movementStatus.set(
      isValidMovement ? 'Move succeeded' : 'Move error',
    );

    if (this.movementStatusTimer !== undefined) {
      window.clearTimeout(this.movementStatusTimer);
    }

    this.movementStatusTimer = window.setTimeout(() => {
      this.movementStatus.set('');
      this.movementStatusTimer = undefined;
    }, 1200);
  }
}
