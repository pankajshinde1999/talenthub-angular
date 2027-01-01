import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { ApiService } from '@core/services/api.service';
import { UploadService } from '@shared/services/upload.service';
import { FileDownloadService } from '@shared/services/file-download.service';
import { JobCard, TopSkill } from '@shared/models/job.models';
import { Interview, MyApplication } from '@shared/models/application.models';
import { environment } from '@env/environment';
import { CandidateProfile, Completeness, ProfilePayload, ResumeMeta } from '../models/candidate.models';

/** HTTP only — candidate area endpoints. */
@Injectable({ providedIn: 'root' })
export class CandidateApi {
  private readonly api = inject(ApiService);
  private readonly uploader = inject(UploadService);
  private readonly downloader = inject(FileDownloadService);

  profile() {
    return this.api.get<CandidateProfile>('/candidate/profile').pipe(map((r) => r.data));
  }
  saveProfile(body: ProfilePayload) {
    return this.api.put<CandidateProfile>('/candidate/profile', body);
  }
  completeness() {
    return this.api.get<Completeness>('/candidate/profile/completeness').pipe(map((r) => r.data));
  }
  uploadResume(file: File) {
    return this.uploader.upload<{ resume: ResumeMeta; completeness: Completeness }>(
      `${environment.apiBaseUrl}/candidate/profile/resume`,
      file,
    );
  }
  downloadResume(fallbackName = 'resume.pdf') {
    return this.downloader.download(`${environment.apiBaseUrl}/candidate/profile/resume`, fallbackName);
  }
  savedJobs(page = 1, limit = 10) {
    return this.api.get<(JobCard & { savedAt: string })[]>('/candidate/saved-jobs', { page, limit });
  }
  unsave(jobId: string) {
    return this.api.delete(`/candidate/saved-jobs/${jobId}`);
  }
  // ── Phase 3 ──
  applications(page = 1, limit = 20) {
    return this.api.get<MyApplication[]>('/candidate/applications', { page, limit });
  }
  withdraw(id: string) {
    return this.api.post<{ id: string; stage: string }>(`/candidate/applications/${id}/withdraw`, {});
  }
  interviews() {
    return this.api.get<Interview[]>('/candidate/interviews').pipe(map((r) => r.data));
  }
  recommended(limit = 6) {
    return this.api.get<(JobCard & { matchPct: number })[]>('/jobs/recommended', { limit }).pipe(map((r) => r.data));
  }
  downloadIcs(interviewId: string) {
    return this.downloader.download(`${environment.apiBaseUrl}/interviews/${interviewId}/invite.ics`, 'interview.ics');
  }

  topSkills(limit = 40) {
    return this.api.get<TopSkill[]>('/jobs/top-skills', { limit }).pipe(map((r) => r.data));
  }
}
