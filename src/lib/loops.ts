import { gsap } from 'gsap';
import { onPause, paused, setPaused } from './idle';
import type { Stage } from './stage';

const all = (selector: string, root: ParentNode = document) => [...root.querySelectorAll<HTMLElement>(selector)];
const part = gsap.utils.clamp(0, 1);

/** Runs an animation while `el` can be seen and nobody pressed pause. Scrolling never moves it forward or back. */
function whileSeen(el: Element, animation: gsap.core.Animation) {
  let seen = false;
  let stopped = true;
  const obey = () => animation.paused(stopped || !seen);
  const observer = new IntersectionObserver(([entry]) => ((seen = entry.isIntersecting), obey()));
  observer.observe(el);
  const forget = onPause((value) => ((stopped = value), obey()));
  return () => (observer.disconnect(), forget());
}

/** One model is drawn, printed, stood up and put to use. Then it starts over. */
function build(section: HTMLElement) {
  const canvas = section.querySelector('canvas')!;
  const steps = all('[data-step]', section);
  const photo = section.querySelector<HTMLElement>('[data-photo]')!;
  const now = { progress: paused() ? 1 : 0 };
  let stage: Stage | undefined;
  let stop = () => {};
  let gone = false;

  const show = () => {
    const { progress } = now;
    const step = progress < 0.3 ? 0 : progress < 0.68 ? 1 : 2;
    steps.forEach((el, i) => (el.dataset.step = i === step ? 'now' : i < step ? 'done' : 'next'));
    photo.toggleAttribute('data-on', progress > 0.86);
    stage?.setDraw(part(progress / 0.26));
    stage?.setProgress(part((progress - 0.3) / 0.36));
    // It is printed on its side. Stand it up before the photo shows it in use.
    stage?.setTip(gsap.parseEase('power2.inOut')(part((progress - 0.7) / 0.12)) * (Math.PI / 2));
    stage?.setTurn(-0.7 + progress * 1.5);
  };
  // The 3D code is only fetched when the section is getting close.
  const near = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    near.disconnect();
    try {
      const { createStage } = await import('./stage');
      const made = await createStage(canvas, { src: canvas.dataset.src!, color: canvas.dataset.color! });
      if (gone) return made.dispose();
      stage = made;
      show();
    } catch (error) {
      console.error(error); // no WebGL: the words and the photo still tell the story
    }
    const loop = gsap.fromTo(now, { progress: 0 }, { progress: 1, duration: 12, ease: 'none', repeat: -1, repeatDelay: 3.5, onUpdate: show, paused: true, immediateRender: false });
    if (!gone) stop = whileSeen(section, loop);
  }, { rootMargin: '25% 0px' });
  near.observe(section);
  show();
  return () => {
    gone = true;
    near.disconnect();
    stop();
    stage?.dispose();
  };
}

/** A team machine: its parts fly in and fit together, it runs for a while, then it comes apart again. */
function assemble(art: HTMLElement) {
  const at = (i: number) => (_: number, el: HTMLElement) => Number(el.dataset.from!.split(' ')[i]);
  const apart = { x: at(0), y: at(1), rotation: at(2), transformOrigin: '50% 50%' };
  const parts = all('[data-from]', art);
  const loop = gsap
    .timeline({ repeat: -1, paused: true })
    .fromTo(parts, apart, { x: 0, y: 0, rotation: 0, duration: 1.2, ease: 'power3.out', stagger: 0.12, immediateRender: false })
    .to(parts, { ...apart, duration: 0.9, ease: 'power3.in', stagger: 0.06 }, '+=6');
  return whileSeen(art, loop);
}

/** Every couple of seconds one of the projects on screen prints its second photo over the first, then takes it back. */
function swapPhotos(list: HTMLElement) {
  const seen = new Set<HTMLElement>();
  const observer = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => seen[isIntersecting ? 'add' : 'delete'](target as HTMLElement)), { threshold: 0.6 });
  all('a:has(.peek)', list).forEach((a) => observer.observe(a));
  let last: HTMLElement | undefined;
  const swap = () => {
    last?.removeAttribute('data-peek');
    const others = [...seen].filter((a) => a !== last && !a.matches(':hover'));
    last = others.length ? gsap.utils.random(others) : undefined;
    last?.setAttribute('data-peek', '');
  };
  const stop = whileSeen(list, gsap.timeline({ repeat: -1, repeatDelay: 2.6, onRepeat: swap, paused: true }).to({}, { duration: 0.1 }));
  return () => (observer.disconnect(), stop());
}

/** The two halves of the name move apart to let the next 3D print through. PrintShow says when. */
function splitName(name: HTMLElement) {
  const [left, right] = [...name.children];
  const split = gsap
    .timeline({ paused: true })
    .to(left, { xPercent: -22, duration: 0.8, ease: 'power3.inOut' })
    .to(right, { xPercent: 22, duration: 0.8, ease: 'power3.inOut' }, 0)
    .to([left, right], { xPercent: 0, duration: 1.2, ease: 'expo.out' }, 1);
  const go = () => split.restart();
  document.addEventListener('nextprint', go);
  return () => document.removeEventListener('nextprint', go);
}

/** Everything that plays by itself. Nothing runs for visitors who ask for less motion; every page is complete without it. */
export function init() {
  onPause((value) => document.documentElement.toggleAttribute('data-paused', value));
  for (const button of all('[data-pause]')) {
    button.addEventListener('click', () => setPaused(!paused()));
    onPause((value) => (button.textContent = value ? 'Play animations' : 'Pause animations'));
  }
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    const undo = [
      ...all('[data-split]').map(splitName),
      ...all('[data-build]').map(build),
      ...all('[data-art]').map(assemble),
      ...all('[data-gallery]').map(swapPhotos),
    ];
    return () => undo.forEach((run) => run());
  });
}
