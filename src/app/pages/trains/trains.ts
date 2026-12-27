import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';

import { ApiService } from '../../core/services/api.service';
import {
  PagedResult,
  Station,
  Train,
} from '../../models/api.models';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './trains.html',
  styleUrl: './trains.css',
})
export class TrainsPage {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly formBuilder = inject(FormBuilder);

  readonly stations = signal<Station[]>([]);
  readonly destinationStations = signal<Station[]>([]);
  readonly trains = signal<Train[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly totalCount = signal(0);

  readonly searchForm = this.formBuilder.nonNullable.group({
    query: '',
  });

  readonly filterForm = this.formBuilder.nonNullable.group({
    origin: '',
    destination: '',
  });

  constructor() {
    this.api.getStations().subscribe({
      next: (stations) => {
        this.stations.set(stations);
        this.destinationStations.set(stations);

        const origin = this.filterForm.value.origin;

        if (origin) {
          this.loadDestinationStations(origin);
        }
      },
      error: () => {
        this.error.set('Could not load station data');
        this.loading.set(false);
      },
    });

    this.route.queryParamMap.subscribe((parameters) => {
      const origin = parameters.get('origin') || '';
      const destination = parameters.get('destination') || '';

      this.filterForm.patchValue(
        { origin, destination },
        { emitEvent: false },
      );

      this.loadDestinationStations(origin);
      this.load(1);
    });
  }

  load(page = 1): void {
    this.loading.set(true);
    this.error.set('');

    const filter = this.filterForm.value;
    const request = filter.origin || filter.destination
      ? this.api.filterTrains(
          filter.origin || undefined,
          filter.destination || undefined,
          12,
          page,
        )
      : this.api.getTrains(12, page);

    request.subscribe({
      next: (result) => this.apply(result),
      error: () => {
        this.error.set('Could not load trains');
        this.loading.set(false);
      },
    });
  }

  search(): void {
    const query = this.searchForm.value.query?.trim();

    if (!query) {
      this.load(1);
      return;
    }

    this.loading.set(true);
    this.error.set('');

    this.api.searchTrains(query, 12, 1).subscribe({
      next: (result) => this.apply(result),
      error: () => {
        this.error.set('Could not search trains');
        this.loading.set(false);
      },
    });
  }

  originChanged(): void {
    const origin = this.filterForm.value.origin || '';

    this.filterForm.patchValue(
      { destination: '' },
      { emitEvent: false },
    );

    this.loadDestinationStations(origin);
  }

  clear(): void {
    this.searchForm.reset();
    this.filterForm.reset();
    this.destinationStations.set(this.stations());
    this.load(1);
  }

  goToPage(page: number): void {
    if (
      page < 1
      || page > this.totalPages()
      || page === this.currentPage()
    ) {
      return;
    }

    this.load(page);
  }

  trackById(_index: number, train: Train): number {
    return train.id;
  }

  private apply(result: PagedResult<Train>): void {
    this.trains.set(result.items);
    this.currentPage.set(result.currentPage || 1);
    this.totalPages.set(result.totalPages || 1);
    this.totalCount.set(result.totalCount || result.items.length);
    this.loading.set(false);
  }

  private loadDestinationStations(origin: string): void {
    if (!origin) {
      this.destinationStations.set(this.stations());
      return;
    }

    const station = this.stations().find((item) => item.name === origin);

    if (!station) {
      return;
    }

    this.api.getStationsFrom(station.id).subscribe({
      next: (stations) => this.destinationStations.set(stations),
      error: () => {
        this.error.set('Could not load destination stations');
      },
    });
  }
}
