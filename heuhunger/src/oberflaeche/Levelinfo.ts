import type * as Phaser from 'phaser';
import garten from '../../daten/garten.json';
import daten from '../../daten/welten.json';
import { BREITE } from '../anzeige';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import { alleLevel, istGarten, leveltext } from '../leveldaten';
import { aktuelleRunde } from '../runde';
import { KEINE, rekorde, stand, type Listenart } from '../spielstand';
import { istNurAllein } from '../zugang';
import zuZweit from '../../daten/texte/zuzweit.json';
import type { Station } from '../szenen/kartenstationen';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { maleHolz } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { umbrich } from '../../../gemeinsam/schrift/schrift';
import { t } from './texte';

const { y: Y, h: H, texte, orden } = daten.tafel;

/** Die Tafel unter der Karte: Name, Einleitung und Auszeichnungen der gewählten Station. */
export class Levelinfo {
  private inhalt: Phaser.GameObjects.GameObject[] = [];
  private readonly liste: Listenart = aktuelleRunde() ? 'zuzweit' : 'allein';

  constructor(
    private readonly szene: Phaser.Scene,
    beiZurueck: () => void,
    beiLos: () => void,
  ) {
    const g = szene.add.graphics();
    maleHolz(g, 2, Y, BREITE - 4, H);
    g.fillStyle(FARBE.holzDunkel).fillRect(8, Y + H - 17, BREITE - 16, 1);
    this.knopf(6, t('zurueck'), beiZurueck);
    this.knopf(BREITE - 62, t('starten'), beiLos);
    if (aktuelleRunde()) new Pixeltext(szene, 0, Y + H - 14, zuZweit.abzeichen, FARBE.tafel).zentriere(BREITE / 2);
  }

  zeige(station: Station): void {
    this.inhalt.forEach((o) => o.destroy());
    this.inhalt = [];
    if (station.tor) return this.schreibe(t('zur_karte'), t('karte_text'));
    const { name, einleitung } = leveltext(station.id);
    const titel = istGarten(station.id) ? name : `${station.id}  ${name}`;
    if (!station.frei) {
      if (aktuelleRunde() && istNurAllein(station.id)) return this.schreibe(titel, zuZweit.nur_allein);
      const beet = garten.level.find((l) => l.id === station.id);
      return this.schreibe(titel, beet ? t('beet_gesperrt', beet.nach) : t('level_gesperrt'));
    }
    const level = alleLevel.get(station.id);
    if (!level) return this.schreibe(titel, t('im_bau'));
    this.schreibe(titel, einleitung);
    level.figuren.forEach((wer, i) => {
      this.merke(neuesBild(this.szene, 18, Y + (level.figuren.length > 1 ? 13 + i * 19 : 22), `kopf_${wer}`));
    });
    if (istGarten(station.id)) this.bester(station.id);
    else this.orden(station.id);
  }

  private bester(id: string): void {
    const [erster] = rekorde(id, this.liste);
    if (!erster) return this.zeile(t('rekorde_leer'), Y + 20, FARBE.gesperrt);
    this.zeile(erster.name, Y + 14, FARBE.tafel);
    this.zeile(t('dein_ergebnis', erster.punkte), Y + 25, FARBE.schrift);
  }

  private zeile(text: string, y: number, farbe: number): void {
    this.merke(new Pixeltext(this.szene, 0, y, text, farbe).zentriere(orden[1]));
  }

  private orden(id: string): void {
    const hat = stand.auszeichnungen[id] ?? KEINE;
    const liste = [['leckerli', hat.leckerli], ['teller', hat.teller], ['unerwischt', hat.unerwischt]] as const;
    const g = this.szene.add.graphics();
    this.merke(g);
    liste.forEach(([art, da], i) => {
      g.fillStyle(FARBE.holzDunkel).fillRect(orden[i] - 13, Y + 8, 26, 22);
      g.fillStyle(da ? FARBE.auswahl : FARBE.tafel).fillRect(orden[i] - 12, Y + 9, 24, 20);
      const bild = neuesBild(this.szene, orden[i], Y + 19, `symbol_${art}`);
      if (!da) bild.setTint(0x4a2e1c).setAlpha(0.45);
      this.merke(bild);
    });
    const gefunden = stand.gefunden[id]?.length ?? 0;
    this.merke(new Pixeltext(this.szene, 0, Y + 32, `${gefunden}/3`, FARBE.tafel).zentriere(orden[0]));
    const [erster] = rekorde(id, this.liste);
    if (erster) this.merke(new Pixeltext(this.szene, 0, Y + 32, `${erster.name} ${erster.punkte}`, FARBE.schrift).zentriere((orden[1] + orden[2]) / 2));
  }

  private schreibe(titel: string, text: string): void {
    this.merke(new Pixeltext(this.szene, texte.x, Y + 5, titel, FARBE.schrift));
    if (text) this.merke(new Pixeltext(this.szene, texte.x, Y + 17, umbrich(text, texte.b), FARBE.tafel));
  }

  private knopf(x: number, text: string, tue: () => void): void {
    const flaeche = this.szene.add.zone(x, Y + H - 16, 56, 14).setOrigin(0).setInteractive({ cursor: 'pointer' });
    flaeche.on('pointerup', tue);
    new Pixeltext(this.szene, 0, Y + H - 14, text, FARBE.schrift).zentriere(x + 28);
  }

  private merke(o: Phaser.GameObjects.GameObject): void {
    this.inhalt.push(o);
  }
}
