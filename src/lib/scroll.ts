import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { onPause } from './idle';
import type { Stage } from './stage';

gsap.registerPlugin(ScrollTrigger);

const all = (selector: string, root: ParentNode = document) => [...root.querySelectorAll<HTMLElement>(selector)];
const part = gsap.utils.clamp(0, 1);

/** The section where one model is drawn, printed and then put to use while you scroll past. */
function build(section: HTMLElement) {
  const canvas = section.querySelector('canvas')!;
  const steps = all('[data-step]', section);
  const photo = section.querySelector<HTMLElement>('[data-photo]')!;
  let stage: Stage | undefined;
  let gone = false;
  let progress = 0;

  const show = () => {
    const step = progress < 0.3 ? 0 : progress < 0.68 ? 1 : 2;
    steps.forEach((el, i) => (el.dataset.step = i === step ? 'now' : i < step ? 'done' : 'next'));
    photo.toggleAttribute('data-on', progress > 0.86);
    stage?.setDraw(part(progress / 0.26));
    stage?.setProgress(part((progress - 0.3) / 0.36));
    // It is printed on its side. Stand it up before the photo shows it in use.
    const up = gsap.parseEase('power2.inOut')(part((progress - 0.7) / 0.12)) * (Math.PI / 2);
    stage?.setTip(up);
    stage?.setTurn(-0.7 + progress * 1.5);
  };
  // The 3D code is only fetched when the section is getting close. Phones wait for the first scroll, so two models never load at once.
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
  }, { rootMargin: matchMedia('(max-width: 1023px)').matches ? '-1px 0px' : '100% 0px' });
  near.observe(section);

  ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: 'bottom bottom',
    scrub: 0.6,
    animation: gsap.to({}, { duration: 1, onUpdate() { progress = this.progress(); show(); } }),
  });
  show();
  return () => {
    gone = true;
    near.disconnect();
    stage?.dispose();
  };
}

/** Everything tied to scrolling. Nothing runs for visitors who ask for less motion; the page is complete without it. */
export function init() {
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    // data-slide="-30": moves sideways by that share of its own width while its section goes by.
    for (const el of all('[data-slide]')) {
      const x = Number(el.dataset.slide);
      const top = el.closest('[data-hero]');
      gsap.fromTo(el, { xPercent: top ? 0 : x }, {
        xPercent: top ? x : 0,
        ease: 'none',
        scrollTrigger: top ? { trigger: top, start: 'top top+=64', end: 'bottom top', scrub: true } : { trigger: el, start: 'top bottom', end: 'top 55%', scrub: 0.4 },
      });
    }

    // Cards that pile up: the one below shrinks back a little as the next covers it.
    const cards = all('[data-card]');
    cards.slice(0, -1).forEach((card, i) =>
      gsap.to(card.firstElementChild, {
        scale: 0.93,
        ease: 'none',
        scrollTrigger: { trigger: cards[i + 1], start: 'top bottom', end: 'top top+=100', scrub: true },
      }),
    );

    // The machine on each card: its parts fly in and fit together while the card arrives, then it runs.
    const seen = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => target.classList.toggle('is-seen', isIntersecting)));
    for (const art of all('[data-art]')) {
      seen.observe(art);
      gsap
        .timeline({ scrollTrigger: { trigger: art.closest('[data-card]'), start: 'top 90%', end: 'top 25%', scrub: 0.5 } })
        .from([...art.querySelectorAll<SVGGElement>('[data-from]')], {
          x: (_, el) => Number(el.dataset.from.split(' ')[0]),
          y: (_, el) => Number(el.dataset.from.split(' ')[1]),
          rotation: (_, el) => Number(el.dataset.from.split(' ')[2]),
          transformOrigin: '50% 50%',
          ease: 'power3.out',
          duration: 1,
          stagger: 0.12,
        });
    }
    const unpause = onPause((paused) => document.documentElement.toggleAttribute('data-paused', paused));

    // A line that grows down the list, and dots that fill as it reaches them.
    for (const line of all('[data-line]'))
      gsap.from(line, { scaleY: 0, ease: 'none', scrollTrigger: { trigger: line.parentElement, start: 'top 60%', end: 'bottom 60%', scrub: 0.3 } });
    for (const el of all('[data-stop]')) ScrollTrigger.create({ trigger: el, start: 'top 60%', toggleClass: 'is-past', end: 'max' });

    // Photos print themselves the first time they come into view.
    const print = new IntersectionObserver((entries) => {
      let i = 0;
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        print.unobserve(target);
        (target as HTMLElement).style.setProperty('--wait', `${i++ * 90}ms`);
        target.classList.add('sheet-print');
      }
    });
    all('[data-print]').forEach((el) => print.observe(el));

    // Touch has no pointing, so a project shows its second photo while it crosses the middle of the screen.
    const peek = new IntersectionObserver((entries) => entries.forEach((e) => e.target.toggleAttribute('data-peek', e.isIntersecting)), { rootMargin: '-48% 0px -48% 0px' });
    if (matchMedia('(hover: none)').matches) all('.peek').forEach((el) => peek.observe(el.closest('a')!));

    const undo = all('[data-build]').map(build);
    return () => {
      print.disconnect();
      seen.disconnect();
      unpause();
      peek.disconnect();
      undo.forEach((run) => run());
    };
  });

  // The menu marks the section you are in.
  const links = all('header a[data-section]');
  for (const link of links) {
    const section = document.getElementById(link.dataset.section!);
    if (section) ScrollTrigger.create({ trigger: section, start: 'top 50%', end: 'bottom 50%', onToggle: ({ isActive }) => (isActive ? link.setAttribute('aria-current', 'true') : link.removeAttribute('aria-current')) });
  }
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}
