import { onPause } from './idle';
import { init as loops } from './loops';
import { init as night } from './night';
import { init as opening } from './opening';
import { init as pointer } from './pointer';
import { init as reveal } from './reveal';
import { init as trail } from './trail';

opening();
pointer();
loops();
night();
reveal();
trail();
onPause((value) => document.documentElement.toggleAttribute('data-paused', value));
// Safari on iPhone only shows pressed (:active) styles when the page listens for touches.
document.addEventListener('touchstart', () => {}, { passive: true });

// The picture of the model somebody opens travels to the model's own page, and back again.
const name = (path: string) => path.match(/\/models\/([^/]+)\/$/)?.[1];
const picture = (slug?: string) => slug && document.querySelector<HTMLElement>(`[data-model="${slug}"]`);
const tag = (event: { viewTransition: ViewTransition | null }, slug?: string) => {
  const el = event.viewTransition && picture(slug);
  if (!el) return;
  el.style.viewTransitionName = 'model';
  event.viewTransition!.finished.finally(() => (el.style.viewTransitionName = ''));
};
addEventListener('pageswap', (e) => e.activation?.entry.url && tag(e, name(new URL(e.activation.entry.url).pathname) ?? name(location.pathname)));
addEventListener('pagereveal', (e) => {
  const from = window.navigation?.activation?.from?.url;
  tag(e, name(location.pathname) ?? (from ? name(new URL(from).pathname) : undefined));
});

// Fetch the page behind a link as soon as the pointer or finger is on it. Browsers with speculation rules already do this from the head.
if (!HTMLScriptElement.supports?.('speculationrules')) {
  const fetched = new Set([location.pathname]);
  const ahead = ({ target }: Event) => {
    const link = (target as Element).closest?.<HTMLAnchorElement>('a[href]');
    if (!link || link.origin !== location.origin || !link.pathname.endsWith('/') || fetched.has(link.pathname)) return;
    fetched.add(link.pathname);
    fetch(link.pathname, { priority: 'low' }).catch(() => {});
  };
  for (const type of ['pointerover', 'touchstart']) document.addEventListener(type, ahead, { passive: true });
}
// The 3D code is the largest download. Once this page is done, get it ready for the next one.
const idle = window.requestIdleCallback ?? ((run: () => void) => setTimeout(run, 1500));
if (!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData) addEventListener('load', () => idle(() => void import('../viewer/Scene')));
