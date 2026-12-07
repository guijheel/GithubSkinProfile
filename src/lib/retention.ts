/**
 * Profile and repository audits are kept for 90 days, then purged by
 * `/api/cron/cleanup`. Kept out of the route module because Next only allows
 * HTTP handlers and route config to be exported from `route.ts`.
 */
export const AUDIT_RETENTION_DAYS = 90;
