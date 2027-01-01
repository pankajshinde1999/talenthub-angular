import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { ApiService } from '@core/services/api.service';
import { CompanyPage, JobCard, JobDetail, JobSearchQuery, TopSkill } from '@shared/models/job.models';

/** HTTP only — public job board endpoints. */
@Injectable({ providedIn: 'root' })
export class PublicJobsApi {
  private readonly api = inject(ApiService);

  search(q: JobSearchQuery) {
    return this.api.get<JobCard[]>('/jobs', { ...q });
  }
  detail(slug: string) {
    return this.api.get<JobDetail>(`/jobs/${encodeURIComponent(slug)}`).pipe(map((r) => r.data));
  }
  similar(slug: string) {
    return this.api.get<JobCard[]>(`/jobs/${encodeURIComponent(slug)}/similar`).pipe(map((r) => r.data));
  }
  topSkills(limit = 20) {
    return this.api.get<TopSkill[]>('/jobs/top-skills', { limit }).pipe(map((r) => r.data));
  }
  /** Candidate only — POST /jobs/:jobId/apply */
  apply(jobId: string, coverLetter?: string) {
    return this.api.post<{ id: string; jobId: string; stage: string; appliedAt: string }>(`/jobs/${jobId}/apply`, {
      ...(coverLetter ? { coverLetter } : {}),
    });
  }
  /** Candidate only — the résumé that will be snapshotted into the application. */
  myResume() {
    return this.api
      .get<{ resume: { originalName: string; sizeBytes: number; uploadedAt: string } | null }>('/candidate/profile')
      .pipe(map((r) => r.data.resume));
  }
  company(slug: string) {
    return this.api.get<CompanyPage>(`/companies/${encodeURIComponent(slug)}`).pipe(map((r) => r.data));
  }
}
