import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { map, tap } from 'rxjs';
import { ApiEnvelope, AuthResponse, LoginRequest, RegisterRequest } from '../../models/api.models';

/**
 * Centralizes authentication requests and token session management.
 * Tokens are stored in local storage so the session survives refreshes.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  readonly baseUrl = 'https://trainsapi.stepacademy.ge';

  readonly isAuthenticated = signal(!!localStorage.getItem('trains_access_token'));

  readonly pendingEmail = signal(localStorage.getItem('trains_pending_email') || '');

  readonly accessToken = computed(() => localStorage.getItem('trains_access_token') || '');

  private unwrap<T>(response: T | ApiEnvelope<T>): T {
    const envelope = response as ApiEnvelope<T>;

    if (envelope && 'data' in (envelope as object)) {
      return envelope.data;
    }

    return response as T;
  }

  getToken(): string {
    return localStorage.getItem('trains_access_token') || '';
  }

  getRefreshToken(): string {
    return localStorage.getItem('trains_refresh_token') || '';
  }

  register(body: RegisterRequest) {
    return this.http
      .post<ApiEnvelope<AuthResponse> | AuthResponse>(`${this.baseUrl}/api/auth/register`, body)
      .pipe(map((response) => this.unwrap(response)), tap((response) => this.save(response, body.email)));
  }

  login(body: LoginRequest) {
    return this.http
      .post<ApiEnvelope<AuthResponse> | AuthResponse>(`${this.baseUrl}/api/auth/login`, body)
      .pipe(map((response) => this.unwrap(response)), tap((response) => this.save(response, body.email)));
  }

  verifyEmail(email: string, code: string) {
    return this.http
      .put<ApiEnvelope<AuthResponse> | AuthResponse>(`${this.baseUrl}/api/auth/verify-email`, { email, code })
      .pipe(
        map((response) => this.unwrap(response)),
        tap((response) => {
          if (response?.accessToken) {
            this.save(response, email);
          }
        }),
      );
  }

  resendVerification(email: string) {
    const encodedEmail = encodeURIComponent(email);

    return this.http
      .post<unknown | ApiEnvelope<unknown>>(
        `${this.baseUrl}/api/auth/resend-email-verification/${encodedEmail}`,
        {},
      )
      .pipe(map((response) => this.unwrap(response)));
  }

  forgotPassword(email: string) {
    const encodedEmail = encodeURIComponent(email);

    return this.http.post(
      `${this.baseUrl}/api/auth/forget-password/${encodedEmail}`,
      {},
    );
  }

  resetPassword(token: string, password: string) {
    return this.http.put(`${this.baseUrl}/api/auth/reset-password`, {
      token,
      password,
    });
  }

  /** Uses the refresh token to obtain a replacement access token. */
  refreshToken(): Promise<boolean> {
    const refreshToken = this.getRefreshToken();

    if (!refreshToken) {
      return Promise.resolve(false);
    }

    return new Promise<boolean>((resolve) => {
      const encodedToken = encodeURIComponent(refreshToken);

      this.http
        .post<ApiEnvelope<AuthResponse> | AuthResponse>(
          `${this.baseUrl}/api/auth/refresh-access-token/${encodedToken}`,
          {},
        )
        .subscribe({
          next: (response) => {
            const authResponse = this.unwrap(response);

            if (authResponse?.accessToken) {
              this.save(authResponse, this.pendingEmail());
              resolve(true);
            } else {
              resolve(false);
            }
          },
          error: () => resolve(false),
        });
    });
  }

  private save(response: AuthResponse, email: string): void {
    if (!response) {
      return;
    }

    if (response.accessToken) {
      localStorage.setItem('trains_access_token', response.accessToken);
    }

    if (response.refreshToken) {
      localStorage.setItem('trains_refresh_token', response.refreshToken);
    }

    if (email) {
      localStorage.setItem('trains_pending_email', email);
      this.pendingEmail.set(email);
    }

    // Unverified users keep their tokens but cannot enter protected pages.
    this.isAuthenticated.set(response.isVerified !== false);
  }

  logout(): void {
    localStorage.removeItem('trains_access_token');
    localStorage.removeItem('trains_refresh_token');
    localStorage.removeItem('trains_pending_email');

    this.isAuthenticated.set(false);
    this.router.navigate(['/']);
  }

  setPendingEmail(email: string): void {
    localStorage.setItem('trains_pending_email', email);
    this.pendingEmail.set(email);
  }
}
