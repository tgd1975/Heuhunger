import WERTE from '../daten/werte.json';
import { BUCHSTABEN, paarVon, toeneVon } from '../src/welt/melodien';
import type { Stand } from '../src/welt/stand';
import type { Eingabe, Ereignis, Paar, Wer, Zauber } from '../src/welt/typen';
import { Welt } from '../src/welt/Welt';

/**
 * Spielt über dieselben Eingaben wie ein Mensch: hingehen, warten bis gelernt, die Töne aus dem Heft lesen,
 * tippen. Schritt für Schritt, ohne an der Welt etwas zu ändern.
 */
export class Testspieler {
  welt: Welt;
  readonly ereignisse: Ereignis[] = [];
  /** Alles, was je in einer Sprechblase stand */
  readonly gesagt: string[] = [];
  /** Der zuletzt gemeldete Spielstand, so wie ihn das Spiel speichern würde */
  gespeichert?: Stand;

  constructor(readonly wer: Wer, saat = 1, stand?: Stand) {
    this.welt = new Welt({ wer, saat, stand });
    this.tu();
  }

  tu(eingabe: Eingabe = {}): Ereignis[] {
    const ereignisse = this.welt.schritt(eingabe);
    for (const e of ereignisse) {
      if (e.art === 'sagt') this.gesagt.push(e.text);
      if (e.art === 'gespeichert') this.gespeichert = e.stand;
      this.ereignisse.push(e);
    }
    return ereignisse;
  }

  /** Spiel zu, Spiel wieder auf */
  neuLaden(): void {
    this.welt = new Welt({ wer: this.wer, stand: structuredClone(this.gespeichert!) });
    this.tu();
    this.fertig();
  }

  warte(s: number): void {
    for (let i = 0; i < s * 60; i++) this.tu();
  }

  /** Gespräche weiterdrücken, leuchtende Stäbe pfeifen und Szenen abwarten */
  fertig(): void {
    for (let i = 0; i < 60 * 120; i++) {
      if (this.welt.erwartet !== undefined) this.tu({ ton: this.welt.erwartet });
      else if (this.welt.wartetAufWeiter) this.tu({ weiter: true });
      else if (this.welt.laeuftSzene) this.tu();
      else return;
    }
    throw new Error('Die Szene hört nicht auf.');
  }

  /** Mit den Pfeiltasten dorthin, bis man da ist, etwas passiert oder es nicht weitergeht */
  geh(x: number): void {
    const raum = this.welt.raum.id;
    let steht = 0;
    for (let i = 0; i < 60 * 60; i++) {
      const rest = x - this.welt.x;
      if (Math.abs(rest) < 1.5 || this.welt.raum.id !== raum) break;
      const vorher = this.welt.x;
      this.tu({ gehe: rest > 0 ? 1 : -1 });
      if (this.welt.laeuftSzene) break;
      steht = this.welt.x === vorher ? steht + 1 : 0;
      if (steht > 3) break;
    }
    this.tu();
    this.fertig();
  }

  /** Hin zum Ziel und mit ▲ ▼ aussuchen */
  waehle(id: string): void {
    const ziel = this.welt.alleZiele().find((z) => z.id === id);
    if (ziel) {
      // Angetippt: Man geht von selbst hin.
      this.tu({ ziel: id });
      let vorher = -1;
      for (let i = 0; i < 60 * 30 && vorher !== this.welt.x; i++) {
        vorher = this.welt.x;
        this.tu();
      }
      this.fertig();
      // Nach einem Gespräch dazwischen geht es von selbst weiter.
      for (vorher = -1; vorher !== this.welt.x; ) {
        vorher = this.welt.x;
        this.tu();
        this.fertig();
      }
    }
    for (let i = 0; i < 8 && this.welt.ziel?.id !== id; i++) this.tu({ naechstesZiel: 1 });
    if (this.welt.ziel?.id !== id) {
      const nahe = this.welt.zieleNahe().map((z) => z.id);
      throw new Error(`Im Raum ${this.welt.raum.id} bei x ${Math.round(this.welt.x)} ist „${id}“ nicht auszusuchen, nur ${nahe.join(', ')}.`);
    }
  }

  stupse(id: string): void {
    this.waehle(id);
    // Gleich nach einem Gespräch wirkt das Stupsen noch nicht.
    this.warte(WERTE.nach_gespraech);
    this.tu({ stupsen: true });
    this.fertig();
  }

