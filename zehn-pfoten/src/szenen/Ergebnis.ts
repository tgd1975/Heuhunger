import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { starteMusik } from '../../../gemeinsam/ton';
import { stand } from '../ablage';
import { Buehne } from '../darstellung/Buehne';
import { Tastatur } from '../darstellung/Tastatur';
import { hoere } from '../eingabe/ohr';
import { Menueliste, type Menuepunkt } from '../oberflaeche/Menueliste';
import { t } from '../oberflaeche/texte';
import { Vergleichsbild } from '../oberflaeche/Vergleichsbild';
import { lektionen } from '../uebung/lektionen';
import { allesGeschafft, istFrei, offenerTeil } from '../uebung/stand';
import { insTeil, zumMenue, zurLektion, type Ergebnisdaten } from './wege';

const B = 200;

/** Nach jeder Übung: was besser geworden ist, und wie es weitergeht. Bewertet wird nichts. */
export class Ergebnis extends Phaser.Scene {
  private daten!: Ergebnisdaten;

  constructor() {
    super('ergebnis');
  }

  init(daten: Ergebnisdaten): void {
    this.daten = daten;
  }

  create(): void {
    const { daten } = this;
    starteMusik('start');
    const mitTasten = daten.art === 'finden' || daten.art === 'brief';
    const buehne = new Buehne(this, mitTasten ? undefined : 128);
    if (mitTasten) new Tastatur(this).zeigeStufen(daten.nr, stand.tasten);
    void buehne.brownie.popcorne(2).then(() => buehne.brownie.setFlipX(true).pose('maennchen'));

    const punkte = this.punkte();
    const zeilen = this.zeilen();
    const vergleiche = daten.vergleiche ?? [];
    const bildhoehe = vergleiche.length ? Vergleichsbild.hoehe(vergleiche.length) + 4 : 0;
    const h = 20 + zeilen.length * 10 + bildhoehe + punkte.length * 13 + 7;
    const tafel = new Holztafel(this, B, h).setY(mitTasten ? 6 : Math.max(6, Math.round((172 - h) / 2)));
    tafel.schreibe(5, t(`ergebnis_${daten.art}`, { nr: daten.nr }));
    let y = 18;
    for (const z of zeilen) {
      tafel.schreibe(y, z, FARBE.tafel);
      y += 10;
    }
    if (vergleiche.length) new Vergleichsbild(tafel, 10, y + 2, B - 20, vergleiche);
    const liste = new Menueliste(tafel, h - punkte.length * 13 - 4, punkte, 13);
    hoere(this, { steuer: (s) => (s === 'zurueck' ? this.zurueck() : liste.steuer(s)) });
  }

  private zurueck(): void {
    if (this.daten.art === 'schnell' || this.daten.art === 'sturm') zumMenue(this);
    else zurLektion(this, this.daten.nr);
  }

  private zeilen(): string[] {
    const { art, nr, gleich, zeichen, tempo, regen, rekorde, bekannt, geschafft } = this.daten;
    const zeilen: string[] = [];
    if (regen) {
      const rekord = regen.punkte > regen.bisher;
      zeilen.push(t('regen_punkte', { punkte: regen.punkte }), t('regen_verteilung', regen));
      if (regen.bisher) zeilen.push(rekord ? t('regen_rekord') : t('regen_best', { punkte: regen.bisher }));
    }
    if (rekorde !== undefined) {
      zeilen.push(!bekannt ? t('schnell_erste') : rekorde === 1 ? t('schnell_rekord_eins') : rekorde ? t('schnell_rekorde', { anzahl: rekorde }) : t('schnell_keine'));
    }
    if (zeichen && !regen) zeilen.push(t('treffer', { gleich: gleich ?? 0, alle: zeichen }));
    if (tempo) zeilen.push(t('tempo', { tempo }));
    if (art === 'finden') zeilen.push(t('legende_gruen'));
    if (geschafft && nr < lektionen.length) zeilen.push(t('lektion_frei', { nr: nr + 1 }));
    return zeilen;
  }

  private punkte(): Menuepunkt[] {
    const { art, nr } = this.daten;
    if (art === 'schnell' || art === 'sturm') {
      return [
        { text: () => t('nochmal_spielen'), tue: () => void this.scene.start(art) },
        { text: () => t('aufhoeren'), tue: () => zumMenue(this) },
      ];
    }
    const teil = offenerTeil(stand, nr);
    const punkte: Menuepunkt[] = [];
    if (teil) punkte.push({ text: () => t('weiter_teil', { teil: t(`teil_${teil}`) }), tue: () => insTeil(this, nr, teil) });
    else if (allesGeschafft(stand)) punkte.push({ text: () => t('weiter_tippen'), tue: () => void this.scene.start('brieftippen') });
    else if (nr < lektionen.length && istFrei(stand, nr + 1)) punkte.push({ text: () => t('weiter_lektion', { nr: nr + 1 }), tue: () => zurLektion(this, nr + 1) });
    if (art !== 'brief') punkte.push({ text: () => t('nochmal_spielen'), tue: () => insTeil(this, nr, art) });
    punkte.push({ text: () => t('aufhoeren'), tue: () => zumMenue(this) });
    return punkte;
  }
}
