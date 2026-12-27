import daten from '../../daten/gespraech.json';
import { geraeusch } from '../../../gemeinsam/ton';
import type { Eingabe } from '../welt/typen';
import type { Welt } from '../welt/Welt';
import type { Gespraech } from './Gespraech';
import type { Weltbild } from './Weltbild';

const zwischen = (von: number, bis: number): number => von + Math.random() * (bis - von);

/** Was die beiden tun, wenn gerade niemand etwas von ihnen will. Ändert nichts an der Simulation. */
export class Eigenheiten {
  private ruhe = 0;
  private wieOft = 0;
  private tuer: number;
  private danach = -1;

  constructor(
    private readonly welt: Welt,
    private readonly bild: Weltbild,
    private readonly gespraech: Gespraech,
  ) {
    this.tuer = welt.level.welt === 'kueche' ? zwischen(daten.kuehlschrank.von, daten.kuehlschrank.bis) : Infinity;
  }

  zeichne(dt: number, e: Eingabe): void {
    const tutWas = e.links || e.rechts || e.hoch || e.runter || e.sprung || e.sinn || e.fressen;
    this.ruhe = tutWas ? 0 : this.ruhe + dt;
    if (this.ruhe > daten.leerlaufSekunden) this.langeweile();
    this.kuehlschrank(dt);
  }

  private langeweile(): void {
    this.ruhe = 0;
    this.wieOft++;
    const [m, b] = [this.welt.hole('muffin'), this.welt.hole('brownie')];
    const beisammen = m && b && !this.welt.getrennt && Math.abs(m.x - b.x) < 60 && Math.abs(m.y - b.y) < 24;
    if (beisammen && this.wieOft % daten.mopsenJedes === 1) {
      // Brownie frisst Muffin etwas vor der Nase weg.
      this.zeige('brownie', 'fressen', 1.4);
      geraeusch('biss');
      this.bild.effekte.halme((m.x + b.x) / 2 + 13, m.y + 6, 7);
      this.gespraech.spruch('muffin', 'gemopst', true);
      this.gespraech.spruch('brownie', 'gemopst', true);
      return;
    }
    this.gespraech.spruch(this.welt.figur.wer, 'leerlauf');
  }

  /** In der Küche geht irgendwo die Kühlschranktür. Muffin zuckt und tut danach, als wäre nichts. */
  private kuehlschrank(dt: number): void {
    const m = this.welt.hole('muffin');
    if (!m) return;
    this.tuer -= dt;
    if (this.tuer <= 0 && m.aufBoden && Math.abs(m.vx) < 1 && m.haltung === 'normal') {
      this.tuer = zwischen(daten.kuehlschrank.von, daten.kuehlschrank.bis);
      if (!this.gespraech.spruch('muffin', 'kuehlschrank')) return;
      this.zeige('muffin', 'schreck', 0.7);
      this.bild.effekte.bei({ art: 'schreck', x: m.x + m.b / 2, y: m.y });
      this.danach = daten.kuehlschrank.danachSekunden;
    }
    if (this.danach > 0 && (this.danach -= dt) <= 0) this.gespraech.spruch('muffin', 'kuehlschrank_danach', true);
  }

  private zeige(wer: string, pose: 'fressen' | 'schreck', sekunden: number): void {
    this.bild.figuren.find((f) => f.figur.wer === wer)?.zeigeKurz(pose, sekunden);
  }
}
