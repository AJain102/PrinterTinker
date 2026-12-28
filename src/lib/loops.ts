import { onPause, paused, setPaused } from './idle';

/** The pause buttons. They stop everything that plays by itself, on every page. */
export function init() {
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-pause]')) {
    button.addEventListener('click', () => setPaused(!paused()));
    onPause((value) => (button.textContent = value ? 'Play animations' : 'Pause animations'));
  }
}
