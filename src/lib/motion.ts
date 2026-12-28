import { init as pointer } from './pointer';
import { init as loops } from './loops';

pointer();
loops();
// Safari on iPhone only shows pressed (:active) styles when the page listens for touches.
document.addEventListener('touchstart', () => {}, { passive: true });
