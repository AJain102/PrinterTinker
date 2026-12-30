import name from '../data/name.json';

/** The loading screen, for the first page somebody opens. A nozzle prints the name while the page loads. Then the plate drops away and the name flies to where it stands on the page. */
const root = document.documentElement;
/** The shortest and the longest time it prints, in seconds. */
const [SHORT, LONG] = [1.9, 3];
/** One printed line: its side, then its lit top. */
const PLASTIC = [['#b9452b', 1.04], ['#f27a5b', 0.6]] as const;

type Line = { word: number; from: number; points: number[]; length: number };

export async function open() {
  // Too late: the page is already showing.
  if (!root.classList.contains('is-opening')) return;
  root.dataset.printing = '';
  const screen = document.querySelector<HTMLElement>('[data-opening]')!;
  const bed = screen.querySelector<HTMLElement>('.opening-bed')!;
  const nozzle = screen.querySelector<HTMLElement>('.opening-nozzle')!;
  const strand = screen.querySelector<HTMLElement>('.opening-strand')!;
  const readout = screen.querySelector<HTMLElement>('[data-percent]')!;
  const words = [...screen.querySelectorAll<HTMLElement>('.opening-word')];
  const tilt = getComputedStyle(screen).getPropertyValue('--tilt');

  let total = 0;
  const lines: Line[] = name.words.flatMap(({ paths }, word) => paths.map((points) => {
    let length = 0;
    for (let i = 2; i < points.length; i += 2) length += Math.hypot(points[i] - points[i - 2], points[i + 1] - points[i - 1]);
    return { word, from: (total += length) - length, points, length };
  }));
  const pens = words.map((word) => {
    const canvas = word.querySelector('canvas')!;
    const scale = (word.offsetHeight / name.height) * Math.min(devicePixelRatio, 2);
    canvas.width = Math.ceil(word.offsetWidth * (scale / (word.offsetHeight / name.height)));
    canvas.height = Math.ceil(name.height * scale);
    const pen = canvas.getContext('2d')!;
    pen.scale(scale, scale);
    pen.lineCap = pen.lineJoin = 'round';
    return pen;
  });

  let next = 0;
  let along = 0; // how much of the current line is printed
  /** Prints up to this distance and moves the nozzle there. */
  const printTo = (distance: number) => {
    let [x, y] = [0, 0];
    let line = lines[Math.min(next, lines.length - 1)];
    while (next < lines.length) {
      line = lines[next];
      const end = Math.min(line.length, distance - line.from);
      if (end <= along && along) break;
      const pen = pens[line.word];
      const { points } = line;
      const path = new Path2D();
      let walked = 0;
      let started = false;
      for (let i = 2; i < points.length && walked < end; i += 2) {
        const [ax, ay, bx, by] = points.slice(i - 2, i + 2);
        const size = Math.hypot(bx - ax, by - ay);
        const at = (d: number) => [ax + ((bx - ax) * d) / size, ay + ((by - ay) * d) / size] as const;
        if (size && walked + size > along) {
          if (!started) path.moveTo(...at(Math.max(0, along - walked)));
          started = true;
          [x, y] = at(Math.min(size, end - walked));
          path.lineTo(x, y);
        }
        walked += size;
      }
      for (const [color, width] of PLASTIC) {
        pen.strokeStyle = color;
        pen.lineWidth = name.line * width;
        pen.stroke(path);
      }
      along = end;
      if (end < line.length) break;
      next++;
      along = 0;
    }
    if (!x && !y) return;
    const word = words[line.word];
    const scale = word.offsetHeight / name.height;
    nozzle.style.visibility = 'visible';
    nozzle.style.transform = `translate(${word.offsetLeft + x * scale}px, ${word.offsetTop + y * scale}px) rotateX(calc(${tilt} * -1))`;
    // Straight up from the nozzle, wherever that is on the screen.
    const { left, width, top } = nozzle.getBoundingClientRect();
    strand.style.transform = `translate(calc(${left + width / 2}px - 50%), calc(${top + 2}px - 100%))`;
  };

  // [data-wait] says what an element matches once it is ready.
  const parts = [...document.querySelectorAll<HTMLElement>('[data-wait]')];
  let fonts = 0;
  document.fonts.ready.then(() => (fonts = 1));
  let skip = false;
  const skipped = () => (skip = true);
  const ways = ['pointerdown', 'keydown', 'wheel'];
  for (const way of ways) addEventListener(way, skipped, { passive: true });

  await new Promise<void>((done) => {
    const start = performance.now();
    let last = start;
    let shown = 0;
    const tick = (now: number) => {
      const spent = Math.max(0, now - start) / 1000;
      const dt = Math.min(0.1, Math.max(0, now - last) / 1000);
      last = now;
      const ready = fonts + +(document.readyState === 'complete') + parts.filter((el) => el.matches(el.dataset.wait!)).length;
      // While it waits for the page it slows down, so it never stands still.
      const goal = ready === parts.length + 2 || spent > LONG ? 1 : 1 - 0.5 * Math.exp(-spent);
      shown = skip || spent > LONG + 1 ? 1 : Math.min(1, shown + (dt / SHORT) * Math.min(1, Math.max(0.15, (goal - shown) * 6)));
      printTo(shown * total);
      readout.textContent = `${Math.round(shown * 100)}%`;
      if (shown < 1) requestAnimationFrame(tick);
      else done();
    };
    requestAnimationFrame(tick);
  });
  for (const way of ways) removeEventListener(way, skipped);
  await land(screen, bed, words);
}

