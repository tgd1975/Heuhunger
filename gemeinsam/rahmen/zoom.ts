import './zoom.css';

/** Kleine Abweichungen von 1 meldet der Browser auch ohne Zoom. */
const TOLERANZ = 1.01;
/** So schnell hintereinander gilt zweimal Tippen als Zoomgeste (ms), etwas großzügiger als in Safari. */
const DOPPELT = 400;
/** Was auf einen Klick wartet. Dort darf der erste Fingertipp nicht verschluckt werden. */
const KLICKBAR = 'a, button, dialog';
/** Dort verhindert Phaser jede Geste selbst und übergeht Berührungen, bei denen das schon jemand getan hat. */
const BILD = '#spiel canvas';

/** Hat jemand mit den Fingern in die Seite hineingezoomt? */
export function gezoomt(): boolean {
  return (window.visualViewport?.scale ?? 1) > TOLERANZ;
}

/**
 * Größe des Fensters ohne Zoom. In Safari schrumpft `innerWidth` beim Zoomen mit (webkit.org/b/174362),
 * das Spiel würde sich sonst in den Ausschnitt hineinverkleinern.
 */
export function fenstermasse(): { breit: number; hoch: number } {
  if (!gezoomt()) return { breit: window.innerWidth, hoch: window.innerHeight };
  const { clientWidth, clientHeight } = document.documentElement;
  return { breit: clientWidth, hoch: clientHeight };
}

/**
 * Verhindert, dass schnelles Tippen oder zwei Daumen in die Seite hineinzoomen. `touch-action: none` allein reicht nicht:
 * Safari beachtet es bei absolut gesetzten Elementen wie den Knöpfen nicht (webkit.org/b/218015).
 * Ist trotzdem gezoomt, geht alles auf, damit man mit zwei Fingern wieder herausfindet.
 */
export function sperreZoom(): void {
  window.visualViewport?.addEventListener('resize', () => {
    const wurzel = document.documentElement;
    if (wurzel.classList.contains('gezoomt') === gezoomt()) return;
    wurzel.classList.toggle('gezoomt', gezoomt());
    window.dispatchEvent(new Event('resize'));
  });

  // Am Fenster und beim Einfangen, also vor Phaser und den Knöpfen.
  const zuerst = { capture: true, passive: false };
  const lassFrei = (e: Event): void => {
    // Phaser verhindert auf seinem Bild jede Geste. Solange gezoomt ist, darf es das nicht.
    e.preventDefault = () => undefined;
  };
  window.addEventListener(
    'touchstart',
    (e) => {
      if (gezoomt()) lassFrei(e);
      else if (e.cancelable && !trifft(e, `${KLICKBAR}, ${BILD}`)) e.preventDefault();
    },
    zuerst,
  );
  window.addEventListener('touchmove', (e) => gezoomt() && lassFrei(e), zuerst);

  let zuletzt = -Infinity;
  window.addEventListener(
    'touchend',
    (e) => {
      const doppelt = e.timeStamp - zuletzt < DOPPELT;
      zuletzt = e.timeStamp;
      if (!doppelt || !e.cancelable || gezoomt()) return;
      if (!trifft(e, KLICKBAR)) return;
      // Ohne Zoomgeste gibt es auch keinen Klick, darum kommt er von hier.
      e.preventDefault();
      trifft(e, 'a, button')?.click();
    },
    zuerst,
  );
  // Zwei Finger: Das Ereignis gibt es nur in Safari. Am Mac kommt es vom Trackpad, dort stört der Zoom nicht.
  if (navigator.maxTouchPoints) window.addEventListener('gesturestart', (e) => gezoomt() || e.preventDefault(), zuerst);
}

function trifft(e: Event, auswahl: string): HTMLElement | null {
  return (e.target as Element).closest<HTMLElement>(auswahl);
}
