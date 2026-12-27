import type * as Phaser from 'phaser';
import figuren from '../../../gemeinsam/daten/figuren.json';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { geraeusch, pfeife } from '../../../gemeinsam/ton';
import { ANSICHT } from '../ansicht';
import type { Effekte } from '../darstellung/Effekte';
import type { Figurbild } from '../darstellung/Figurbild';
import type { Weltbild } from '../darstellung/Weltbild';
import { texte } from '../texte';
import type { Ereignis, Wer } from '../welt/typen';
import type { Welt } from '../welt/Welt';

/** Die Tonleiter einer Kette hat so viele Stufen: blase_1 bis blase_8. */
const TOENE = 8;
const GOLD = 0xffd860;
const ZAHLFARBE: Record<Wer, number> = { muffin: 0xffc09a, brownie: 0xfff0c0 };

/** Bild und Ton zu allem, was die Welt meldet. */
export class Reaktionen {
  constructor(
    private readonly szene: Phaser.Scene,
    private readonly welt: Welt,
    private readonly bild: Weltbild,
    private readonly effekte: Effekte,
    /** Lässt das Spiel ein paar Bilder stehen */
    private readonly halte: (bilder: number) => void,
  ) {}

  auf(e: Ereignis): void {
    const { effekte } = this;
    switch (e.art) {
      case 'niest':
        this.figur(e.wer).strecke('niesen');
        effekte.spritze(e.x, e.y, ANSICHT.niestropfen, 2, this.figur(e.wer).figur.blick);
        geraeusch(`nieser_${e.wer}`);
        break;
      case 'springt':
        this.figur(e.wer).strecke('springen');
        geraeusch('sprung');
        break;
      case 'landet':
        this.figur(e.wer).strecke('landen');
        geraeusch('landet');
        break;
      case 'hupft':
        this.figur(e.wer).strecke('hupfen');
        this.bild.delle(e.blase);
        effekte.spritze(e.x, e.y, 3, 4);
        geraeusch('blase_hupf');
        break;
      case 'faengt':
        effekte.spritze(e.x, e.y, 6, 7);
        geraeusch('blase_faengt');
        break;
      case 'platzt':
        this.platze(e);
        break;
      case 'kette':
        this.feiere(e);
        break;
      case 'befreit':
        geraeusch('mutlos');
        break;
      case 'wickelt':
        geraeusch('blase_wickelt');
        break;
      case 'ausgewickelt':
        geraeusch('sprung');
        break;
      case 'doppelplatzer':
        effekte.verkuende('doppel', [texte.spiel.doppelplatzer], GOLD, 44);
        geraeusch('fertig');
        this.halte(ANSICHT.haltemoment.hoechstens);
        break;
      case 'futter':
        effekte.spritze(e.x, e.y - 3, 4, 3);
        geraeusch('nachschub');
        break;
      case 'nimmt':
        effekte.schreibe(e.x, e.y - 12, String(e.punkte), ZAHLFARBE[e.wer]);
        geraeusch(e.was === 'leckerli' ? 'leckerli' : 'salat');
        break;
      case 'erwischt':
        effekte.spritze(e.x, e.y - 8, 12, 4);
        geraeusch('erwischt');
        this.szene.cameras.main.shake(140, 0.005);
        break;
      case 'draussen':
        if (this.welt.figuren.some((f) => f.spielt)) effekte.schreibe(160, 30, `${texte.figuren[e.wer]} ${texte.spiel.wartet}`, FARBE.hell, 1, 150);
        break;
      case 'zurueck':
        effekte.spritze(e.x, e.y - 8, 10, 6);
        pfeife(figuren[e.wer].pfiff);
        break;
      default:
        this.aufAblauf(e);
    }
  }

  private aufAblauf(e: Ereignis): void {
    const T = texte.spiel;
    switch (e.art) {
      case 'beeil':
        this.effekte.verkuende('banner', [this.welt.figuren.length > 1 ? T.beeil_zwei : T.beeil], 0xff8870);
        geraeusch('fuesse_warnung');
        break;
      case 'roboter':
        if (e.kommt) this.effekte.schreibe(160, 34, T.roboter, 0xffb0a0, 1, 130);
        geraeusch(e.kommt ? 'roboter' : 'roboter_aus');
        break;
      case 'schluckt':
        geraeusch('saugt');
        break;
      case 'sauber':
        this.effekte.verkuende('banner', [T.sauber], 0xc8f0a0);
        geraeusch('fertig');
        for (const f of this.welt.figuren) pfeife(figuren[f.wer].pfiff);
        break;
      case 'gescheitert':
        this.effekte.verkuende('banner', [T.gescheitert], 0xffc0b0);
        geraeusch('mutlos');
        break;
    }
  }

  private figur(wer: Wer): Figurbild {
    return this.bild.figuren.find((f) => f.figur.wer === wer)!;
  }

  /** Jedes Glied einer Kette klingt eine Stufe höher. */
  private platze(e: Ereignis & { art: 'platzt' }): void {
    this.effekte.platze(e.x, e.y, e.r, e.gegner ? 1.6 : e.glied ? 1 : 0.6);
    geraeusch(e.glied ? `blase_${Math.min(TOENE, e.glied)}` : 'blase_von_selbst');
    if (e.gegner && e.wer) this.effekte.schreibe(e.x, e.y - 4, String(e.punkte), ZAHLFARBE[e.wer], e.punkte >= 400 ? 2 : 1);
  }

  private feiere(e: Ereignis & { art: 'kette' }): void {
    const { ab, bilder, jeGlied, hoechstens } = ANSICHT.haltemoment;
    if (e.gegner >= ab) this.halte(Math.min(hoechstens, bilder + (e.gegner - ab) * jeGlied));
    if (e.gegner >= ANSICHT.wackeln.ab) this.szene.cameras.main.shake(ANSICHT.wackeln.ms, ANSICHT.wackeln.staerke);
    const worte: Record<string, string> = texte.spiel.kette;
    if (e.gegner >= 2) this.effekte.verkuende('kette', [worte[Math.min(5, e.gegner)]], GOLD, ANSICHT.kettenwort.hoehe, ANSICHT.kettenwort.dauer);
  }
}
