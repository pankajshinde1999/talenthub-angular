/** Pill tone per status (text is always shown too — colour is never the only signal). */
export const JOB_STATUS_TONES: Record<string, 'ok' | 'warn' | 'error' | ''> = {
  OPEN: 'ok',
  PAUSED: 'warn',
  CLOSED: 'error',
  DRAFT: '',
};

export const EMAIL_STATUS_TONES: Record<string, 'ok' | 'warn' | 'error' | ''> = {
  SENT: 'ok',
  PENDING: 'warn',
  PROCESSING: 'warn',
  FAILED: 'error',
};
