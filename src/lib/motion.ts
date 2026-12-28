import { onPause } from './idle';
import { init as loops } from './loops';
import { init as pointer } from './pointer';

pointer();
loops();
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
