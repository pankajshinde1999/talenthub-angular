import { Pipe, PipeTransform } from '@angular/core';
import { environment } from '@env/environment';

/** Turns API-relative file paths (`/files/logos/x.png`) into absolute URLs. */
export const apiUrl = (path: string | null | undefined) =>
  !path ? null : /^https?:\/\//.test(path) ? path : `${environment.apiBaseUrl}${path}`;

@Pipe({ name: 'apiUrl' })
export class ApiUrlPipe implements PipeTransform {
  transform(path: string | null | undefined): string | null {
    return apiUrl(path);
  }
}
