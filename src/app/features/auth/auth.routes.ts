import { Routes } from '@angular/router';
import { authGuard } from '@core/auth/auth.guard';
import { guestGuard } from '@core/auth/guest.guard';

/** Mounted under the public shell (see app.routes.ts). */
export const AUTH_ROUTES: Routes = [
  {
    path: 'login',
    canMatch: [guestGuard],
    title: 'Sign in · TalentHub',
    loadComponent: () => import('./login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    canMatch: [guestGuard],
    title: 'Create account · TalentHub',
    loadComponent: () => import('./register/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'verify-email',
    title: 'Verify email · TalentHub',
    loadComponent: () => import('./verify-email/verify-email.component').then((m) => m.VerifyEmailComponent),
  },
  {
    path: 'check-inbox',
    title: 'Check your inbox · TalentHub',
    loadComponent: () => import('./check-inbox/check-inbox.component').then((m) => m.CheckInboxComponent),
  },
  {
    path: 'forgot-password',
    title: 'Forgot password · TalentHub',
    loadComponent: () =>
      import('./forgot-password/forgot-password.component').then((m) => m.ForgotPasswordComponent),
  },
  {
    path: 'reset-password',
    title: 'Reset password · TalentHub',
    loadComponent: () => import('./reset-password/reset-password.component').then((m) => m.ResetPasswordComponent),
  },
  {
    path: 'account/change-password',
    canMatch: [authGuard],
    title: 'Change password · TalentHub',
    loadComponent: () =>
      import('./change-password/change-password.component').then((m) => m.ChangePasswordComponent),
  },
];
