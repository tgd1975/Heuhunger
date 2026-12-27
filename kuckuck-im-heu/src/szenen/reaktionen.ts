import ansicht from '../../daten/ansicht.json';
import figuren from '../../../gemeinsam/daten/figuren.json';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { geraeusch, pfeife } from '../../../gemeinsam/ton';
import type { Effekte } from '../darstellung/Effekte';
import type { Loch } from '../darstellung/Loch';
import type { Ereignis, Taste } from '../regeln/typen';
import { texte } from '../texte';

/** Bild und Ton zu allem, was die Runde meldet. */
export function reagiere(e: Ereignis, effekte: Effekte, loch: (t: Taste) => Loch): void {
  switch (e.art) {
    case 'auftauchen':
      geraeusch(e.gast.wer === 'roboter' ? 'roboter' : 'landet');
      break;
    case 'treffer': {
      const { wer } = e.gast;
      const hier = loch(e.gast.taste);
      const feier = e.serie % ansicht.serieFeierAlle === 0;
      hier.kappe.lobe();
      effekte.fuettere(hier);
      effekte.schreibe(hier, `+${e.punkte}`, feier || e.zuZweit ? 0xfcd448 : FARBE.hell);
      effekte.herzen(hier, feier ? 4 : 1);
      if (hier.springt && wer !== 'roboter') effekte.popcorne(hier, wer, ansicht.sprungMs);
      geraeusch(hier.springt ? 'sprung' : 'salat');
      geraeusch('knabbern');
      if (feier && wer !== 'roboter') pfeife(figuren[wer].pfiff);
      break;
    }
    case 'daneben':
      effekte.lassFallen(loch(e.taste));
      if (e.abzug) effekte.schreibe(loch(e.taste), `-${e.abzug}`, 0xf0946c);
      if (e.richtig) loch(e.richtig).kappe.zeigHer();
      geraeusch('plumps');
      break;
    case 'verpasst':
      loch(e.gast.taste).kappe.zeigHer();
      break;
    case 'gesaugt':
      effekte.saugeEin(loch(e.gast.taste));
      if (e.abzug) effekte.schreibe(loch(e.gast.taste), `-${e.abzug}`, 0xf0946c);
      geraeusch('saugt');
      break;
    case 'haelt':
      geraeusch('blatt');
      break;
    case 'losgelassen':
      geraeusch('landet');
      break;
    case 'aufgegessen':
      effekte.schreibe(loch(e.gast.taste), `${texte.aufgegessen} +${e.punkte}`, 0xfcd448);
      effekte.herzen(loch(e.gast.taste), 4);
      geraeusch('ernte');
      break;
  }
}
