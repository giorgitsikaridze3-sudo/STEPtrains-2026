import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { Train } from '../../models/api.models';

type DetailTab = 'schedules' | 'coaches';

@Component({
  standalone: true,
  imports: [RouterLink],
  templateUrl: './train-details.html',
  styleUrl: './train-details.css',
})
export class TrainDetailsPage {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);
  readonly auth = inject(AuthService);

  readonly train = signal<Train | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly activeTab = signal<DetailTab>('schedules');

  constructor() {
    const trainId = Number(this.route.snapshot.paramMap.get('id'));

    if (!trainId) {
      this.error.set('Train not found');
      this.loading.set(false);
      return;
    }

    this.api.getTrain(trainId).subscribe({
      next: (train) => {
        this.train.set(train);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load train details');
        this.loading.set(false);
      },
    });
  }

  selectTab(tab: DetailTab): void {
    this.activeTab.set(tab);
  }

  formatTime(time: string): string {
    return time.slice(0, 5);
  }

  coachBadgeClass(coachClass: string): string {
    if (coachClass === 'First') {
      return 'badge--gold';
    }

    if (coachClass === 'Business') {
      return 'badge--info';
    }

    return 'badge--success';
  }
}
