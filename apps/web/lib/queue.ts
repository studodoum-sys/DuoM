// Runs work in `lanes` lines: in each, one starts when the one before it is done. An error does not stop the next.
export function queue(lanes = 1) {
  const last: Promise<unknown>[] = Array.from({ length: lanes }, () => Promise.resolve());
  let turn = 0;
  return <T>(run: () => Promise<T>): Promise<T> => {
    const i = turn++ % lanes;
    const mine = last[i].then(run);
    last[i] = mine.catch(() => {});
    return mine;
  };
}
