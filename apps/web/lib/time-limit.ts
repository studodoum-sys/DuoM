import { Script } from "node:vm";

const script = new Script("run()");

// Runs `run` and stops it after ms. Package code is written by strangers, and one file made for it kept the parser or a
// pattern busy for hours, with every visitor waiting: a timer cannot help there, because nothing else gets a turn. Node can
// stop such work only from outside, which vm's own timeout does. `run` must not be async, or change anything it shares.
export function timeLimit<T>(ms: number, run: () => T): T {
  const out: { value?: { v: T } } = {};
  script.runInNewContext({ run: () => void (out.value = { v: run() }) }, { timeout: Math.max(1, Math.ceil(ms)) });
  if (!out.value) throw new Error("nothing came back");
  return out.value.v;
}
// Not instanceof: the error comes from vm's own world, where Object is another one.
export const timedOut = (e: unknown) => typeof e === "object" && e !== null && "code" in e && e.code === "ERR_SCRIPT_EXECUTION_TIMEOUT";
