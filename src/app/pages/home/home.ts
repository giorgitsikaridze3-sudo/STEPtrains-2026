import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';

import { ApiService } from '../../core/services/api.service';
import { Station } from '../../models/api.models';
import { ThemeService } from '../../core/services/theme.service';

/** Displays the hero search and loads real station names for route selection. */
@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class HomePage {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private readonly themeService = inject(ThemeService);

  readonly stations = signal<Station[]>([]);

  readonly form = this.formBuilder.nonNullable.group({
    from: [''],
    to: [''],
  });

  constructor() {
    this.api.getStations().subscribe({
      next: (stations) => this.stations.set(stations),
    });
  }

  search(): void {
    this.router.navigate(['/trains'], {
      queryParams: {
        origin: this.form.value.from || null,
        destination: this.form.value.to || null,
      },
    });
  }

  toggleTheme(): void {
    this.themeService.toggle();
  }

  get darkMode(): boolean {
    return this.themeService.darkMode();
  }
}