/** The bed turns to face the visitor and its plate falls. Each word lands on the same word on the page: the big name on Home, the one in the header elsewhere. */
async function land(screen: HTMLElement, bed: HTMLElement, words: HTMLElement[]) {
  const target = document.querySelector<HTMLElement>('.hero-name') ?? document.querySelector<HTMLElement>('.site-header a')!;
  target.dataset.lands = '';
  root.classList.add('is-landing');
  root.classList.remove('is-opening');
  screen.classList.add('is-done');
  dispatchEvent(new Event('opened'));

  const texts = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
  const boxes: DOMRect[] = [];
  for (let text = texts.nextNode() as Text | null; text; text = texts.nextNode() as Text | null)
    for (const { index } of text.data.matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(text, index);
      range.setEnd(text, index + text.data.slice(index).search(/\s|$/));
      boxes.push(range.getBoundingClientRect());
    }

  const time = 900;
  const play = (el: Element, frames: Keyframe[], options: KeyframeAnimationOptions = {}) => el.animate(frames, { duration: time, fill: 'both', ...options });
  const swing = 'cubic-bezier(0.65, 0, 0.2, 1)';
  play(screen.querySelector('.opening-nozzle')!, [{ opacity: 1, translate: '0 0' }, { opacity: 1, translate: '0 -120vh' }], { duration: 450, easing: 'ease-in' });
  play(screen.querySelector('.opening-strand')!, [{ translate: '0 0' }, { translate: '0 -120vh' }], { duration: 250, easing: 'ease-in' });
  play(screen.querySelector('.opening-plate')!, [{ transform: 'none' }, { transform: 'translate3d(0, 130vh, -20rem) rotateX(-40deg)' }], { duration: 750, easing: 'cubic-bezier(0.6, 0, 0.9, 0.6)' });
  play(screen.querySelector('.opening-room')!, [{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: 250, easing: 'ease-in-out' });
  play(bed, [{ transform: getComputedStyle(bed).transform }, { transform: 'none' }], { easing: swing });
  const flights = words.map((word, i) => {
    const box = boxes[i];
    play(word.querySelector('canvas')!, [{ opacity: 1 }, { opacity: 0 }], { duration: 350, delay: 500 });
    play(word.querySelector('span')!, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 350 });
    return play(word, [
      { transform: 'none' },
      { transform: `translate(${box.left - word.offsetLeft}px, ${box.top - word.offsetTop}px) scale(${box.width / word.offsetWidth}, ${box.height / word.offsetHeight})` },
    ], { easing: swing });
  });
  await Promise.all(flights.map((flight) => flight.finished));
  root.classList.remove('is-landing');
  screen.remove();
}
