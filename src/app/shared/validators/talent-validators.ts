import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Group validator: `from` ≤ `to` (ISO date strings or Dates). Skipped while either is empty or `to` is disabled. */
export const dateRange =
  (fromKey: string, toKey: string): ValidatorFn =>
  (g: AbstractControl): ValidationErrors | null => {
    const from = g.get(fromKey)?.value;
    const toCtrl = g.get(toKey);
    if (!from || !toCtrl || toCtrl.disabled || !toCtrl.value) return null;
    return new Date(toCtrl.value) < new Date(from) ? { dateRange: true } : null;
  };

/** Group validator: number `max` ≥ `min` (experience, salary). */
export const minMaxRange =
  (minKey: string, maxKey: string, errorKey = 'range'): ValidatorFn =>
  (g: AbstractControl): ValidationErrors | null => {
    const min = g.get(minKey)?.value;
    const max = g.get(maxKey)?.value;
    if (min == null || max == null || min === '' || max === '') return null;
    return Number(max) < Number(min) ? { [errorKey]: true } : null;
  };

export const experienceRange = (minKey = 'min', maxKey = 'max') => minMaxRange(minKey, maxKey, 'experienceRange');
export const salaryRange = (minKey = 'min', maxKey = 'max') => minMaxRange(minKey, maxKey, 'salaryRange');

/** File checks (used before uploading). Returns an error message or null. */
export function validateFile(file: File, opts: { types: string[]; maxBytes: number; label: string }): string | null {
  if (!opts.types.includes(file.type)) return `Only ${opts.label} files are allowed`;
  if (file.size > opts.maxBytes) return `File is larger than ${Math.round(opts.maxBytes / 1024 / 1024)} MB`;
  return null;
}

export const RESUME_RULES = { types: ['application/pdf'], maxBytes: 3 * 1024 * 1024, label: 'PDF' };
export const LOGO_RULES = { types: ['image/png', 'image/jpeg', 'image/webp'], maxBytes: 1 * 1024 * 1024, label: 'PNG, JPG or WebP' };

export const pdfFile = (file: File) => validateFile(file, RESUME_RULES);
export const maxFileSize = (file: File, maxBytes: number) =>
  file.size > maxBytes ? `File is larger than ${Math.round(maxBytes / 1024 / 1024)} MB` : null;
