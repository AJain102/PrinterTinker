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

/** Everything that plays by itself. Nothing runs for visitors who ask for less motion; every page is complete without it. */
export function init() {
  onPause((value) => document.documentElement.toggleAttribute('data-paused', value));
  for (const button of all('[data-pause]')) {
    button.addEventListener('click', () => setPaused(!paused()));
    onPause((value) => (button.textContent = value ? 'Play animations' : 'Pause animations'));
  }
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    const undo = all('[data-build]').map(build);
    return () => undo.forEach((run) => run());
  });
}
