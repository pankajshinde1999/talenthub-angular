export const environment = {
  production: true,
  // Served behind Nginx on the same origin → no CORS needed in production.
  apiBaseUrl: '/api/v1',
  appName: 'TalentHub',
  /** Dev-only helper link to the local inbox. Hidden in production. */
  mailpitUrl: null as string | null,
};
