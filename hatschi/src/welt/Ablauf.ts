import { Roboter } from './Roboter';
import type { Welt } from './Welt';
import { BREIT, FELD, WERTE } from './werte';

const W = WERTE.ablauf;

/** Der Lauf des Levels: spielen, trödeln, sammeln, fertig oder gescheitert. */
export class Ablauf {
  phase: 'spielt' | 'sammelt' | 'geschafft' | 'gescheitert' = 'spielt';
  roboter?: Roboter;
  /** Wie lange schon getrödelt wird */
  troedelt = 0;
  /** Restliche Schritte beim Sammeln */
  rest = 0;

  constructor(private readonly welt: Welt) {}

  schritt(): void {
    if (this.phase === 'spielt') this.spiele();
    else if (this.phase === 'sammelt') this.sammle();
  }

  /** Nach einem Zusammenstoß lässt er einen wieder eine Weile in Ruhe. */
  schickRoboterWeg(): void {
    if (this.roboter) this.welt.melde({ art: 'roboter', kommt: false });
    this.roboter = undefined;
    this.troedelt = 0;
  }

  private spiele(): void {
    const { welt } = this;
    if (welt.karte.daten.bonus) return this.bonus();
    if (!welt.gegner.length) {
      this.schickRoboterWeg();
      this.phase = 'sammelt';
      this.rest = welt.karte.daten.sammelZeit ?? W.sammelZeit;
      welt.melde({ art: 'sauber' });
      return;
    }
    if (welt.figuren.every((f) => f.zustand === 'draussen')) {
      this.phase = 'gescheitert';
      welt.melde({ art: 'gescheitert' });
      return;
    }
    this.troedelt++;
    const { troedelZeit, roboterDaheim } = welt.karte.daten;
    const zeit = roboterDaheim ? WERTE.roboter.daheimNach - W.roboterNach : (troedelZeit ?? W.troedelZeit);
    if (this.troedelt === zeit && !roboterDaheim) welt.melde({ art: 'beeil' });
    if (this.troedelt === zeit + W.roboterNach) {
      this.roboter = new Roboter();
      welt.melde({ art: 'roboter', kommt: true });
    }
    this.roboter?.schritt(welt.figuren, [...welt.bad.blasen], (b) => {
      welt.bad.entferne(b);
      welt.melde({ art: 'schluckt', x: b.x, y: b.y });
    });
  }

  /** Zwanzig Sekunden nur sammeln. Von oben kommt Salat nach. */
  private bonus(): void {
    const { welt } = this;
    const { dauer, regenAlle, regenBis } = WERTE.bonus;
    this.rest = Math.max(0, dauer - welt.zeit);
    if (welt.zeit < regenBis && welt.zeit % regenAlle === 0) welt.beute.regneSalat(FELD * 2 + welt.zufall() * (BREIT - FELD * 4));
    if (this.rest > 0 && (welt.beute.futter.length || welt.zeit < regenBis)) return;
    this.phase = 'geschafft';
    welt.melde({ art: 'geschafft' });
  }

  private sammle(): void {
    const { beute } = this.welt;
    // Liegt nichts mehr herum, muss auch niemand warten.
    if (!beute.fliegende.length && !beute.futter.some((f) => !f.bleibt)) this.rest = Math.min(this.rest, W.sammelRest);
    if (--this.rest > 0) return;
    this.phase = 'geschafft';
    this.welt.melde({ art: 'geschafft' });
  }
}