  /** Schnell getippt: ein Ton je Schritt */
  tippe(toene: number[]): void {
    for (const ton of toene) this.tu({ ton });
    this.fertig();
  }

  /** Eine Melodie, die im Heft steht, vorwärts oder rückwärts */
  pfeife(zauber: Zauber): void {
    if (!this.welt.kann(paarVon(zauber))) throw new Error(`${zauber}: Diese Melodie kennt man noch nicht.`);
    this.tippe(toeneVon(this.welt.melodien, zauber));
  }

  /** Daneben stehen bleiben, bis es im Heft steht */
  lerne(paar: Paar): void {
    const quelle = this.welt.raum.summen?.(this.welt).find((q) => q.paar === paar);
    if (!quelle) throw new Error(`Im Raum ${this.welt.raum.id} summt nichts ${paar}.`);
    const [links, rechts] = this.welt.grenzen();
    this.geh(Math.max(links, Math.min(rechts, quelle.x)));
    for (let i = 0; i < 60 * 15 && !this.welt.kann(paar); i++) this.tu();
    if (!this.welt.kann(paar)) throw new Error(`${paar} ist nach 15 Sekunden daneben Stehen nicht gelernt.`);
  }

  // ---------------------------------------------------------------- Die Wege durch die Geschichte

  vorspiel(): void {
    this.fertig();
    // Die Klangstäbe blinken vor, man pfeift nach.
    this.tippe(this.welt.raum.blinkt!(this.welt)!);
  }

  holHut(): void {
    this.stupse('papier');
  }

  insVorzimmer(): void {
    this.geh(0);
  }

  holKlangstaebe(): void {
    for (const stab of ['stab-c', 'stab-d', 'stab-e']) this.stupse(stab);
  }

  holHeft(): void {
    this.stupse('heft');
  }

  bisZumHeft(): void {
    this.vorspiel();
    this.holHut();
    this.insVorzimmer();
    this.holKlangstaebe();
    this.holHeft();
  }

  muffinKellertuer(): void {
    this.waehle('kellertuer');
    this.pfeife('auf');
    this.pfeife('zu');
  }

  lerneHell(): void {
    this.stupse('tuer-kueche');
    this.lerne('hell');
    this.insVorzimmer();
  }

  muffinInDenKeller(): void {
    this.waehle('kellertuer');
    this.pfeife('auf');
    this.stupse('kellertuer');
  }

  muffinBerg(): void {
    this.pfeife('hell');
    this.lerne('leicht');
    this.waehle('berg');
    this.pfeife('leicht');
  }

  muffinLade(): void {
    // Vor die Lade stellen und anklopfen
    this.geh(this.welt.dingDaten('lade').x);
    this.stupse('wand');
    this.waehle('lade');
    this.pfeife('auf');
  }

  muffinZurUhr(): void {
    this.stupse('kellerstiege');
    this.stupse('uhr');
  }

  muffinKapitel1(): void {
    this.muffinKellertuer();
    this.lerneHell();
    this.muffinInDenKeller();
    this.muffinBerg();
    this.muffinLade();
    this.muffinZurUhr();
  }

  brownieKaeferAuf(): void {
    this.waehle('kaefer');
    this.pfeife('auf');
  }

  brownieKaeferZu(): void {
    this.waehle('kaefer');
    this.pfeife('zu');
  }

  brownieBisZumGarten(): void {
    this.brownieKaeferAuf();
    this.brownieKaeferZu();
    this.brownieNachDemKaefer();
  }

  brownieNachDemKaefer(): void {
    this.lerneHell();
    this.stupse('tuer-kueche');
    this.waehle('begleiter');
    this.pfeife('hell');
    this.insVorzimmer();
    this.stupse('spalt');
  }

  brownieKapitel1(): void {
    this.bisZumHeft();
    this.brownieBisZumGarten();
    this.brownieGarten();
  }

  // ---------------------------------------------------------------- Brownie im Garten

  /** Vom Spalt an: zum Vogelhaus, wo die Krähen Eintritt verlangen */
  brownieZumVogelhaus(): void {
    this.geh(120);
    this.geh(120);
  }

  brownieMachtPlatz(): void {
    this.waehle('kraehen');
    this.pfeife('finster');
  }

  /** Dem Spatzen zuhören, sich selbst leicht machen, und gleich wieder hinausgeworfen werden */
  brownieErsterFlug(): void {
    this.lerne('leicht');
    this.waehle('selbst');
    this.pfeife('leicht');
  }

