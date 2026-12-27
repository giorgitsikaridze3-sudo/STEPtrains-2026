import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

import { map } from 'rxjs';

import {
  ApiEnvelope,
  ApiResult,
  Booking,
  Coach,
  CreateBookingRequest,
  EditProfileRequest,
  PagedResult,
  Schedule,
  Seat,
  SeatAvailability,
  Station,
  Train,
  User,
} from '../../models/api.models';

/** Centralized access to all trains API endpoints and response wrappers. */
@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private readonly http = inject(HttpClient);
  readonly baseUrl = 'https://trainsapi.stepacademy.ge';

  private unwrap<T>(response: T | ApiEnvelope<T>): T {
    const envelope = response as ApiEnvelope<T>;

    if (envelope && 'data' in (envelope as object)) {
      return envelope.data;
    }

    return response as T;
  }

  // Station endpoints
  getStations() {
    return this.http
      .get<ApiEnvelope<Station[]> | Station[]>(`${this.baseUrl}/api/stations`)
      .pipe(map((response) => this.unwrap(response)));
  }

  getStationsFrom(id: number) {
    return this.http
      .get<ApiEnvelope<Station[]> | Station[]>(
        `${this.baseUrl}/api/stations/from/${id}`,
      )
      .pipe(map((response) => this.unwrap(response)));
  }

  getStationsTo(id: number) {
    return this.http
      .get<ApiEnvelope<Station[]> | Station[]>(
        `${this.baseUrl}/api/stations/to/${id}`,
      )
      .pipe(map((response) => this.unwrap(response)));
  }

  // Train list and detail endpoints
  getTrains(take = 10, page = 1) {
    const params = new HttpParams()
      .set('Take', take)
      .set('Page', page);

    return this.http
      .get<ApiEnvelope<PagedResult<Train>> | PagedResult<Train>>(
        `${this.baseUrl}/api/trains`,
        { params },
      )
      .pipe(map((response) => this.unwrap(response)));
  }

  getTrain(id: number) {
    return this.http
      .get<ApiEnvelope<Train> | Train>(`${this.baseUrl}/api/trains/${id}`)
      .pipe(map((response) => this.unwrap(response)));
  }

  searchTrains(query: string, take = 10, page = 1) {
    const params = new HttpParams()
      .set('query', query)
      .set('Take', take)
      .set('Page', page);

    return this.http
      .get<ApiEnvelope<PagedResult<Train>> | PagedResult<Train>>(
        `${this.baseUrl}/api/trains/search`,
        { params },
      )
      .pipe(map((response) => this.unwrap(response)));
  }

  filterTrains(origin?: string, destination?: string, take = 10, page = 1) {
    let params = new HttpParams()
      .set('Take', take)
      .set('Page', page);

    if (origin) {
      params = params.set('origin', origin);
    }

    if (destination) {
      params = params.set('destination', destination);
    }

    return this.http
      .get<ApiEnvelope<PagedResult<Train>> | PagedResult<Train>>(
        `${this.baseUrl}/api/trains/filter`,
        { params },
      )
      .pipe(map((response) => this.unwrap(response)));
  }

  // Schedule endpoints
  getSchedules(take = 10, page = 1) {
    const params = new HttpParams()
      .set('Take', take)
      .set('Page', page);

    return this.http
      .get<ApiEnvelope<PagedResult<Schedule>> | PagedResult<Schedule>>(
        `${this.baseUrl}/api/schedules`,
        { params },
      )
      .pipe(map((response) => this.unwrap(response)));
  }

  getSchedule(id: number) {
    return this.http
      .get<ApiEnvelope<Schedule> | Schedule>(
        `${this.baseUrl}/api/schedules/${id}`,
      )
      .pipe(map((response) => this.unwrap(response)));
  }

  searchSchedules(query: string, take = 10, page = 1) {
    const params = new HttpParams()
      .set('query', query)
      .set('Take', take)
      .set('Page', page);

    return this.http
      .get<ApiEnvelope<PagedResult<Schedule>> | PagedResult<Schedule>>(
        `${this.baseUrl}/api/schedules/search`,
        { params },
      )
      .pipe(map((response) => this.unwrap(response)));
  }

  filterSchedules(
    originStationId?: number,
    destinationStationId?: number,
    take = 10,
    page = 1,
  ) {
    let params = new HttpParams()
      .set('Take', take)
      .set('Page', page);

    if (originStationId) {
      params = params.set('originStationId', originStationId);
    }

    if (destinationStationId) {
      params = params.set('destinationStationId', destinationStationId);
    }

    return this.http
      .get<ApiEnvelope<PagedResult<Schedule>> | PagedResult<Schedule>>(
        `${this.baseUrl}/api/schedules/filter`,
        { params },
      )
      .pipe(map((response) => this.unwrap(response)));
  }

  // Coach and seat endpoints
  getCoaches(trainId: number, take = 10, page = 1) {
    const params = new HttpParams()
      .set('Take', take)
      .set('Page', page);

    return this.http
      .get<ApiEnvelope<PagedResult<Coach>> | PagedResult<Coach>>(
        `${this.baseUrl}/api/coaches/train/${trainId}`,
        { params },
      )
      .pipe(map((response) => this.unwrap(response)));
  }

  getCoachSeats(coachId: number) {
    return this.http
      .get<ApiEnvelope<Seat[]> | Seat[]>(
        `${this.baseUrl}/api/seats/coach/${coachId}`,
      )
      .pipe(map((response) => this.unwrap(response)));
  }

  getSeatAvailability(
    scheduleId: number,
    coachId: number,
    travelDate: string,
  ) {
    const params = new HttpParams()
      .set('scheduleId', scheduleId)
      .set('coachId', coachId)
      .set('travelDate', travelDate);

    return this.http
      .get<ApiEnvelope<SeatAvailability[]> | SeatAvailability[]>(
        `${this.baseUrl}/api/seats/availability`,
        { params },
      )
      .pipe(map((response) => this.unwrap(response)));
  }

  // Booking endpoints
  filterBookings(
    from?: string,
    to?: string,
    take = 10,
    page = 1,
  ) {
    let params = new HttpParams()
      .set('Take', take)
      .set('Page', page);

    if (from) {
      params = params.set('from', from);
    }

    if (to) {
      params = params.set('to', to);
    }

    return this.http
      .get<ApiEnvelope<PagedResult<Booking>> | PagedResult<Booking>>(
        `${this.baseUrl}/api/bookings/filter`,
        { params },
      )
      .pipe(map((response) => this.unwrap(response)));
  }

  getBookings(take = 10, page = 1) {
    const params = new HttpParams()
      .set('Take', take)
      .set('Page', page);

    return this.http
      .get<ApiEnvelope<PagedResult<Booking>> | PagedResult<Booking>>(
        `${this.baseUrl}/api/bookings`,
        { params },
      )
      .pipe(map((response) => this.unwrap(response)));
  }

  getBooking(id: number) {
    return this.http
      .get<ApiEnvelope<Booking> | Booking>(
        `${this.baseUrl}/api/bookings/${id}`,
      )
      .pipe(map((response) => this.unwrap(response)));
  }

  createBooking(body: CreateBookingRequest) {
    return this.http
      .post<ApiEnvelope<ApiResult | Booking> | ApiResult | Booking>(
        `${this.baseUrl}/api/bookings`,
        body,
      )
      .pipe(map((response) => this.unwrap(response)));
  }

  updateBooking(id: number, travelDate: string) {
    return this.http
      .put<ApiEnvelope<ApiResult> | ApiResult>(
        `${this.baseUrl}/api/bookings/${id}`,
        { travelDate },
      )
      .pipe(map((response) => this.unwrap(response)));
  }

  deleteBooking(id: number) {
    return this.http
      .delete<ApiEnvelope<ApiResult> | ApiResult>(
        `${this.baseUrl}/api/bookings/${id}`,
      )
      .pipe(map((response) => this.unwrap(response)));
  }

  // Profile endpoints
  getMe() {
    return this.http
      .get<ApiEnvelope<User> | User>(`${this.baseUrl}/api/users/me`)
      .pipe(map((response) => this.unwrap(response)));
  }

  editProfile(body: EditProfileRequest) {
    return this.http
      .put<ApiEnvelope<ApiResult> | ApiResult>(
        `${this.baseUrl}/api/users`,
        body,
      )
      .pipe(map((response) => this.unwrap(response)));
  }

  changePassword(currentPassword: string, newPassword: string) {
    return this.http
      .put<ApiEnvelope<ApiResult> | ApiResult>(
        `${this.baseUrl}/api/users/change-password`,
        { currentPassword, newPassword },
      )
      .pipe(map((response) => this.unwrap(response)));
  }

  deleteProfile() {
    return this.http
      .delete<ApiEnvelope<ApiResult> | ApiResult>(
        `${this.baseUrl}/api/users/delete-profile`,
      )
      .pipe(map((response) => this.unwrap(response)));
  }
}
