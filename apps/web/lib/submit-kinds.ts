// On its own so the form does not pull the server lookups (lib/submit.ts) into the browser.
export const SUBMIT_KINDS = ["npm", "pypi", "remote"] as const;
export type SubmitKind = (typeof SUBMIT_KINDS)[number];
