import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, FormGroup } from '@angular/forms';
import { ApiErrorBody } from '@core/models/api-response.model';

export const apiError = (err: unknown): ApiErrorBody['error'] | null =>
  err instanceof HttpErrorResponse ? ((err.error as ApiErrorBody | null)?.error ?? null) : null;

export const apiErrorCode = (err: unknown) => apiError(err)?.code ?? null;

export const apiErrorMessage = (err: unknown, fallback = 'Something went wrong. Please try again.') =>
  apiError(err)?.message ?? fallback;

/** Maps `error.details[]` (field paths like "company.name") onto form controls as `{ server: msg }`. */
export function applyServerErrors(form: FormGroup, err: unknown): boolean {
  const details = apiError(err)?.details ?? [];
  let applied = false;
  for (const d of details) {
    const control: AbstractControl | null = form.get(d.field);
    if (control) {
      control.setErrors({ ...(control.errors ?? {}), server: d.message });
      control.markAsTouched();
      applied = true;
    }
  }
  return applied;
}
