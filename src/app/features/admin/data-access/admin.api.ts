import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { ApiService } from '@core/services/api.service';
import { Company } from '@shared/models/job.models';
import { AdminEmail, AdminJob, AdminOverview, AdminUser } from '../models/admin.models';

/** HTTP only — admin endpoints. */
@Injectable({ providedIn: 'root' })
export class AdminApi {
  private readonly api = inject(ApiService);

  overview() {
    return this.api.get<AdminOverview>('/admin/reports/overview').pipe(map((r) => r.data));
  }

  companies(q: { verified?: 'true' | 'false'; search?: string; page?: number; limit?: number }) {
    return this.api.get<(Company & { owner: { fullName: string; email: string } | null })[]>('/admin/companies', { ...q });
  }
  verifyCompany(id: string, isVerified: boolean) {
    return this.api.patch<Company>(`/admin/companies/${id}/verify`, { isVerified });
  }

  users(q: { role?: string; active?: 'true' | 'false'; search?: string; page?: number; limit?: number }) {
    return this.api.get<AdminUser[]>('/admin/users', { ...q });
  }
  setUserActive(id: string, isActive: boolean) {
    return this.api.patch<{ id: string; isActive: boolean }>(`/admin/users/${id}/status`, { isActive });
  }

  jobs(q: { status?: string; search?: string; page?: number; limit?: number }) {
    return this.api.get<AdminJob[]>('/admin/jobs', { ...q });
  }
  closeJob(id: string, reason?: string) {
    return this.api.post<{ id: string; status: string }>(`/admin/jobs/${id}/close`, reason ? { reason } : {});
  }

  emails(q: { status?: string; search?: string; page?: number; limit?: number }) {
    return this.api.get<AdminEmail[]>('/admin/emails', { ...q });
  }
  retryEmail(id: string) {
    return this.api.post<{ id: string; status: string }>(`/admin/emails/${id}/retry`, {});
  }
}
