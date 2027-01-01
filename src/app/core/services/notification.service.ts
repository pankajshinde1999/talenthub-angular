import { EnvironmentInjector, Injectable, inject } from '@angular/core';
import type { MatSnackBar, MatSnackBarConfig } from '@angular/material/snack-bar';

/**
 * Toasts (snackbars). Not to be confused with the in-app notifications bell.
 *
 * `MatSnackBar` (+ the CDK overlay) is loaded lazily on the first toast: this service is injected by the
 * error interceptor, so a static import would pull the overlay into the initial bundle.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly injector = inject(EnvironmentInjector);
  private snack: Promise<MatSnackBar> | null = null;

  success(msg: string) {
    this.open(msg, 'OK', { duration: 3000, panelClass: 'snack-success' });
  }
  error(msg: string) {
    this.open(msg, 'Close', { duration: 5000, panelClass: 'snack-error' });
  }
  info(msg: string) {
    this.open(msg, undefined, { duration: 2500 });
  }

  private open(message: string, action: string | undefined, config: MatSnackBarConfig) {
    this.snack ??= import('@angular/material/snack-bar').then((m) => this.injector.get(m.MatSnackBar));
    this.snack.then((s) => s.open(message, action, config)).catch(() => undefined);
  }
}
