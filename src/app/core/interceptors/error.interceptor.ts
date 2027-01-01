import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification.service';
import { ApiErrorBody } from '@core/models/api-response.model';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const notify = inject(NotificationService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const body = err.error as ApiErrorBody | null;
      const code = body?.error?.code;
      const message = body?.error?.message ?? 'Something went wrong. Please try again.';

      // TalentHub: login blocked until the email is verified → "check your inbox" page.
      if (err.status === 403 && code === 'EMAIL_NOT_VERIFIED') {
        const email = (req.body as { email?: string } | null)?.email;
        router.navigate(['/check-inbox'], { queryParams: { resend: 1, ...(email ? { email } : {}) } });
        return throwError(() => err);
      }

      switch (err.status) {
        case 0:
          notify.error('Cannot reach the server. Check your connection.');
          break;
        case 401:
          break; // handled by authInterceptor / the login form
        case 403:
          notify.error('You do not have permission for this action.');
          break;
        case 404:
          notify.error(message);
          break;
        case 400:
        case 409:
        case 422:
          break; // forms show field / inline errors themselves
        default:
          notify.error(message);
      }
      if (err.status === 403 && req.method === 'GET') router.navigateByUrl('/forbidden');
      return throwError(() => err);
    }),
  );
};
