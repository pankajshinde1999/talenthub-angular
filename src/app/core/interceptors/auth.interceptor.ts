import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthStore } from '@core/auth/auth.store';
import { environment } from '@env/environment';

/** Public auth endpoints: no bearer token, no refresh-and-retry. */
const SKIP = [
  '/auth/login',
  '/auth/refresh',
  '/auth/logout',
  '/auth/register',
  '/auth/verify-email',
  '/auth/resend-verification',
  '/auth/forgot-password',
  '/auth/reset-password',
];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const store = inject(AuthStore);
  if (!req.url.startsWith(environment.apiBaseUrl) || SKIP.some((p) => req.url.includes(p))) {
    return next(req);
  }

  const withToken = (r: HttpRequest<unknown>, token: string | null) =>
    token ? r.clone({ setHeaders: { Authorization: `Bearer ${token}` }, withCredentials: true }) : r;

  return next(withToken(req, store.accessToken())).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status !== 401) return throwError(() => err);
      return store
        .refresh()
        .pipe(switchMap((res) => (res ? next(withToken(req, res.accessToken)) : throwError(() => err))));
    }),
  );
};
