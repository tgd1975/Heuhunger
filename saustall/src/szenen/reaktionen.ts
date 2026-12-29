import type * as Phaser from 'phaser';
import figuren from '../../../gemeinsam/daten/figuren.json';
import { geraeusch, pfeife, starteMusik } from '../../../gemeinsam/ton';
import { musikFuer } from '../ablauf';
import { ANSICHT } from '../ansicht';
import type { Effekte } from '../darstellung/Effekte';
import type { Figurbild } from '../darstellung/Figurbild';
import type { Zimmerbild } from '../darstellung/Zimmerbild';
import { mit, texte } from '../texte';
import type { Ereignis, Wer } from '../welt/typen';
import { WERTE } from '../welt/werte';

const GOLD = 0xffd860;
const ROT = 0xffa080;
const ZAHLFARBE: Record<Wer, number> = { muffin: 0xffc09a, brownie: 0xfff0c0 };
const FUNKEN = [0xffffff, 0xffe9a8, 0xf0a83c];
const BROESEL = [0xa8d460, 0xf49838, 0x6ea842];
const STAUB = [0x4a3c4c, 0x786880];
const FEDERN = [0xffffff, 0xf0e8de, 0xa886c4];

/** Bild und Ton zu allem, was die Welt meldet. */
export class Reaktionen {
  /** Zahlen beim Einräumen kommen eine nach der anderen. */
  private spaeter: { in: number; tue: () => void }[] = [];

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly figuren: Figurbild[],
    private readonly zimmer: Zimmerbild,
    private readonly effekte: Effekte,
    /** Lässt das Spiel ein paar Bilder stehen */
    private readonly halte: (bilder: number) => void,
  ) {}

  /** Einmal je Bild */
  zeichne(): void {
    for (const s of this.spaeter) if (--s.in <= 0) s.tue();
    this.spaeter = this.spaeter.filter((s) => s.in > 0);
  }

  auf(e: Ereignis): void {
    const { effekte } = this;
    switch (e.art) {
      case 'springt':
        this.figur(e.wer).strecke('springen');
        return geraeusch('sprung');
      case 'landet':
        this.figur(e.wer).strecke('landen');
        return geraeusch('landet');
      case 'wackelt':
        return this.zimmer.wirf(e.x);
      case 'faengt':
      case 'hebtAuf':
        this.figur(e.wer).strecke('fangen');
        return geraeusch('korb');
      case 'doppelt':
        effekte.schreibe(e.x, e.y - 24, texte.spiel.zugeworfen, GOLD);
        effekte.spritze(e.x, e.y - 4, 8, FUNKEN);
        return geraeusch('blase_4');
      case 'frisst':
        this.figur(e.wer).friss();
        effekte.spritze(e.x, e.y - 4, 7, BROESEL);
        effekte.schreibe(e.x, e.y - 24, `+${e.punkte}`, ZAHLFARBE[e.wer]);
        return geraeusch('leckerli');
      case 'prallt':
        return geraeusch('plumps');
      case 'liegt':
        effekte.staub(e.x, e.y);
        return geraeusch('landet');
      case 'raeumtEin':
        this.spaeter.push({
          in: 1 + (e.nr - 1) * ANSICHT.raeumtAbstand,
          tue: () => {
            const zahl = e.doppelt ? mit(texte.spiel.doppelt, e.punkte) : `+${e.punkte}`;
            effekte.schreibe(e.x, e.y - 4, zahl, e.nr > 2 || e.doppelt ? GOLD : ZAHLFARBE[e.wer]);
            effekte.spritze(e.x, e.y, (e.doppelt ? 8 : 3) + e.nr, FUNKEN);
            geraeusch(`blase_${e.nr}`);
          },
        });
        return;
      case 'stapel':
        return this.feiere(e.anzahl);
      case 'stopft':
        effekte.schreibe(e.x, e.y - 40, String(e.punkte), ROT);
        effekte.spritze(e.x, e.y - 14, 8, STAUB);
        return geraeusch('stopft');
      case 'klappert':
        this.zimmer.klappere(e.x);
        return geraeusch('klappert');
      case 'wirft':
        return geraeusch('schwupp');
      case 'sauger':
        return geraeusch('roboter');
      case 'polster':
        return geraeusch('fuesse_warnung');
      case 'schluckt':
        effekte.spritze(e.x, e.y - 4, 5, STAUB);
        return geraeusch('saugt');
      case 'drueber':
        effekte.spritze(e.x, e.y, 6, FUNKEN);
        return geraeusch('blase_hupf');
      case 'telefon':
        return geraeusch('telefon');
      case 'setzt':
        return geraeusch('plumps');
      case 'besetzt':
        this.zimmer.klappere(e.x);
        return geraeusch('klappert');
      case 'zappelt':
        return geraeusch('geschnuppert');
      case 'hupft':
        effekte.spritze(e.x, e.y - 4, 5, FUNKEN);
        return geraeusch('federt');
      case 'federn':
        effekte.spritze(e.x, e.y - 8, ANSICHT.stoerer.federn, FEDERN);
        return geraeusch('stopft');
      case 'kippt':
        this.szene.cameras.main.shake(180, 0.008);
        effekte.spritze(e.x, e.y - 22, 8, FUNKEN);
        return geraeusch('stampft');
      case 'schickt':
        effekte.verkuende([mit(texte.spiel.schickt, e.anzahl)], ZAHLFARBE[e.von], 70, 1);
        return geraeusch('ente');
      case 'endspurt':
        starteMusik(musikFuer('rest', false));
        effekte.verkuende([mit(texte.spiel.endspurt, WERTE.ablauf.rest / 60)], ROT, 180, 1);
        return geraeusch('warnt');
      case 'tuer':
        starteMusik(musikFuer('tuer', false));
        return geraeusch('tuer');
    }
  }

  pfeif(wer: Wer): void {
    pfeife(figuren[wer].pfiff);
  }

  private feiere(anzahl: number): void {
    this.halte(ANSICHT.haltemoment[anzahl] ?? 0);
    const wort = (texte.spiel.stapel as Record<string, string>)[anzahl];
    if (!wort) return;
    this.effekte.verkuende([wort], GOLD, 60, 1);
    if (anzahl >= 5) {
      this.szene.cameras.main.shake(140, 0.005);
      geraeusch('fertig');
    }
  }

  private figur(wer: Wer): Figurbild {
    return this.figuren.find((f) => f.figur.wer === wer)!;
  }
}
