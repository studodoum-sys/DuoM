// One start per user action, even when it takes several requests to get an answer.
// The closure stays with the check while it is retried or its tab is hidden.
export function startCheck(send: (step: "check" | "result") => void) {
  send("check");
  let seen = false;
  return {
    seen() {
      if (seen) return;
      seen = true;
      send("result");
    },
  };
}

export function observeResult(heading: Element, seen: () => void) {
  let active = true;
  let visible = false;
  const stop = () => {
    active = false;
    observer.disconnect();
    document.removeEventListener("visibilitychange", update);
  };
  const update = () => {
    if (active && visible && document.visibilityState === "visible") {
      stop();
      seen();
    }
  };
  const observer = new IntersectionObserver((entries) => {
    visible = (entries.at(-1)?.intersectionRatio ?? 0) >= 0.5;
    update();
  }, { threshold: 0.5 });
  observer.observe(heading);
  document.addEventListener("visibilitychange", update);
  return stop;
}
