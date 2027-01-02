const START = Date.parse("2027-01-04T00:00:00+09:00");
export const stepsEnabled = (now: number) => now >= START;
export const stepNames = ["copy", "check", "result", "taste"] as const;
