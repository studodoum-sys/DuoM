import { appendFileSync } from "node:fs";
import { resolve } from "node:path";
import { api } from "../packages/cli/src/api.mjs";
import { check } from "./check.mjs";

try {
  const failOn = (process.env["INPUT_FAIL-ON"] || "high").trim().toLowerCase();
  if (!["high", "medium", "never"].includes(failOn)) throw new Error("fail-on must be high, medium or never.");
  const { out, summary, failed } = await check((path, send) => api(path, { ...send, from: "action" }), resolve(process.env.GITHUB_WORKSPACE ?? ".", process.env.INPUT_PATH || "."), failOn);
  console.log(out.join("\n"));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  if (failed) process.exitCode = 1;
} catch (e) {
  const git = e.status !== undefined ? "Could not list the repository's files. Add actions/checkout before this step." : e.message;
  console.log(`::error::DuoM Check: ${String(git).replace(/%/g, "%25").replace(/[\r\n]+/g, " ")}`);
  process.exitCode = 1;
}