  brownieZiehtDieKraehen(): void {
    this.geh(96);
    this.waehle('selbst');
    this.pfeife('leicht');
    this.pfeife('schwer');
  }

  brownieLachen(): void {
    this.waehle('spatzen');
    this.pfeife('hell');
  }

  /** Am Eiszapfen vorbei, durch den Spalt, zur Uhr: das erste Treffen */
  brownieMitDemG(): void {
    this.geh(300);
    this.geh(430);
    this.geh(430);
    this.stupse('spalt');
    this.stupse('uhr');
  }

  brownieGarten(): void {
    this.brownieZumVogelhaus();
    this.brownieMachtPlatz();
    this.brownieErsterFlug();
    this.brownieZiehtDieKraehen();
    this.brownieLachen();
    this.brownieMitDemG();
  }

  // ---------------------------------------------------------------- Muffin im Garten

  muffinInDenGarten(): void {
    this.stupse('spalt');
  }

  muffinFlocken(): void {
    this.lerne('hart');
    // Der Spatz kassiert unterwegs.
    this.geh(300);
    this.waehle('flocken');
    this.pfeife('hart');
  }

  /** Über die Flocken hinauf: Dafür kommt man von links zum Fuß. Zweimal, ein Gespräch kann dazwischenkommen. */
  muffinHinauf(): void {
    for (const x of [150, 150, 356, 356]) this.geh(x);
  }

  muffinEisWeich(): void {
    // Nach dem Neuladen steht man wieder unten.
    if (this.welt.fuss('muffin') > 80) this.muffinHinauf();
    this.waehle('eiszapfen');
    this.pfeife('weich');
  }

  muffinHoltH(): void {
    this.geh(150);
    this.stupse('stab-h');
  }

  /** Zurück zur Uhr: das zweite Treffen */
  muffinMitDemH(): void {
    this.stupse('spalt');
    this.stupse('uhr');
  }

  muffinGarten(): void {
    this.muffinInDenGarten();
    this.muffinFlocken();
    this.muffinHinauf();
    this.muffinEisWeich();
    this.muffinHoltH();
    this.muffinMitDemH();
  }

  // ---------------------------------------------------------------- Keller und Stiege

  brownieInDenKeller(): void {
    this.stupse('kellertuer');
  }

  /** Brownies Kapitel 2, von der Kellertür bis zum A: im Kreis, die Schlafenden wecken, die Oberassel weich */
  brownieKeller(): void {
    for (const schalter of ['schalter1', 'schalter2', 'schalter3']) this.stupse(schalter);
    this.waehle('asselreihe');
    this.pfeife('auf');
    this.lerne('hart');
    this.waehle('oberassel');
    this.pfeife('weich');
  }

  /** Zurück zur Uhr: das zweite Treffen */
  brownieMitDemA(): void {
    this.stupse('kellerstiege');
    this.stupse('uhr');
  }

  aufDieStiege(): void {
    this.stupse('stiege');
  }

  /** Kapitel 3: hinauf, bis Frau Masche redet, und CAFE auf den Klangstäben tippen */
  stiege(): void {
    this.geh(this.welt.dingDaten('masche').x);
    this.tippe([...'CAFE'].map((b) => BUCHSTABEN.indexOf(b)));
  }

  aufDenDachboden(): void {
    this.stupse('tuer');
  }

  muffinDachboden(): void {
    this.dreiHandgriffe([['laterne', 'finster'], ['luke', 'zu'], ['nest', 'weich']], 'DACH');
  }

  brownieDachboden(): void {
    this.dreiHandgriffe([['bilch', 'finster'], ['bilch', 'zu'], ['bilch', 'weich']], 'CHEF');
  }

  /** Mit dem hohen C die Stiege hinunter, den Stab in die Uhr und durchs Konzert: Die Uhr wartet auf LEISE. */
  zurUhr(): void {
    // Solange die Sterne noch da sind, bleibt man oben.
    for (let i = 0; i < 60 * 60 && !this.welt.gemerkt('sterne-weg'); i++) this.tu();
    this.stupse('tuer');
    this.stupse('hinunter');
    this.stupse('uhr');
  }

  letzteStille(): void {
    if (this.wer === 'muffin') this.waehle('uhr');
    this.pfeife('leise');
  }

  private dreiHandgriffe(griffe: [string, Zauber][], wort: string): void {
    for (const [ziel, zauber] of griffe) {
      this.waehle(ziel);
      this.pfeife(zauber);
    }
    this.tippe([...wort].map((b) => BUCHSTABEN.indexOf(b)));
  }
}
