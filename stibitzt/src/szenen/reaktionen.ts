import ansicht from '../../daten/ansicht.json';
import { lesezeitMs } from '../../../gemeinsam/schrift/lesezeit';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { geraeusch } from '../../../gemeinsam/ton';
import type { Effekte } from '../darstellung/Effekte';
import type { Ereignis, Griffart } from '../regeln/typen';
import { WERTE } from '../regeln/werte';
import { texte } from '../texte';

const GOLD = 0xfcd448;

/** Bild und Ton, die bei allen Griffen gleich sind. */
export function reagiere(e: Ereignis, griff: Griffart, effekte: Effekte): void {
  switch (e.art) {
    case 'neu':
      geraeusch('landet');
      break;
    case 'gelungen': {
      const feier = e.serie % ansicht.serieFeierAlle === 0;
      const { frisst } = WERTE[griff];
      effekte.verstanden();
      effekte.schreibe(e.ort, `+${e.punkte}`, feier ? GOLD : FARBE.hell);
      if (feier || frisst) effekte.herzen(e.ort, feier ? 4 : 1);
      geraeusch(feier ? 'ernte' : 'salat');
      if (frisst) geraeusch('knabbern');
      break;
    }
    case 'verpasst':
      geraeusch('rollt');
      break;
    case 'klirr':
      effekte.klirre(e.ort);
      geraeusch('klirr');
      break;
    case 'los':
      geraeusch('klick');
      break;
    case 'genommen':
      geraeusch('blatt');
      break;
    case 'hinweis':
      effekte.hinweise(e.ort, texte[e.text], GOLD, lesezeitMs(texte[e.text]));
      break;
    case 'mag_nicht':
      effekte.schreibe(e.ort, texte.mag_nicht, 0xf0946c, ansicht.ausrufMs);
      break;
    case 'fiept':
      effekte.schreibe(e.ort, texte.fiep, 0xf0946c, ansicht.fiepMs);
      break;
    case 'wechsel':
      geraeusch('wechsel');
      break;
    case 'licht_an':
    case 'licht_aus':
      geraeusch('schaltet');
      break;
  }
}
