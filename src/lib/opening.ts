/** Runs the loading screen, which only shows the first time the website is opened. The name fills up like a print until the page and its first 3D scene are ready. */
const root = document.documentElement;
/** The shortest it shows, in seconds, so it never just flashes, and the longest it can hold up a slow connection. */
const [SHORT, LONG] = [0.9, 2.2];

export function init() {
  if (!root.classList.contains('is-opening')) return;
  const screen = document.querySelector<HTMLElement>('[data-opening]')!;
  const readout = screen.querySelector<HTMLElement>('[data-percent]')!;
  // [data-wait] says what an element matches once it is ready.
  const parts = [...document.querySelectorAll<HTMLElement>('[data-wait]')];
  const total = parts.length + 2;
  const start = performance.now();
  let fonts = 0;
  let shown = 0;
  let last = start;
  document.fonts.ready.then(() => (fonts = 1));

  const tick = (now: number) => {
    const spent = (now - start) / 1000;
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
    last = now;
    const done = fonts + +(document.readyState === 'complete') + parts.filter((el) => !el.dataset.wait || el.matches(el.dataset.wait)).length;
    const late = spent > LONG;
    // While it waits for the next part it creeps on, so it never looks stuck.
    const goal = late || done === total ? 1 : (done + 0.8 * (1 - Math.exp(-spent / 2))) / total;
    shown = late ? 1 : Math.max(shown, Math.min(goal, shown + dt / SHORT));
    screen.style.setProperty('--done', `${shown}`);
    readout.textContent = `${Math.round(shown * 100)}%`;
    if (shown < 1) return requestAnimationFrame(tick);
    screen.classList.add('is-done');
    root.classList.remove('is-opening');
    dispatchEvent(new Event('opened'));
    setTimeout(() => screen.remove(), 1000);
  };
  requestAnimationFrame(tick);
}
