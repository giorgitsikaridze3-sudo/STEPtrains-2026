import {
  Component,
  OnDestroy,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ElementRef } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import {
  Coach,
  Schedule,
  Seat,
  SeatAvailability,
  Train,
} from '../../models/api.models';

type BookingStep = 'coach' | 'date' | 'seat' | 'confirm';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './book.html',
  styleUrls: ['./book.css', './book-train.css', './book-seat.css'],
})
export class BookPage implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  readonly auth = inject(AuthService);
  private readonly formBuilder = inject(FormBuilder);

  readonly train = signal<Train | null>(null);
  readonly schedule = signal<Schedule | null>(null);
  readonly seats = signal<Seat[]>([]);
  readonly seatAvailability = signal<SeatAvailability[]>([]);
  readonly selectedCoach = signal<Coach | null>(null);
  readonly selectedSeats = signal<Seat[]>([]);
  readonly step = signal<BookingStep>('coach');
  readonly loading = signal(true);
  readonly seatsLoading = signal(false);
  readonly bookingLoading = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  readonly dateForm = this.formBuilder.nonNullable.group({
    travelDate: ['', Validators.required],
  });

  readonly today = new Date().toISOString().split('T')[0];
  readonly seatRows = computed(() => {
    const rows: Array<Array<Seat | null>> = [];
    const seats = this.seats();

    for (let index = 0; index < seats.length; index += 4) {
      const row: Array<Seat | null> =
        seats.slice(index, index + 4);

      while (row.length < 4) {
        row.push(null);
      }

      rows.push(row);
    }

    return rows;
  });

  readonly unavailableIds = computed(
    () => new Set(
      this.seatAvailability()
        .filter((seat) => !seat.isAvailable)
        .map((seat) => seat.id),
    ),
  );

  readonly selectedSeatIds = computed(
    () => new Set(this.selectedSeats().map((seat) => seat.id)),
  );

  readonly stepNumber = computed(() => ({
    coach: 1,
    date: 2,
    seat: 3,
    confirm: 4,
  })[this.step()]);

  private readonly carousel = viewChild<ElementRef<HTMLElement>>('carousel');
  private readonly carouselTrack =
    viewChild<ElementRef<HTMLElement>>('carouselTrack');

  private carouselOffset = 0;
  private carouselTargetOffset = 0;
  private carouselAnimId: number | null = null;
  private isDragging = false;
  private dragStartX = 0;
  private dragStartOffset = 0;
  private hasDragged = false;

  private readonly onWindowMouseMove = (event: MouseEvent): void => {
    if (!this.isDragging) {
      return;
    }

    const track = this.carouselTrack()?.nativeElement;
    const container = this.carousel()?.nativeElement;

    if (!track || !container) {
      return;
    }

    const movement = this.dragStartX - event.clientX;

    if (!this.hasDragged && Math.abs(movement) > 5) {
      this.hasDragged = true;
    }

    const maximumOffset = track.scrollWidth - container.clientWidth;

    this.carouselTargetOffset = Math.max(
      0,
      Math.min(maximumOffset, this.dragStartOffset + movement),
    );

    if (this.carouselAnimId === null) {
      this.runCarousel();
    }
  };

  private readonly onWindowMouseUp = (): void => {
    this.isDragging = false;

    const container = this.carousel()?.nativeElement;

    if (container) {
      container.style.cursor = '';
    }

    if (this.hasDragged) {
      window.addEventListener('click', this.preventClickAfterDrag, true);
    }

    window.removeEventListener('mousemove', this.onWindowMouseMove);
    window.removeEventListener('mouseup', this.onWindowMouseUp);
  };

  private readonly preventClickAfterDrag = (event: Event): void => {
    event.stopPropagation();
    event.preventDefault();
    window.removeEventListener('click', this.preventClickAfterDrag, true);
  };

  constructor() {
    this.route.queryParamMap.subscribe((parameters) => {
      const scheduleId = Number(parameters.get('scheduleId'));
      const trainId = Number(parameters.get('trainId'));

      if (!scheduleId || !trainId) {
        this.router.navigateByUrl('/trains');
        return;
      }

      this.loadBookingData(scheduleId, trainId);
    });
  }

  ngOnDestroy(): void {
    if (this.carouselAnimId !== null) {
      cancelAnimationFrame(this.carouselAnimId);
    }

    window.removeEventListener('mousemove', this.onWindowMouseMove);
    window.removeEventListener('mouseup', this.onWindowMouseUp);
    window.removeEventListener('click', this.preventClickAfterDrag, true);
  }

  onCarouselMouseDown(event: MouseEvent): void {
    if (event.button !== 0) {
      return;
    }

    const container = this.carousel()?.nativeElement;

    if (!container) {
      return;
    }

    this.isDragging = true;
    this.hasDragged = false;
    this.dragStartX = event.clientX;
    this.dragStartOffset = this.carouselOffset;
    container.style.cursor = 'grabbing';

    window.addEventListener('mousemove', this.onWindowMouseMove);
    window.addEventListener('mouseup', this.onWindowMouseUp);
  }

  onCarouselWheel(event: WheelEvent): void {
    event.preventDefault();

    const track = this.carouselTrack()?.nativeElement;
    const container = this.carousel()?.nativeElement;

    if (!track || !container) {
      return;
    }

    const maximumOffset = track.scrollWidth - container.clientWidth;
    const movement = event.deltaX !== 0 ? event.deltaX : event.deltaY;

    this.carouselTargetOffset = Math.max(
      0,
      Math.min(maximumOffset, this.carouselTargetOffset + movement),
    );

    if (this.carouselAnimId === null) {
      this.runCarousel();
    }
  }

  selectCoach(coach: Coach): void {
    this.cancelCarousel();
    this.selectedCoach.set(coach);
    this.selectedSeats.set([]);
    this.step.set('date');
  }

  onDateNext(): void {
    if (this.dateForm.invalid) {
      this.dateForm.markAllAsTouched();
      return;
    }

    const coach = this.selectedCoach();
    const schedule = this.schedule();
    const date = this.dateForm.value.travelDate;

    if (!coach || !schedule || !date) {
      return;
    }

    this.selectedSeats.set([]);
    this.seats.set([]);
    this.seatAvailability.set([]);
    this.seatsLoading.set(true);
    this.error.set('');

    const travelDate = new Date(date).toISOString();

    forkJoin({
      seats: this.api.getCoachSeats(coach.id),
      availability: this.api.getSeatAvailability(
        schedule.id,
        coach.id,
        travelDate,
      ),
    }).subscribe({
      next: ({ seats, availability }) => {
        this.seats.set(seats);
        this.seatAvailability.set(availability);
        this.seatsLoading.set(false);
        this.step.set('seat');
      },
      error: () => {
        this.error.set('Could not load seat availability');
        this.seatsLoading.set(false);
      },
    });
  }

  toggleSeat(seat: Seat): void {
    if (this.unavailableIds().has(seat.id)) {
      return;
    }

    const selected = this.selectedSeats();

    if (selected.some((item) => item.id === seat.id)) {
      this.selectedSeats.set(
        selected.filter((item) => item.id !== seat.id),
      );
    } else {
      this.selectedSeats.set([...selected, seat]);
    }
  }

  proceedToConfirm(): void {
    if (this.selectedSeats().length > 0) {
      this.step.set('confirm');
    }
  }

  confirm(): void {
    if (!this.auth.isAuthenticated()) {
      this.router.navigate(['/auth/login'], {
        queryParams: { returnUrl: this.router.url },
      });
      return;
    }

    const schedule = this.schedule();
    const date = this.dateForm.value.travelDate;
    const selectedSeats = this.selectedSeats();

    if (!schedule || !date || selectedSeats.length === 0) {
      this.error.set('Select a schedule, date, and at least one seat');
      return;
    }

    this.bookingLoading.set(true);
    this.error.set('');
    this.success.set('');

    this.api.createBooking({
      scheduleId: schedule.id,
      seatId: selectedSeats.map((seat) => seat.id),
      travelDate: new Date(date).toISOString(),
    }).subscribe({
      next: (response) => {
        this.bookingLoading.set(false);

        if ('isSuccess' in response && response.isSuccess === false) {
          this.error.set(response.error || 'Booking failed');
          return;
        }

        this.success.set('Booking confirmed successfully');
      },
      error: (error: HttpErrorResponse) => {
        this.bookingLoading.set(false);
        const apiError = error.error as {
          error?: string;
          message?: string;
        };

        this.error.set(
          apiError?.error
          || apiError?.message
          || 'Booking failed',
        );
      },
    });
  }

  backTo(step: BookingStep): void {
    this.step.set(step);
    this.error.set('');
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

  private loadBookingData(scheduleId: number, trainId: number): void {
    this.loading.set(true);
    this.error.set('');

    forkJoin({
      schedule: this.api.getSchedule(scheduleId),
      train: this.api.getTrain(trainId),
    }).subscribe({
      next: ({ schedule, train }) => {
        this.schedule.set(schedule);
        this.train.set(train);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load booking information');
        this.loading.set(false);
      },
    });
  }

  private runCarousel(): void {
    const track = this.carouselTrack()?.nativeElement;

    if (!track) {
      return;
    }

    const movement = this.carouselTargetOffset - this.carouselOffset;

    if (Math.abs(movement) < 0.4) {
      this.carouselOffset = this.carouselTargetOffset;
      track.style.transform = `translateX(-${this.carouselOffset}px)`;
      this.carouselAnimId = null;
      return;
    }

    this.carouselOffset += movement * 0.1;
    track.style.transform = `translateX(-${this.carouselOffset}px)`;
    this.carouselAnimId = requestAnimationFrame(() => this.runCarousel());
  }

  private cancelCarousel(): void {
    if (this.carouselAnimId !== null) {
      cancelAnimationFrame(this.carouselAnimId);
      this.carouselAnimId = null;
    }

    window.removeEventListener('mousemove', this.onWindowMouseMove);
    window.removeEventListener('mouseup', this.onWindowMouseUp);
    this.carouselOffset = 0;
    this.carouselTargetOffset = 0;
    this.isDragging = false;
  }
}
