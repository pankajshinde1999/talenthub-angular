import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { ApiService } from '@core/services/api.service';
import { PageMeta } from '@core/models/api-response.model';
import { UploadService } from '@shared/services/upload.service';
import { FileDownloadService } from '@shared/services/file-download.service';
import {
  ApplicantDetail,
  Board,
  Interview,
  InterviewMode,
  Recommendation,
  Recruiter,
  Stage,
} from '@shared/models/application.models';

export interface SchedulePayload {
  round: number;
  mode: InterviewMode;
  /** UTC ISO string */
  scheduledAt: string;
  durationMinutes: number;
  interviewerIds: string[];
  meetingLink?: string;
  location?: string;
}
import { Company, JobStatus, TopSkill } from '@shared/models/job.models';
import { environment } from '@env/environment';
import {
  CompanyPayload,
  Funnel,
  JobAction,
  JobPayload,
  RecruiterJob,
  RecruiterSummary,
  StatusCounts,
  TimeToHire,
} from '../models/recruiter.models';

/** HTTP only — recruiter area endpoints (always scoped to the recruiter's company by the API). */
@Injectable({ providedIn: 'root' })
export class RecruiterApi {
  private readonly api = inject(ApiService);
  private readonly uploader = inject(UploadService);
  private readonly downloader = inject(FileDownloadService);

  // company
  company() {
    return this.api.get<Company>('/companies/me').pipe(map((r) => r.data));
  }
  updateCompany(body: CompanyPayload) {
    return this.api.patch<Company>('/companies/me', body);
  }
  uploadLogo(file: File) {
    return this.uploader.upload<{ logoUrl: string }>(`${environment.apiBaseUrl}/companies/me/logo`, file);
  }

  // jobs
  jobs(q: { status?: JobStatus; search?: string; page?: number; limit?: number }) {
    return this.api.get<RecruiterJob[]>('/recruiter/jobs', { ...q }).pipe(
      map((r) => ({ items: r.data, meta: r.meta as (PageMeta & { counts: StatusCounts }) | undefined })),
    );
  }
  job(id: string) {
    return this.api.get<RecruiterJob>(`/recruiter/jobs/${id}`).pipe(map((r) => r.data));
  }
  createJob(body: JobPayload) {
    return this.api.post<RecruiterJob>('/recruiter/jobs', body);
  }
  updateJob(id: string, body: Partial<JobPayload>) {
    return this.api.patch<RecruiterJob>(`/recruiter/jobs/${id}`, body);
  }
  action(id: string, action: JobAction) {
    return this.api.post<RecruiterJob>(`/recruiter/jobs/${id}/${action}`, {});
  }

  // ── Phase 3: pipeline ──
  board(jobId: string) {
    return this.api.get<Board>(`/recruiter/jobs/${jobId}/board`).pipe(map((r) => r.data));
  }
  move(id: string, body: { toStage: Stage; beforeId: string | null; afterId: string | null; note?: string }) {
    return this.api.patch<{ id: string; stage: Stage; position: number }>(`/recruiter/applications/${id}/move`, body);
  }
  rate(id: string, rating: number | null) {
    return this.api.patch<{ id: string; rating: number | null }>(`/recruiter/applications/${id}/rating`, { rating });
  }
  addNote(id: string, text: string) {
    return this.api.post<ApplicantDetail['notes'][number]>(`/recruiter/applications/${id}/notes`, { text });
  }
  applicant(id: string) {
    return this.api.get<ApplicantDetail>(`/recruiter/applications/${id}`).pipe(map((r) => r.data));
  }
  downloadResume(id: string, fallback = 'resume.pdf') {
    return this.downloader.download(`${environment.apiBaseUrl}/recruiter/applications/${id}/resume`, fallback);
  }
  bulkReject(jobId: string, ids: string[], reason?: string) {
    return this.api.post<{ rejected: number; skipped: number }>(`/recruiter/jobs/${jobId}/applications/bulk-reject`, {
      ids,
      ...(reason ? { reason } : {}),
    });
  }

  // ── Phase 3: interviews ──
  recruiters() {
    return this.api.get<Recruiter[]>('/companies/me/recruiters').pipe(map((r) => r.data));
  }
  schedule(applicationId: string, body: SchedulePayload) {
    return this.api.post<Interview>(`/recruiter/applications/${applicationId}/interviews`, body);
  }
  reschedule(id: string, body: Partial<Omit<SchedulePayload, 'round'>>) {
    return this.api.patch<Interview>(`/recruiter/interviews/${id}`, body);
  }
  cancelInterview(id: string, reason?: string) {
    return this.api.post<{ id: string; status: string }>(`/recruiter/interviews/${id}/cancel`, reason ? { reason } : {});
  }
  feedback(id: string, body: { rating: number; recommendation: Recommendation; comments?: string }) {
    return this.api.post<Interview>(`/recruiter/interviews/${id}/feedback`, body);
  }
  calendar(from: Date, to: Date) {
    return this.api
      .get<Interview[]>('/recruiter/interviews', { from: from.toISOString(), to: to.toISOString() })
      .pipe(map((r) => r.data));
  }
  downloadIcs(id: string) {
    return this.downloader.download(`${environment.apiBaseUrl}/interviews/${id}/invite.ics`, 'interview.ics');
  }

  // ── Phase 4: reports ──
  summary() {
    return this.api.get<RecruiterSummary>('/recruiter/reports/summary').pipe(map((r) => r.data));
  }
  funnel(jobId?: string) {
    return this.api.get<Funnel>('/recruiter/reports/funnel', jobId ? { jobId } : undefined).pipe(map((r) => r.data));
  }
  timeToHire() {
    return this.api.get<TimeToHire>('/recruiter/reports/time-to-hire').pipe(map((r) => r.data));
  }

  topSkills(limit = 40) {
    return this.api.get<TopSkill[]>('/jobs/top-skills', { limit }).pipe(map((r) => r.data));
  }
}
