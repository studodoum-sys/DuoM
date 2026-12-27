import { stepsEnabled } from "@/lib/step";

export function countStep(step: "copy" | "check" | "result"): void {
  if (stepsEnabled(Date.now())) {
    void Promise.resolve().then(() => fetch("/api/step", {
      method: "POST",
      body: step,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      keepalive: true,
    })).catch(() => {});
  }
}
