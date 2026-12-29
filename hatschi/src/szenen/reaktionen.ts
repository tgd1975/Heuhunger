import type * as Phaser from 'phaser';
import figuren from '../../../gemeinsam/daten/figuren.json';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { lesezeitSchritte } from '../../../gemeinsam/schrift/lesezeit';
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
        if (this.welt.figuren.some((f) => f.spielt)) this.erklaere(30, `${texte.figuren[e.wer]} ${texte.spiel.wartet}`, FARBE.hell);
        break;
      case 'zurueck':
        effekte.spritze(e.x, e.y - 8, 10, 6);
        pfeife(figuren[e.wer].pfiff);
        break;
      default:
        if (!this.aufBesonderes(e)) this.aufAblauf(e);
    }
  }

  /** Besondere Blasen, Fundstücke und die Großen. Liefert, ob etwas davon dabei war. */
  private aufBesonderes(e: Ereignis): boolean {
    const { effekte } = this;
    switch (e.art) {
      case 'besuch':
        geraeusch(e.sorte === 'hilfe' ? 'leckerli' : 'blase_wickelt');
        return true;
      case 'wirkung':
        effekte.spritze(e.x, e.y, 14, 8);
        geraeusch({ wasser: 'schwall', foehn: 'foehn', buchstabe: 'buchstabe', hilfe: 'fertig', nies: '' }[e.sorte]);
        if (e.zeichen) effekte.schreibe(e.x, e.y - 14, e.zeichen, GOLD, 2, 70);
        return true;
      case 'heu':
        effekte.verkuende('banner', [texte.spiel.heu], GOLD, 60, lesezeitSchritte(texte.spiel.heu), 1);
        geraeusch('fertig');
        return true;
      case 'weggetragen':
        effekte.spritze(e.x, e.y - 6, 16, 6);
        effekte.schreibe(e.x, e.y - 18, String(e.punkte), ZAHLFARBE[e.wer]);
        geraeusch(e.durch === 'wasser' ? 'platsch' : 'plumps');
        return true;
      case 'findet':
        effekte.spritze(e.x, e.y - 6, 10, 5);
        geraeusch('ernte');
        return true;
      case 'ente':
        effekte.verkuende('kette', [texte.spiel.ente], GOLD, 20);
        effekte.spritze(e.x, e.y - 10, 10, 5);
        geraeusch('ente');
        return true;
      case 'warnt':
        effekte.schreibe(e.x, e.y - (e.wen === 'sockenkoenig' || e.wen === 'oberlurch' ? 52 : 26), '!', 0xff8870, 1, 30);
        geraeusch('warnt');
        return true;
      case 'schnalzt':
        geraeusch('schnalzt');
        return true;
      case 'stampft':
        for (const seite of [-1, 1] as const) effekte.spritze(e.x + seite * 16, e.y - 3, 8, 3, seite);
        this.szene.cameras.main.shake(160, 0.007);
        geraeusch('stampft');
        return true;
      case 'wirft':
        geraeusch('sprung');
        return true;
      case 'klebt':
        geraeusch('blase_klebt');
        return true;
      case 'trifft':
        effekte.schreibe(e.x + (Math.random() - 0.5) * 24, e.y - 30, `-${e.schaden}`, 0xffa080);
        geraeusch('trifft');
        return true;
      case 'besiegt':
        this.halte(ANSICHT.haltemoment.hoechstens * 2);
        this.szene.cameras.main.shake(400, 0.01);
        effekte.verkuende('kette', [this.welt.karte.daten.id === 'oberlurch' ? texte.spiel.besiegt_ober : texte.spiel.besiegt], GOLD, 20);
        for (let i = 0; i < 4; i++) effekte.platze(e.x + (i % 2 ? 12 : -12), e.y + (i > 1 ? 10 : -10), 11, 2);
        effekte.schreibe(e.x, e.y - 20, String(e.punkte), GOLD, 2, 90);
        geraeusch('besiegt');
        return true;
      case 'knirscht':
        effekte.spritze(e.x, e.y + 5, 2, 2);
        geraeusch('knirscht');
        return true;
      case 'broeselt':
        effekte.spritze(e.x, e.y + 4, 6, 3);
        geraeusch('broeselt');
        return true;
      case 'federt':
        geraeusch('federt');
        return true;
      case 'umschwung':
        if (!e.jetzt) effekte.schreibe(160, 54, texte.spiel.umschwung, 0xffb0a0, 1, 90);
        geraeusch(e.jetzt ? 'umschwung' : 'warnt');
        return true;
      case 'heimweh':
        effekte.schreibe(e.x, e.y - 20, '?', 0xffb0a0, 1, 40);
        geraeusch('folgt');
        return true;
      case 'waechst':
        effekte.schreibe(e.x, e.y - 6, texte.spiel.waechst, 0xffb0a0, 1, 60);
        geraeusch('waechst');
        return true;
      case 'umlauf':
        geraeusch('schwupp');
        return true;
      default:
        return false;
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
        if (e.kommt) this.erklaere(34, this.welt.karte.daten.roboterDaheim ? T.roboter_daheim : T.roboter, 0xffb0a0);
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

  /** Ein Satz oben in der Mitte, der bleibt, bis man ihn gelesen hat. */
  private erklaere(y: number, text: string, farbe: number): void {
    this.effekte.schreibe(160, y, text, farbe, 1, lesezeitSchritte(text));
  }

  private figur(wer: Wer): Figurbild {
    return this.bild.figuren.find((f) => f.figur.wer === wer)!;
  }

  /** Jedes Glied einer Kette klingt eine Stufe höher. */
  private platze(e: Ereignis & { art: 'platzt' }): void {
    this.effekte.platze(e.x, e.y, e.r, e.gegner ? 1.6 : e.glied ? 1 : 0.6);
    geraeusch(e.glied ? `blase_${Math.min(TOENE, e.glied)}` : 'blase_von_selbst');
    if (e.gegner && e.wer) this.effekte.schreibe(e.x, e.y - 4, String(e.punkte), ZAHLFARBE[e.wer]);
  }

  private feiere(e: Ereignis & { art: 'kette' }): void {
    const { ab, bilder, jeGlied, hoechstens } = ANSICHT.haltemoment;
    if (e.gegner >= ab) this.halte(Math.min(hoechstens, bilder + (e.gegner - ab) * jeGlied));
    if (e.gegner >= ANSICHT.wackeln.ab) this.szene.cameras.main.shake(ANSICHT.wackeln.ms, ANSICHT.wackeln.staerke);
    const worte: Record<string, string> = texte.spiel.kette;
    if (e.gegner >= 2) this.effekte.verkuende('kette', [`${worte[Math.min(Number(Object.keys(worte).at(-1)), e.gegner)]}`], GOLD, ANSICHT.kettenwort.hoehe, ANSICHT.kettenwort.dauer);
  }
}
