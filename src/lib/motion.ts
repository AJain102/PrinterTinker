import { init as animations } from './animations';
import { init } from './pointer';
import { initTabs } from './tabs';

init();
animations();
initTabs();

const clock = document.querySelector<HTMLElement>('[data-clock]')!;
const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' });
const tick = () => (clock.textContent = time.format(new Date()));
tick();
setInterval(tick, 10_000);
