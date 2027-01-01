import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** ≥ 8 chars with upper, lower, digit and special — mirrors the backend `passwordRule`. */
export const passwordStrength: ValidatorFn = (c: AbstractControl): ValidationErrors | null => {
  const v = String(c.value ?? '');
  if (!v) return null;
  const missing: string[] = [];
  if (v.length < 8) missing.push('8+ characters');
  if (!/[A-Z]/.test(v)) missing.push('an uppercase letter');
  if (!/[a-z]/.test(v)) missing.push('a lowercase letter');
  if (!/\d/.test(v)) missing.push('a number');
  if (!/[^A-Za-z0-9]/.test(v)) missing.push('a special character');
  return missing.length ? { passwordStrength: { missing } } : null;
};

/** Group validator: `confirm` must equal `source`. The error is set on the confirm control too. */
export const matchFields =
  (source: string, confirm: string): ValidatorFn =>
  (group: AbstractControl): ValidationErrors | null => {
    const a = group.get(source);
    const b = group.get(confirm);
    if (!a || !b) return null;
    const mismatch = !!b.value && a.value !== b.value;
    const others = { ...(b.errors ?? {}) };
    delete others['mismatch'];
    b.setErrors(mismatch ? { ...others, mismatch: true } : Object.keys(others).length ? others : null);
    return mismatch ? { mismatch: true } : null;
  };

/** Indian mobile number: 10 digits starting 6–9. Empty is allowed (use Validators.required separately). */
export const indianMobile: ValidatorFn = (c) =>
  !c.value || /^[6-9]\d{9}$/.test(String(c.value)) ? null : { indianMobile: true };

/** Score 0–4 for a strength meter. */
export function passwordScore(v: string): number {
  if (!v) return 0;
  const checks = [v.length >= 8, /[A-Z]/.test(v) && /[a-z]/.test(v), /\d/.test(v), /[^A-Za-z0-9]/.test(v)];
  return checks.filter(Boolean).length;
}
