import type * as Phaser from 'phaser';
import type { Ereignis } from '../welt/Dinge';
import type { Welt } from '../welt/Welt';
import { Blickfang } from './Blickfang';
import type { Blickfeld } from './Blickfeld';
import { Dingbilder } from './Dingbilder';
import { Doppelblick } from './Doppelblick';
import { Durchblick } from './Durchblick';
import { Effekte } from './Effekte';
import { Figurbild } from './Figurbild';
import { Gefahrenbild } from './Gefahrenbild';
import { Hintergrund } from './Hintergrund';
import { Kachelbild } from './Kachelbild';
import { Sicht } from './Sicht';
import { Sinnzeichen } from './Sinnzeichen';
import { Stempel } from './Stempel';
import { Zaunschatten } from './Zaunschatten';

/** Das ganze Bild eines Levels, zusammengesetzt aus seinen Teilen. */
export class Weltbild {
  readonly effekte: Effekte;
  readonly figuren: Figurbild[];
  private readonly stempel: Stempel;
  private hintergruende: Hintergrund[];
  private readonly kacheln: Kachelbild;
  private readonly dinge: Dingbilder;
  private readonly gefahren: Gefahrenbild;
  private readonly sicht: Sicht;
  private readonly durchblick: Durchblick;
  private readonly sinnzeichen: Sinnzeichen;
  /** Was gerade von der Welt zu sehen ist. */
  blick: Blickfeld;
  private readonly zaun?: Zaunschatten;
  private kennt = false;

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly welt: Welt,
  ) {
    const blick = (): Blickfeld => this.blick;
    this.stempel = new Stempel(szene, blick);
    this.hintergruende = ([0, 1] as const).slice(0, welt.zuZweit ? 2 : 1).map((i) => new Hintergrund(szene, welt.level.welt, i));
    this.kacheln = new Kachelbild(szene, welt);
    this.dinge = new Dingbilder(welt, this.stempel);
    this.figuren = welt.figuren.map((f, i) => new Figurbild(szene, f, i));
    this.gefahren = new Gefahrenbild(szene, welt, this.stempel, blick);
    this.sicht = new Sicht(szene, welt, this.stempel);
    this.durchblick = new Durchblick(szene, welt);
    this.sinnzeichen = new Sinnzeichen(szene, welt);
    this.effekte = new Effekte(szene, welt, this.stempel);
    this.blick = welt.zuZweit ? new Doppelblick(szene, welt) : new Blickfang(szene, welt);
    if (welt.level.zeit) this.zaun = new Zaunschatten(szene, welt);
  }

  bei(e: Ereignis): void {
    if (e.art === 'sondiert') this.kennt = true;
    this.effekte.bei(e);
    this.sinnzeichen.bei(e.art);
  }

  /** Aus zwei Kameras wird wieder eine, die von dort zur gespielten Figur fährt. */
  zeigeAllein(): void {
    const von = this.blick.fuer(this.welt.figur);
    this.blick.loese();
    this.hintergruende.splice(1).forEach((h) => h.loese());
    this.blick = new Blickfang(this.szene, this.welt, von);
  }

  zeichne(dt: number): void {
    this.stempel.beginne();
    this.kacheln.zeichne(dt);
    this.dinge.zeichne(dt, this.kennt);
    for (const f of this.figuren) f.zeichne(this.welt, this.stempel, dt);
    this.gefahren.zeichne(dt);
    this.sicht.zeichne(dt);
    this.durchblick.zeichne(dt);
    this.sinnzeichen.zeichne(dt);
    this.effekte.zeichne(dt);
    this.blick.zeichne(dt, this.gefahren.beben);
    this.hintergruende.forEach((h, i) => h.zeichne(this.blick.ausschnitte[i]));
    this.zaun?.zeichne();
    this.stempel.raeumeAuf();
  }
}
