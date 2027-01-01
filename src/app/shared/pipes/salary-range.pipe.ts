import { Pipe, PipeTransform } from '@angular/core';

/** Annual ₹ amounts in Indian units: 1400000 → "₹14L", 12000000 → "₹1.2Cr", 650000 → "₹6.5L". */
export function formatInr(amount: number): string {
  if (amount >= 10_000_000) return `₹${trim(amount / 10_000_000)}Cr`;
  if (amount >= 100_000) return `₹${trim(amount / 100_000)}L`;
  if (amount >= 1_000) return `₹${trim(amount / 1_000)}K`;
  return `₹${amount}`;
}
const trim = (n: number) => (Math.round(n * 10) / 10).toString();

/** `{ min: 1400000, max: 2200000 }` → "₹14L – ₹22L" (per year). */
@Pipe({ name: 'salaryRange' })
export class SalaryRangePipe implements PipeTransform {
  transform(s: { min: number; max: number } | null | undefined, suffix = ''): string {
    if (!s) return '';
    const text = s.min === s.max ? formatInr(s.min) : `${formatInr(s.min)} – ${formatInr(s.max)}`;
    return suffix ? `${text} ${suffix}` : text;
  }
}
