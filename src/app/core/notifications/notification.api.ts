import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { map } from 'rxjs';
import { environment } from '@env/environment';
import { ApiSuccess } from '@core/models/api-response.model';
import { SKIP_LOADING } from '@core/interceptors/loading.interceptor';
import { AppNotification } from '@shared/models/application.models';

/** Background calls skip the global progress bar. */
const quiet = () => ({ context: new HttpContext().set(SKIP_LOADING, true) });

@Injectable({ providedIn: 'root' })
export class NotificationApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl}/notifications`;

  unreadCount() {
    return this.http.get<ApiSuccess<{ count: number }>>(`${this.url}/unread-count`, quiet()).pipe(map((r) => r.data.count));
  }
  latest(limit = 10) {
    return this.http.get<ApiSuccess<AppNotification[]>>(this.url, { params: { page: 1, limit }, ...quiet() }).pipe(map((r) => r.data));
  }
  markRead(id: string) {
    return this.http.patch<ApiSuccess<unknown>>(`${this.url}/${id}/read`, {}, quiet());
  }
  markAllRead() {
    return this.http.post<ApiSuccess<{ updated: number }>>(`${this.url}/read-all`, {}, quiet());
  }
}
