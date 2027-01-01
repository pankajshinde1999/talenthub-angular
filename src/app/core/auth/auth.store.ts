import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, of, shareReplay, tap } from 'rxjs';
import { AuthService } from './auth.service';
import { AuthResponse, AuthUser, LoginRequest, Role, homeFor } from './auth.models';

/** Signal-based session state. The access token lives in memory only (never localStorage). */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly api = inject(AuthService);
  private readonly router = inject(Router);

  private readonly _user = signal<AuthUser | null>(null);
  private readonly _token = signal<string | null>(null);
  private refreshInFlight$: Observable<AuthResponse | null> | null = null;

  readonly user = this._user.asReadonly();
  readonly accessToken = this._token.asReadonly();
  readonly isAuthenticated = computed(() => !!this._token());
  readonly roles = computed(() => this._user()?.roles ?? []);
  readonly emailVerified = computed(() => this._user()?.emailVerified ?? false);
  readonly homeUrl = computed(() => homeFor(this._user()));

  hasAnyRole(...roles: Role[]): boolean {
    return roles.some((r) => this.roles().includes(r));
  }

  login(body: LoginRequest) {
    return this.api.login(body).pipe(tap((res) => this.setSession(res)));
  }

  /** Shared so parallel 401s trigger only ONE refresh call. */
  refresh(): Observable<AuthResponse | null> {
    this.refreshInFlight$ ??= this.api.refresh().pipe(
      tap((res) => this.setSession(res)),
      catchError(() => {
        this.clear();
        return of(null);
      }),
      finalize(() => (this.refreshInFlight$ = null)),
      shareReplay(1),
    );
    return this.refreshInFlight$;
  }

  logout() {
    this.api
      .logout()
      .pipe(
        catchError(() => of(null)),
        finalize(() => {
          this.clear();
          this.router.navigateByUrl('/login');
        }),
      )
      .subscribe();
  }

  /** Called after a password change etc. to re-read the profile. */
  patchUser(patch: Partial<AuthUser>) {
    this._user.update((u) => (u ? { ...u, ...patch } : u));
  }

  private setSession(res: AuthResponse) {
    this._token.set(res.accessToken);
    this._user.set(res.user);
  }

  private clear() {
    this._token.set(null);
    this._user.set(null);
  }
}
