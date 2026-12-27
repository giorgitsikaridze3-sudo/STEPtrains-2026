import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { catchError, from, switchMap, throwError } from 'rxjs';

import { AuthService } from '../services/auth.service';

/** Adds bearer authentication and retries protected requests after token refresh. */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const token = auth.getToken();

  // Authentication endpoints do not need an existing bearer token.
  const authenticatedRequest =
    token && !request.url.includes('/api/auth/')
      ? request.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`,
          },
        })
      : request;

  return next(authenticatedRequest).pipe(
    catchError((error) => {
      const isProtectedUnauthorized =
        error.status === 401 &&
        token &&
        !request.url.includes('/api/auth/');

      if (!isProtectedUnauthorized) {
        return throwError(() => error);
      }

      return from(auth.refreshToken()).pipe(
        switchMap((refreshed) => {
          if (!refreshed) {
            auth.logout();
            return throwError(() => error);
          }

          const retriedRequest = request.clone({
            setHeaders: {
              Authorization: `Bearer ${auth.getToken()}`,
            },
          });

          return next(retriedRequest);
        }),
      );
    }),
  );
};
