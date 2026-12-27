/** Standard response wrapper returned by many trains API endpoints. */
export interface ApiEnvelope<T> {
  data: T;
  meta?: unknown;
}

/** Pagination shape used by trains, schedules, and other list endpoints. */
export interface PagedResult<T> {
  items: T[];
  hasMore: boolean;
  currentPage?: number;
  totalPages?: number;
  totalCount?: number;
}

export interface Station {
  id: number;
  name: string;
}

export interface Train {
  id: number;
  number: number;
  name: string;
  thumbnail?: string;
  coachesCount: number;
  totalSeats: number;
  schedules?: Schedule[];
  coaches?: Coach[];
}

export interface Schedule {
  id: number;
  origin: string;
  destination: string;
  departureTime: string;
  trainId: number;
  trainName: string;
  trainNumber: number;
  trainThumbnail?: string;
  totalBookings?: number;
}

export interface Coach {
  id: number;
  number: number;
  class: string;
  price: number;
  trainId: number;
  seatCount: number;
}

export interface Seat {
  id: number;
  number: string;
  coachId: number;
}

export interface SeatAvailability {
  id: number;
  number: string;
  coachId: number;
  isAvailable: boolean;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  isVerified: boolean;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UserDetails {
  phoneNumber?: string;
  address?: string;
  dob?: string;
  pictureUrl?: string;
}

export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  details?: UserDetails;
}

export interface EditProfileRequest {
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  address?: string;
  pictureUrl?: string;
  dateOfBirth?: string;
}

export interface Booking {
  id: number;
  scheduleId: number;
  travelDate: string;
  origin?: string;
  destination?: string;
  trainName?: string;
  trainNumber?: number;
  trainThumbnail?: string;
  departureTime?: string;
  coachClass?: string;
  coachNumber?: number;
  seatNumber?: string;
  price?: number;
  createdAt?: string;
  seatId?: number[];
  totalPrice?: number;
  status?: string;
  schedule?: Schedule;
  seats?: Seat[];
}

export interface CreateBookingRequest {
  scheduleId: number;
  seatId: number[];
  travelDate: string;
}

/** Result envelope for endpoints that may return HTTP 200 with isSuccess=false. */
export interface ApiResult<T = unknown> {
  isSuccess?: boolean;
  error?: string | null;
  data?: T;
}
