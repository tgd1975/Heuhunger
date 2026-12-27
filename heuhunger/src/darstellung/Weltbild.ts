import type * as Phaser from 'phaser';
import type { Ereignis } from '../welt/Dinge';
import type { Welt } from '../welt/Welt';
import { Blickfang } from './Blickfang';
import { Dingbilder } from './Dingbilder';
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
  private readonly hintergrund: Hintergrund;
  private readonly kacheln: Kachelbild;
  private readonly dinge: Dingbilder;
  private readonly gefahren: Gefahrenbild;
  private readonly sicht: Sicht;
  private readonly durchblick: Durchblick;
  private readonly sinnzeichen: Sinnzeichen;
  private readonly kamera: Blickfang;
  private readonly zaun?: Zaunschatten;
  private kennt = false;

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly welt: Welt,
  ) {
    this.stempel = new Stempel(szene);
    this.hintergrund = new Hintergrund(szene, welt.level.welt);
    this.kacheln = new Kachelbild(szene, welt);
    this.dinge = new Dingbilder(welt, this.stempel);
    this.figuren = welt.figuren.map((f, i) => new Figurbild(szene, f, i));
    this.gefahren = new Gefahrenbild(szene, welt, this.stempel);
    this.sicht = new Sicht(szene, welt, this.stempel);
    this.durchblick = new Durchblick(szene, welt);
    this.sinnzeichen = new Sinnzeichen(szene, welt);
    this.effekte = new Effekte(szene, welt, this.stempel);
    this.kamera = new Blickfang(szene, welt);
    if (welt.level.zeit) this.zaun = new Zaunschatten(szene, welt);
  }

  bei(e: Ereignis): void {
    if (e.art === 'sondiert') this.kennt = true;
    this.effekte.bei(e);
    this.sinnzeichen.bei(e.art);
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
    this.kamera.zeichne(dt, this.gefahren.beben);
    this.hintergrund.zeichne(this.szene.cameras.main.scrollX, this.kamera.senkrecht);
    this.zaun?.zeichne();
    this.stempel.raeumeAuf();
  }
}
