import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';

/** Authenticated download: fetch as blob (bearer header via interceptor), then trigger a save. */
@Injectable({ providedIn: 'root' })
export class FileDownloadService {
  private readonly http = inject(HttpClient);

  download(url: string, fallbackName: string) {
    return this.http.get(url, { responseType: 'blob', observe: 'response' }).pipe(
      tap((res) => {
        const name = /filename="?([^"]+)"?/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? fallbackName;
        const href = URL.createObjectURL(res.body!);
        const a = Object.assign(document.createElement('a'), { href, download: name });
        a.click();
        setTimeout(() => URL.revokeObjectURL(href), 1000);
      }),
    );
  }
}
