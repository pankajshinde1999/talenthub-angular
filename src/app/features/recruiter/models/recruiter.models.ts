import { CompanySize, EmploymentType, JobStatus, WorkMode } from '@shared/models/job.models';

export interface RecruiterJob {
  id: string;
  title: string;
  slug: string;
  description?: string;
  skills: string[];
  employmentType: EmploymentType;
  workMode: WorkMode;
  experience: { min: number; max: number };
  salary: { min: number; max: number; isDisclosed: boolean } | null;
  location: { city: string; state: string | null; lat: number; lng: number };
  openings: number;
  status: JobStatus;
  /** yyyy-mm-dd (India calendar date) */
  applicationDeadline: string | null;
  applicationsCount: number;
  viewsCount: number;
  publishedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface JobPayload {
  title: string;
  description: string;
  skills: string[];
  employmentType: EmploymentType;
  workMode: WorkMode;
  experience: { min: number; max: number };
  salary?: { min: number; max: number; isDisclosed: boolean } | null;
  location: { city: string; state?: string; lat: number; lng: number };
  openings: number;
  applicationDeadline?: string | null;
}

export type JobAction = 'publish' | 'pause' | 'close' | 'duplicate';

export type StatusCounts = Partial<Record<JobStatus, number>>;

export interface CompanyPayload {
  name?: string;
  website?: string | null;
  industry?: string;
  size?: CompanySize;
  description?: string | null;
  city?: string;
}

// ── Phase 4: reports ──
export interface RecruiterSummary {
  jobsByStatus: Record<JobStatus, number>;
  openJobs: number;
  newApplicants: number;
  applicationsLast7Days: number;
  inPipeline: number;
  todaysInterviews: {
    id: string;
    applicationId: string;
    scheduledAt: string;
    durationMinutes: number;
    round: number;
    mode: string;
    status: string;
    candidate: string;
    job: string;
  }[];
  topJobs: { id: string; title: string; status: JobStatus; applications: number; views: number; newApplicants: number }[];
}

export interface Funnel {
  jobId: string | null;
  total: number;
  current: Record<string, number>;
  reached: Record<string, number>;
  conversion: Record<string, number>;
}

export interface TimeToHire {
  overallAvgDays: number | null;
  hires: number;
  perJob: { jobId: string; title: string; avgDays: number; hires: number }[];
}

export const INDUSTRIES = [
  'Software',
  'IT Services',
  'Financial Services',
  'E-commerce',
  'Healthcare',
  'Education',
  'Manufacturing',
  'Logistics',
  'Consulting',
  'Other',
];
