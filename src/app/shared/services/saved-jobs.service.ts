import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, map, tap } from 'rxjs';
import { environment } from '@env/environment';
import { ApiSuccess } from '@core/models/api-response.model';
import { AuthStore } from '@core/auth/auth.store';
import { NotificationService } from '@core/services/notification.service';

/**
 * Save / unsave a job from anywhere (job card heart, job detail).
 * Keeps a local overlay of toggles so every card showing the same job agrees.
 */
@Injectable({ providedIn: 'root' })
export class SavedJobsService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);
  private readonly url = `${environment.apiBaseUrl}/candidate/saved-jobs`;

  /** jobId → saved? (only jobs toggled in this session) */
  readonly overrides = signal<Record<string, boolean>>({});

  isSaved(jobId: string, serverValue: boolean | undefined): boolean {
    return this.overrides()[jobId] ?? !!serverValue;
  }

  /** Anonymous users are sent to login; non-candidates get a hint. */
  toggle(jobId: string, currentlySaved: boolean): void {
    if (!this.auth.isAuthenticated()) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }
    if (!this.auth.hasAnyRole('CANDIDATE')) {
      this.notify.info('Only candidates can save jobs');
      return;
    }
    const next = !currentlySaved;
    this.overrides.update((o) => ({ ...o, [jobId]: next })); // optimistic
    const req$: Observable<unknown> = next
      ? this.http.post(`${this.url}/${jobId}`, {})
      : this.http.delete(`${this.url}/${jobId}`);
    req$.subscribe({
      next: () => this.notify.info(next ? 'Job saved' : 'Removed from saved jobs'),
      error: () => this.overrides.update((o) => ({ ...o, [jobId]: currentlySaved })), // rollback
    });
  }

  list(page = 1, limit = 20) {
    return this.http.get<ApiSuccess<unknown[]>>(this.url, { params: { page, limit } });
  }

  remove(jobId: string) {
    return this.http.delete<ApiSuccess<unknown>>(`${this.url}/${jobId}`).pipe(
      tap(() => this.overrides.update((o) => ({ ...o, [jobId]: false }))),
      map(() => undefined),
    );
  }
}
