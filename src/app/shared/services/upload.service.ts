import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpEventType } from '@angular/common/http';
import { Observable, filter, map } from 'rxjs';
import { ApiSuccess } from '@core/models/api-response.model';

export type UploadEvent<T> = { kind: 'progress'; percent: number } | { kind: 'done'; data: T };

/** Multipart upload (`file` field) that reports progress. */
@Injectable({ providedIn: 'root' })
export class UploadService {
  private readonly http = inject(HttpClient);

  upload<T>(url: string, file: File): Observable<UploadEvent<T>> {
    const body = new FormData();
    body.append('file', file, file.name);
    return this.http.post<ApiSuccess<T>>(url, body, { reportProgress: true, observe: 'events' }).pipe(
      filter((e) => e.type === HttpEventType.UploadProgress || e.type === HttpEventType.Response),
      map((e): UploadEvent<T> => {
        if (e.type === HttpEventType.UploadProgress) {
          return { kind: 'progress', percent: e.total ? Math.round((100 * e.loaded) / e.total) : 0 };
        }
        return { kind: 'done', data: (e as { body: ApiSuccess<T> }).body.data };
      }),
    );
  }
}
