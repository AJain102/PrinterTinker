import { useEffect, useRef, useState } from 'react';

/** The temple prints itself: partway on load, the rest as you scroll through the hero. */
export default function HeroPrint({ src, color }: { src: string; color: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let gone = false;
    let cleanup = () => {};
    (async () => {
      const [{ createStage }, { gsap }, { ScrollTrigger }] = await Promise.all([
        import('../lib/stage'),
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      const stage = await createStage(canvas.current!, { src, color, up: 'y' });
      if (gone) return stage.dispose();
      gsap.registerPlugin(ScrollTrigger);

      const START = 0.42;
      const state = { intro: 0, scroll: 0 };
      const draw = () => {
        const progress = state.intro * START + state.scroll * (1 - START);
        stage.setProgress(progress);
        stage.setTurn(-0.25 + state.scroll * 0.9);
        readout.current!.textContent = String(Math.round(progress * stage.height));
      };

      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const intro = gsap.to(state, { intro: 1, duration: still ? 0 : 2.4, ease: 'expo.out', onUpdate: draw, onComplete: draw });
      const scroll = gsap.to(state, {
        scroll: 1,
        ease: 'none',
        onUpdate: draw,
        scrollTrigger: { trigger: canvas.current!.closest('section'), start: 'top top', end: 'bottom bottom', scrub: still ? true : 0.5 },
      });
      cleanup = () => {
        intro.kill();
        scroll.scrollTrigger?.kill();
        scroll.kill();
        stage.dispose();
      };
    })().catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
      cleanup();
    };
  }, []);

  if (failed) return null;
  return (
    <>
      <canvas ref={canvas} role="img" aria-label="CAD model of a small Jain temple, half drawn in lines and half printed" className="absolute inset-0 h-full w-full" />
      <p className="label absolute right-5 bottom-6 text-right md:right-8 md:bottom-10">
        Miniature Jain temple
        <br />
        <span ref={readout}>0</span> of 793 mm printed
      </p>
    </>
  );
}
