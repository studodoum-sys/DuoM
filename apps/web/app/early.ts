// Runs in <head>, before every other script. Until React has taken over the page (a second or two, longer on a slow phone) a button
// does nothing and the press is lost: this keeps what the visitor did and does it, in order, once I18nProvider says the page is ready.
// - Left alone, because they work without React: links, and forms with an address or a server action (both have an "action").
//   A link that asks first, before a server with a high risk signal, carries data-ask and waits for its question.
// - keep: a button pressed three times in a row out of impatience counts once; first tab, second tab, first tab ends on the first.
// - tell: React only sees a change of the value, and it starts with what was typed already, so the value goes away and comes back.
//   The page may have drawn the field again and emptied it by then, so what was typed is remembered.
// - told: a Korean or Japanese syllable still being typed would be cut off by that, so it is finished first.
// - next: one at a time, so the page shows what the last one did before the next. Parts of a page (the header) come to life a little later than the
//   page itself; React marks an element it has taken over (live). If it ever marks them another way, two seconds are waited instead.
export const EARLY = `(function () {
  var on = true, todo = [], typing = null;
  function keep(e, el, act) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    var x = todo[todo.length - 1];
    if (!x || x[0] !== el || x[1] !== act) todo.push(x = [el, act]);
    x[2] = el.value;
  }
  function press(el) { el.click(); }
  function send(form) { form.requestSubmit(); }
  function fire(el, name) { el.dispatchEvent(new Event(name, { bubbles: true })); }
  function tell(el, was) {
    if (el.tagName === "SELECT") el.value = was;
    if (el.tagName === "SELECT" || el.type === "file") return fire(el, "change");
    var typed = el.value || was, set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set;
    set.call(el, ""); fire(el, "input");
    set.call(el, typed); fire(el, "input");
  }
  function told(el, was) {
    if (typing === el) el.addEventListener("compositionend", function () { setTimeout(tell, 0, el, was); }, { once: true });
    else tell(el, was);
  }
  addEventListener("compositionstart", function (e) { typing = e.target; }, true);
  addEventListener("compositionend", function () { typing = null; }, true);
  addEventListener("input", function (e) { if (on && "value" in e.target) keep(null, e.target, told); }, true);
  addEventListener("submit", function (e) { if (on && !e.target.hasAttribute("action")) keep(e, e.target, send); }, true);
  addEventListener("click", function (e) {
    var el = on && e.target.closest && e.target.closest("button, a, input");
    if (!el) return;
    if (el.tagName === "A" ? el.hasAttribute("data-ask") : el.tagName === "INPUT" ? /^(checkbox|radio)$/.test(el.type) : !(el.form && el.type === "submit")) keep(e, el, press);
  }, true);
  function live(el) { return Object.keys(el).some(function (k) { return k.indexOf("__react") === 0; }); }
  window.pageReady = function () {
    on = false;
    setTimeout(function next(waited) {
      var x = todo[0];
      if (!x) return;
      if (x[0].isConnected && !live(x[0]) && waited < 2000) return setTimeout(next, 50, waited + 50);
      todo.shift();
      if (x[0].isConnected) x[1](x[0], x[2]);
      setTimeout(next, 0, 0);
    }, 0, 0);
  };
})()`;

declare global {
  interface Window {
    pageReady?: () => void;
  }
}
