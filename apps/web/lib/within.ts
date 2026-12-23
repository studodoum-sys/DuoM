// The promise's value, or null after ms. A fetch needs this next to its abort signal: on a busy server Node can lose a
// compressed answer for good (it neither arrives nor fails, whatever the signal says), and inside "use cache" every
// later visitor would wait for that same answer.
export function within<T>(ms: number, p: Promise<T>): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([p, new Promise<null>((done) => { timer = setTimeout(done, ms, null); })]).finally(() => clearTimeout(timer));
}
