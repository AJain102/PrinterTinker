import { init as pointer } from './pointer';
import { init as scroll } from './scroll';
import { init as slides } from './slides';

pointer();
slides();
scroll();
// Safari on iPhone only shows pressed (:active) styles when the page listens for touches.
document.addEventListener('touchstart', () => {}, { passive: true });
