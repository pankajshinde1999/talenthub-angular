import { Pipe, PipeTransform } from '@angular/core';

/** "FULL_TIME" → "Full time", "ONSITE" → "On-site". */
const OVERRIDES: Record<string, string> = { ONSITE: 'On-site' };

export const enumLabel = (v: string | null | undefined) =>
  !v ? '' : (OVERRIDES[v] ?? v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, ' '));

@Pipe({ name: 'enumLabel' })
export class EnumLabelPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return enumLabel(value);
  }
}
