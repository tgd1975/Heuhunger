import type * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import { richteBilderEin } from '../../../gemeinsam/grafik/bilder';
import { richteMauszeigerEin } from './Mauszeiger';
import { Schwanz } from './Schwanz';

/** Der Küchentisch in der Nacht, samt Maus. Gehört in jede Szene. */
export class Tisch {
  private readonly hell: Phaser.GameObjects.Image;
  private readonly schwanz: Schwanz;

  constructor(szene: Phaser.Scene) {
    richteBilderEin(szene);
    richteMauszeigerEin(szene);
    const lege = (name: string): Phaser.GameObjects.Image => szene.add.image(0, 0, `stibitzt-${name}`).setOrigin(0).setDepth(ansicht.ebenen.tisch);
    lege('tisch-nacht');
    this.hell = lege('tisch-hell').setVisible(false);
    this.schwanz = new Schwanz(szene);
  }

  beleuchte(an: boolean): void {
    this.hell.setVisible(an);
  }

  aktualisiere(): void {
    this.schwanz.aktualisiere();
  }
}
