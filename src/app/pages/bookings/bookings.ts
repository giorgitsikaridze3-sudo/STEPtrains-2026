import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

import { ApiService } from '../../core/services/api.service';
import {
  Booking,
  PagedResult,
  User,
} from '../../models/api.models';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './bookings.html',
  styleUrls: [
    './bookings.css',
    './bookings-list.css',
    './bookings-details.css',
    './bookings-state.css',
  ],
})
export class BookingsPage {
  private readonly api = inject(ApiService);
  private readonly formBuilder = inject(FormBuilder);

  readonly bookings = signal<Booking[]>([]);
  readonly currentUser = signal<User | null>(null);
  readonly selectedBooking = signal<Booking | null>(null);
  readonly loading = signal(true);
  readonly detailsLoading = signal(false);
  readonly updating = signal(false);
  readonly deletingId = signal<number | null>(null);
  readonly editingDate = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly fromDate = signal('');
  readonly toDate = signal('');
  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly totalCount = signal(0);
  readonly hasMore = signal(false);

  readonly today = new Date().toISOString().split('T')[0];
  readonly dateForm = this.formBuilder.nonNullable.group({
    travelDate: ['', Validators.required],
  });

  constructor() {
    this.load(1);

    this.api.getMe().subscribe({
      next: (user) => this.currentUser.set(user),
      error: (error: HttpErrorResponse) => {
        this.error.set(
          this.extractError(error, 'Could not load passenger information'),
        );
      },
    });
  }

  load(page = 1): void {
    this.loading.set(true);
    this.error.set('');

    const from = this.fromDate();
    const to = this.toDate();
    const request = from || to
      ? this.api.filterBookings(from || undefined, to || undefined, 10, page)
      : this.api.getBookings(10, page);

    request.subscribe({
      next: (result) => this.apply(result),
      error: (error: HttpErrorResponse) => {
        this.error.set(this.extractError(error, 'Could not load bookings'));
        this.loading.set(false);
      },
    });
  }

  onFilter(): void {
    this.load(1);
  }

  onClear(): void {
    this.fromDate.set('');
    this.toDate.set('');
    this.load(1);
  }

  onFromDate(event: Event): void {
    this.fromDate.set((event.target as HTMLInputElement).value);
  }

  onToDate(event: Event): void {
    this.toDate.set((event.target as HTMLInputElement).value);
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

  next(): void {
    if (this.hasMore()) {
      this.load(this.currentPage() + 1);
    }
  }

  openDetails(booking: Booking): void {
    this.selectedBooking.set(booking);
    this.detailsLoading.set(true);
    this.error.set('');
    this.success.set('');
    this.editingDate.set(false);

    this.api.getBooking(booking.id).subscribe({
      next: (details) => {
        this.selectedBooking.set(details);
        this.detailsLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.error.set(this.extractError(error, 'Could not load booking details'));
        this.detailsLoading.set(false);
      },
    });
  }

  closeDetails(): void {
    this.selectedBooking.set(null);
    this.editingDate.set(false);
    this.error.set('');
    this.success.set('');
  }

  startEdit(): void {
    const booking = this.selectedBooking();

    if (!booking) {
      return;
    }

    this.dateForm.patchValue({
      travelDate: booking.travelDate.split('T')[0],
    });
    this.editingDate.set(true);
    this.error.set('');
  }

  cancelEdit(): void {
    this.editingDate.set(false);
    this.error.set('');
  }

  saveDate(): void {
    if (this.dateForm.invalid) {
      this.dateForm.markAllAsTouched();
      return;
    }

    const booking = this.selectedBooking();
    const date = this.dateForm.value.travelDate;

    if (!booking || !date) {
      return;
    }

    this.updating.set(true);
    this.error.set('');
    this.success.set('');

    this.api.updateBooking(
      booking.id,
      new Date(date).toISOString(),
    ).subscribe({
      next: (response) => {
        if (response.isSuccess === false) {
          this.error.set(response.error || 'Could not update travel date');
          this.updating.set(false);
          return;
        }

        this.api.getBooking(booking.id).subscribe({
          next: (details) => {
            this.selectedBooking.set(details);
            this.updating.set(false);
            this.editingDate.set(false);
            this.success.set('Travel date updated');
          },
          error: () => {
            this.selectedBooking.update((current) =>
              current
                ? {
                    ...current,
                    travelDate: new Date(date).toISOString(),
                  }
                : current,
            );
            this.updating.set(false);
            this.editingDate.set(false);
            this.success.set('Travel date updated');
          },
        });
      },
      error: (error: HttpErrorResponse) => {
        this.error.set(this.extractError(error, 'Could not update travel date'));
        this.updating.set(false);
      },
    });
  }

  cancel(booking: Booking): void {
    this.deletingId.set(booking.id);
    this.error.set('');
    this.success.set('');

    this.api.deleteBooking(booking.id).subscribe({
      next: (response) => {
        if (response.isSuccess === false) {
          this.error.set(response.error || 'Could not delete booking');
          this.deletingId.set(null);
          return;
        }

        this.bookings.update((items) =>
          items.filter((item) => item.id !== booking.id),
        );
        this.totalCount.update((count) => Math.max(0, count - 1));

        if (this.selectedBooking()?.id === booking.id) {
          this.selectedBooking.set(null);
        }

        this.deletingId.set(null);
        this.success.set('Booking deleted');
      },
      error: (error: HttpErrorResponse) => {
        this.error.set(this.extractError(error, 'Could not delete booking'));
        this.deletingId.set(null);
      },
    });
  }

  formatTime(time?: string): string {
    return time ? time.slice(0, 5) : 'Not provided';
  }

  formatDate(date?: string): string {
    if (!date) {
      return 'Not provided';
    }

    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  formatLongDate(date?: string): string {
    if (!date) {
      return 'Not provided';
    }

    return new Date(date).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }

  passengerName(): string {
    const user = this.currentUser();

    if (!user) {
      return 'Unavailable';
    }

    return `${user.firstName} ${user.lastName}`.trim();
  }

  passengerEmail(): string {
    return this.currentUser()?.email || 'Unavailable';
  }

  bookingStatus(booking: Booking): string {
    return booking.status || 'Not provided';
  }

  ticketPrice(booking: Booking): number {
    return booking.price ?? booking.totalPrice ?? 0;
  }

  seatNumber(booking: Booking): string {
    if (booking.seatNumber) {
      return booking.seatNumber;
    }

    return booking.seats?.map((seat) => seat.number).join(', ')
      || 'Not provided';
  }

  coachNumber(booking: Booking): string {
    return booking.coachNumber?.toString() || 'Not provided';
  }

  trackById(_index: number, booking: Booking): number {
    return booking.id;
  }

  private apply(result: PagedResult<Booking>): void {
    this.bookings.set(result.items);
    this.currentPage.set(result.currentPage || 1);
    this.totalPages.set(result.totalPages || 1);
    this.totalCount.set(result.totalCount || result.items.length);
    this.hasMore.set(result.hasMore);
    this.loading.set(false);
  }

  private extractError(
    error: HttpErrorResponse,
    fallback: string,
  ): string {
    const apiError = error.error as {
      error?: string;
      message?: string;
      detail?: string;
    };

    return apiError?.error
      || apiError?.message
      || apiError?.detail
      || fallback;
  }
}
