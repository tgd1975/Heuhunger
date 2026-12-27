import ansicht from '../../daten/ansicht.json';
import figuren from '../../../gemeinsam/daten/figuren.json';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { geraeusch, pfeife } from '../../../gemeinsam/ton';
import type { Effekte } from '../darstellung/Effekte';
import type { Tastenkappe } from '../darstellung/Tastenkappe';
import type { Ereignis, Taste } from '../regeln/typen';
import { texte } from '../texte';

/** Bild und Ton zu allem, was die Runde meldet. */
export function reagiere(e: Ereignis, effekte: Effekte, kappe: (t: Taste) => Tastenkappe): void {
  switch (e.art) {
    case 'auftauchen':
      geraeusch(e.gast.wer === 'roboter' ? 'roboter' : 'landet');
      break;
    case 'treffer': {
      const { taste, wer } = e.gast;
      const feier = e.serie % ansicht.serieFeierAlle === 0;
      kappe(taste).lobe();
      effekte.fuettere(taste);
      effekte.schreibe(taste, `+${e.punkte}`, feier || e.zuZweit ? 0xfcd448 : FARBE.hell);
      effekte.herzen(taste, feier ? 4 : 1);
      geraeusch('salat');
      geraeusch('knabbern');
      if (feier && wer !== 'roboter') pfeife(figuren[wer].pfiff);
      break;
    }
    case 'daneben':
      effekte.lassFallen(e.taste);
      if (e.richtig) kappe(e.richtig).zeigHer();
      geraeusch('plumps');
      break;
    case 'verpasst':
      kappe(e.gast.taste).zeigHer();
      break;
    case 'gesaugt':
      effekte.saugeEin(e.gast.taste);
      if (e.abzug) effekte.schreibe(e.gast.taste, `-${e.abzug}`, 0xf0946c);
      geraeusch('saugt');
      break;
    case 'haelt':
      geraeusch('blatt');
      break;
    case 'losgelassen':
      geraeusch('landet');
      break;
    case 'aufgegessen':
      effekte.schreibe(e.gast.taste, `${texte.aufgegessen} +${e.punkte}`, 0xfcd448);
      effekte.herzen(e.gast.taste, 4);
      geraeusch('ernte');
      break;
  }
}
