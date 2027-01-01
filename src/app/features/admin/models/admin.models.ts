import { Role } from '@core/auth/auth.models';
import { JobStatus } from '@shared/models/job.models';

export interface AdminOverview {
  jobsByStatus: Record<JobStatus, number>;
  applicationsPerDay: { day: string; count: number }[];
  applicationsLast30Days: number;
  applicationsByStage: Record<string, number>;
  topSkills: { skill: string; jobs: number }[];
  companies: { verified: number; unverified: number };
  usersByRole: Record<Role, number>;
  emails: Record<'PENDING' | 'PROCESSING' | 'SENT' | 'FAILED', number>;
}

export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  roles: Role[];
  company: { name: string; slug: string } | null;
  isActive: boolean;
  emailVerified: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AdminJob {
  id: string;
  title: string;
  slug: string;
  status: JobStatus;
  city: string | null;
  company: { name: string; slug: string; isVerified: boolean } | null;
  applicationsCount: number;
  viewsCount: number;
  publishedAt: string | null;
  createdAt: string;
}

export type EmailStatus = 'PENDING' | 'PROCESSING' | 'SENT' | 'FAILED';

export interface AdminEmail {
  id: string;
  to: string;
  template: string;
  status: EmailStatus;
  attempts: number;
  lastError: string | null;
  nextAttemptAt: string;
  sentAt: string | null;
  createdAt: string;
}
