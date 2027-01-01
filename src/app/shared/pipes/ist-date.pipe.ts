import { Pipe, PipeTransform } from '@angular/core';

type Style = 'date' | 'datetime' | 'time' | 'short';
const FORMATS: Record<Style, Intl.DateTimeFormatOptions> = {
  date: { day: 'numeric', month: 'short', year: 'numeric' },
  short: { day: 'numeric', month: 'short' },
  datetime: { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' },
  time: { hour: '2-digit', minute: '2-digit' },
};
const cache = new Map<Style, Intl.DateTimeFormat>();

/** Dates are stored in UTC and always displayed in India time (Asia/Kolkata). */
@Pipe({ name: 'istDate' })
export class IstDatePipe implements PipeTransform {
  transform(value: string | Date | null | undefined, style: Style = 'date'): string {
    if (!value) return '';
    const d = typeof value === 'string' ? new Date(value) : value;
    if (Number.isNaN(d.getTime())) return '';
    let fmt = cache.get(style);
    if (!fmt) {
      fmt = new Intl.DateTimeFormat('en-IN', { ...FORMATS[style], timeZone: 'Asia/Kolkata' });
      cache.set(style, fmt);
    }
    return fmt.format(d) + (style === 'datetime' || style === 'time' ? ' IST' : '');
  }
}
