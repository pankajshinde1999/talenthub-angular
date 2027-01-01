export type Stage = 'APPLIED' | 'SCREENING' | 'INTERVIEW' | 'OFFER' | 'HIRED' | 'REJECTED' | 'WITHDRAWN';
export const STAGES: Stage[] = ['APPLIED', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED', 'REJECTED', 'WITHDRAWN'];
export const FLOW: Stage[] = ['APPLIED', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED'];
export const TERMINAL: Stage[] = ['HIRED', 'REJECTED', 'WITHDRAWN'];

export type InterviewMode = 'ONLINE' | 'ONSITE' | 'PHONE';
export type InterviewStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
export type Recommendation = 'STRONG_HIRE' | 'HIRE' | 'NO_HIRE' | 'STRONG_NO_HIRE';
export const RECOMMENDATIONS: Recommendation[] = ['STRONG_HIRE', 'HIRE', 'NO_HIRE', 'STRONG_NO_HIRE'];

export interface BoardCard {
  id: string;
  stage: Stage;
  position: number;
  rating: number | null;
  appliedAt: string;
  candidate: { id: string; fullName: string; email: string };
  profile: { headline?: string; totalExperienceYears?: number; city?: string };
  hasUpcomingInterview: boolean;
}
export type Board = Record<Stage, BoardCard[]>;

export interface InterviewFeedback {
  interviewer: { id: string; fullName: string };
  rating: number;
  recommendation: Recommendation;
  comments: string | null;
  at: string;
}

export interface Interview {
  id: string;
  applicationId: string;
  round: number;
  mode: InterviewMode;
  scheduledAt: string;
  durationMinutes: number;
  interviewers: { id: string; fullName: string }[];
  meetingLink: string | null;
  location: string | null;
  status: InterviewStatus;
  cancelReason: string | null;
  candidate: { id: string; fullName: string };
  job: { id: string; title: string; slug: string };
  company?: { name: string; slug: string };
  canReschedule: boolean;
  feedback?: InterviewFeedback[];
}

export interface MyApplication {
  id: string;
  stage: Stage;
  appliedAt: string;
  updatedAt: string;
  coverLetter: string | null;
  job: { id: string; title: string; slug: string; status: string; city: string | null };
  company: { name: string; slug: string; logoUrl: string | null };
  history: { stage: Stage; at: string }[];
  nextInterview: { scheduledAt: string; round: number; mode: InterviewMode } | null;
  canWithdraw: boolean;
}

export interface ApplicantDetail {
  id: string;
  stage: Stage;
  position: number;
  rating: number | null;
  appliedAt: string;
  coverLetter: string | null;
  job: { id: string; title: string; slug: string; status: string } | null;
  candidate: { id: string; fullName: string; email: string | null; phone: string | null };
  profile: {
    headline: string | null;
    city: string | null;
    totalExperienceYears: number | null;
    skills: { name: string; level: string | null }[];
    experience: { company: string; title: string; from: string; to: string | null; current: boolean; description: string | null }[];
    education: { institution: string; degree: string; field: string | null; startYear: number; endYear: number | null }[];
    expectedSalary: number | null;
    noticePeriodDays: number | null;
  } | null;
  resume: { originalName: string };
  history: { from: Stage | null; to: Stage; at: string; note: string | null; by: string | null }[];
  notes: { id: string; text: string; at: string; by: { id: string; fullName: string } }[];
  interviews: Interview[];
  allowedMoves: Stage[];
}

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  message: string | null;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface Recruiter {
  id: string;
  fullName: string;
  email: string;
  isMe: boolean;
}
