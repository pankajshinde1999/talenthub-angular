import { CanMatchFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthStore } from './auth.store';

/** Keeps signed-in users away from /login and /register — sends them to their dashboard. */
export const guestGuard: CanMatchFn = () => {
  const store = inject(AuthStore);
  return store.isAuthenticated() ? inject(Router).createUrlTree([store.homeUrl()]) : true;
};
