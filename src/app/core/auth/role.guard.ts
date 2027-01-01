import { CanMatchFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthStore } from './auth.store';
import { Role } from './auth.models';

/** usage: canMatch: [authGuard, roleGuard], data: { roles: ['ADMIN'] } */
export const roleGuard: CanMatchFn = (route) => {
  const roles = (route.data?.['roles'] as Role[] | undefined) ?? [];
  if (roles.length === 0 || inject(AuthStore).hasAnyRole(...roles)) return true;
  return inject(Router).createUrlTree(['/forbidden']);
};
