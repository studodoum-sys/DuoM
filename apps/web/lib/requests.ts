// Report reasons, in the order the form lists them. Labels live in the dictionaries (t.request.reasons).
export const REPORT_REASONS = ["malicious", "wrongSignal", "license", "impersonation", "takedown", "privacy", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

// The number a reporter quotes back: R-000123.
export const ticket = (id: number) => `R-${String(id).padStart(6, "0")}`;
