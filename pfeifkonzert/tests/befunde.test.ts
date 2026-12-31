import { describe, expect, it } from 'vitest';
import { BUCHSTABEN, toeneVon } from '../src/welt/melodien';
import { mit, vorDemAmt, vorDerStiege } from './staende';
import { Testspieler } from './Testspieler';

/** Stolpersteine aus der Prüfung von Garten, Amt und Stiege, jeder über dieselben Eingaben wie ein Mensch */

const BODEN = 146;

/** Was in den nächsten Sekunden gesagt wird */
function wart(s: Testspieler, sekunden: number): string[] {
  const ab = s.gesagt.length;
  s.warte(sekunden);
  return s.gesagt.slice(ab);
}

const raetsel = (s: Testspieler): string | undefined => {
  s.warte(0.1);
  return s.welt.hinweise.aktuell()?.id;
};

function brownieImGarten(): Testspieler {
  const s = new Testspieler('brownie', 3);
  s.bisZumHeft();
  s.brownieBisZumGarten();
  return s;
}

function brownieOben(): Testspieler {
  const s = brownieImGarten();
  s.brownieZumVogelhaus();
  s.brownieMachtPlatz();
  s.brownieErsterFlug();
  s.geh(96);
  s.waehle('selbst');
  s.pfeife('leicht');
  s.warte(3);
  expect(s.welt.fuss('brownie')).toBeLessThan(120);
  return s;
}

function brownieMitG(): Testspieler {
  const s = brownieImGarten();
  s.brownieZumVogelhaus();
  s.brownieMachtPlatz();
  s.brownieErsterFlug();
  s.brownieZiehtDieKraehen();
  s.brownieLachen();
  return s;
}

function muffinImGarten(): Testspieler {
  const s = new Testspieler('muffin', 3);
  s.bisZumHeft();
  s.muffinKapitel1();
  s.muffinInDenGarten();
  return s;
}

/** Die Flocken sind hart, Muffin steht an ihrem Fuß. */
function muffinAmFuss(): Testspieler {
  const s = muffinImGarten();
  s.muffinFlocken();
  expect(s.welt.fuss('muffin')).toBe(BODEN);
  return s;
}

/** Antippen und abwarten, bis er dort ist */
function tippe(s: Testspieler, was: { ziel: string } | { gehZu: number }): void {
  s.tu(was);
  s.warte(8);
  s.fertig();
}

describe('1: an der Stiege, bevor Frau Masche fragt', () => {
  for (const wer of ['muffin', 'brownie'] as const) {
    it(`gibt es eigene Hinweise (${wer}), im Vorzimmer weiter „hinauf“`, () => {
      const s = mit(wer, vorDerStiege(wer));
      expect(raetsel(s)).toBe('stufen');
      const gehoert = wart(s, 100);
      expect(gehoert).toContain(wer === 'muffin' ? 'DA OBEN BRENNT LICHT.' : 'DA OBEN BRENNT LICHT!');
      expect(gehoert).toContain(wer === 'muffin' ? 'ACHT STUFEN. ICH ZÄHL SIE EINZELN.' : 'HINAUF! BIS WER WAS SAGT!');
      expect(s.welt.hinweise.loesung()).toBe('GEH DIE STIEGE GANZ HINAUF.');
      s.stupse('hinunter');
      expect(raetsel(s)).toBe('hinauf');
      s.stupse('stiege');
      s.geh(s.welt.dingDaten('masche').x);
      expect(raetsel(s)).toBe('cafe');
    });
  }
});

describe('2: das H liegt, und wo Muffin steht', () => {
  it('oben und unten hört er je eigene Sätze, auch nach dem Neuladen', () => {
    const s = muffinImGarten();
    s.muffinFlocken();
    s.muffinHinauf();
    s.muffinEisWeich();
    expect(raetsel(s)).toBe('h-holen');
    expect(wart(s, 50)).toContain('ES LIEGT UNTEN. ICH BIN OBEN.');
    s.geh(150);
    s.geh(300);
    expect(raetsel(s)).toBe('h-unten');
    const unten = wart(s, 100);
    expect(unten).toContain('DAS H LIEGT IM SCHNEE.');
    expect(unten).toContain('UNTERM EISZAPFEN. WO DENN SONST.');
    expect(unten).not.toContain('ES LIEGT UNTEN. ICH BIN OBEN.');
    expect(s.welt.hinweise.loesung()).toBe('STUPS DAS H UNTERM EISZAPFEN AN.');
    s.neuLaden();
    expect(raetsel(s)).toBe('h-unten');
  });
});

describe('3: der Spatz ruft nur, wo man ihn hört', () => {
  const SPATZ = 'PFEIF JETZT NUR JA NICHTS LUSTIGES!';

  it('im Vorzimmer ja, in der Küche nicht', () => {
    const s = brownieImGarten();
    s.brownieZumVogelhaus();
    s.brownieMachtPlatz();
    s.brownieErsterFlug();
    s.brownieZiehtDieKraehen();
    s.stupse('spalt');
    s.stupse('tuer-kueche');
    expect(raetsel(s)).toBe('spatzen-hell');
    const kueche = wart(s, 200);
    expect(kueche).not.toContain(SPATZ);
    expect(kueche).not.toContain('MUFFIN HAT AUCH LACHEN MÜSSEN!');
    s.insVorzimmer();
    expect(wart(s, 100)).toContain(SPATZ);
  });
});

describe('4: nach HART auf den Flocken', () => {
  it('wer ein Bodenziel oder den Boden antippt, bleibt unten', () => {
    for (const was of [{ ziel: 'spalt' }, { ziel: 'fussspuren' }, { gehZu: 300 }] as const) {
      const s = muffinAmFuss();
      tippe(s, was);
      expect(s.welt.fuss('muffin'), JSON.stringify(was)).toBe(BODEN);
      expect(s.welt.x, JSON.stringify(was)).toBeGreaterThan(195);
    }
    const s = muffinAmFuss();
    tippe(s, { ziel: 'spalt' });
    s.stupse('spalt');
    expect(s.welt.raum.id).toBe('vorzimmer');
  });

  it('mit der Tastatur, auf die Flocken oder auf den Zapfen geht es hinauf', () => {
    const tastatur = muffinAmFuss();
    tastatur.geh(300);
    expect(tastatur.welt.fuss('muffin')).toBeLessThan(120);
    for (const ziel of ['flocken', 'eiszapfen']) {
      const s = muffinAmFuss();
      s.geh(120);
      tippe(s, { ziel });
      expect(s.welt.fuss('muffin'), ziel).toBeLessThan(140);
    }
  });

  it('am Fuß angestupst oder zweimal angetippt, steigt er hinauf und kommt mit dem Finger weiter', () => {
    const s = muffinAmFuss();
    expect(s.welt.ziel?.id).toBe('flocken');
    s.tu({ stupsen: true });
    s.fertig();
    expect(s.welt.fuss('muffin')).toBeLessThan(BODEN - 10);
    expect(s.gesagt).toContain('GEZÄHLT HAB ICH SIE NICHT. LIEBER NICHT.');
    tippe(s, { gehZu: 400 });
    expect(s.welt.fuss('muffin')).toBeLessThan(80);
  });

  it('geht es auch von rechts am Boden aus hinauf, wenn er die Flocken anstupst', () => {
    const s = muffinAmFuss();
    tippe(s, { ziel: 'spalt' });
    s.stupse('flocken');
    expect(s.welt.fuss('muffin')).toBeLessThan(BODEN - 10);
  });

  it('sagt oben am Ende, dass es nicht weitergeht', () => {
    const s = muffinImGarten();
    s.muffinFlocken();
    s.muffinHinauf();
    const ab = s.gesagt.length;
    s.geh(600);
    expect(s.gesagt.slice(ab)).toContain('WEITER GEHT ES NICHT. GUT SO.');
    expect(s.welt.raum.id).toBe('garten');
  });
});

describe('5: das A klingt erst in der Uhr', () => {
  it('auch nach dem Neuladen trägt sie den Stab nur', () => {
    const s = mit('brownie', vorDemAmt());
    s.brownieKeller();
    s.neuLaden();
    s.stupse('kellerstiege');
    expect(s.welt.figur.dauer).toBe('tragen');
    expect(s.welt.hatTon(5)).toBe(false);
    s.stupse('uhr');
    expect(s.welt.hatTon(5)).toBe(true);
  });
});

describe('6: oben im Vogelhaus', () => {
  it('ist ein Tipp außer Reichweite wie Weggehen', () => {
    for (const was of [{ ziel: 'spalt' }, { ziel: 'flocken' }, { ziel: 'eiszapfen' }, { gehZu: 300 }] as const) {
      const s = brownieOben();
      tippe(s, was);
      expect(s.welt.fuss('brownie'), JSON.stringify(was)).toBe(BODEN);
      expect(s.gesagt.at(-1), JSON.stringify(was)).toBe('NOCH EINMAL!');
    }
  });

  it('bleibt sie bei dem, was in Reichweite ist', () => {
    const s = brownieOben();
    tippe(s, { ziel: 'koerndln' });
    expect(s.welt.fuss('brownie')).toBeLessThan(120);
    s.pfeife('schwer');
    expect(s.welt.geloest('kraehen-im-schnee')).toBe(true);
  });
});

describe('7: mit dem G neu geladen', () => {
  it('kommt die Szene unterm Eiszapfen beim Betreten', () => {
    const s = brownieMitG();
    expect(s.welt.gemerkt('eiszapfen-probiert')).toBe(false);
    const ab = s.gesagt.length;
    s.neuLaden();
    expect(s.gesagt.slice(ab)).toContain('AU! KALT! AU!');
    expect(s.welt.gemerkt('eiszapfen-probiert')).toBe(true);
    s.stupse('spalt');
    expect(s.welt.raum.id).toBe('vorzimmer');
  });
});

describe('8: bevor die Krähen begrüßt haben', () => {
  it('schicken die Hinweise zuerst zum Vogelhaus', () => {
    const s = brownieImGarten();
    expect(raetsel(s)).toBe('zum-vogelhaus');
    const gehoert = wart(s, 100);
    expect(gehoert).toContain('BEIM VOGELHAUS IST WAS LOS!');
    expect(gehoert).toContain('DA SITZEN WELCHE! GANZ LINKS!');
    expect(gehoert).not.toContain('ICH KANN AUCH ANDERS SCHAUEN!');
    expect(s.welt.hinweise.loesung()).toBe('GEH IM GARTEN NACH LINKS ZUM VOGELHAUS.');
    s.brownieZumVogelhaus();
    expect(raetsel(s)).toBe('kraehen-finster');
  });
});

describe('9: fängt unterwegs ein Gespräch an', () => {
  const pfeifUnterwegs = (s: Testspieler, toene: number[]): void => {
    for (const ton of toene) s.tu({ ton });
  };
  const abwarten = (s: Testspieler): void => {
    for (let i = 0; i < 3; i++) {
      s.warte(3);
      s.fertig();
    }
  };

  it('wirkt FINSTER auf die Krähen nach der Begrüßung bei der Ankunft', () => {
    const s = brownieImGarten();
    s.tu({ ziel: 'kraehen' });
    pfeifUnterwegs(s, toeneVon(s.welt.melodien, 'finster'));
    abwarten(s);
    expect(s.welt.gemerkt('kraehen-begruesst')).toBe(true);
    expect(s.welt.geloest('platz')).toBe(true);
  });

  it('gelten auch zwei Töne davor und zwei danach', () => {
    const s = brownieImGarten();
    const toene = toeneVon(s.welt.melodien, 'finster');
    s.tu({ ziel: 'kraehen' });
    pfeifUnterwegs(s, toene.slice(0, 2));
    for (let i = 0; i < 600 && !s.welt.laeuftSzene; i++) s.tu();
    s.fertig();
    pfeifUnterwegs(s, toene.slice(2));
    abwarten(s);
    expect(s.welt.geloest('platz')).toBe(true);
  });

  it('wirkt CAFE auf der Stiege', () => {
    for (const wer of ['muffin', 'brownie'] as const) {
      const s = mit(wer, vorDerStiege(wer));
      s.tu({ ziel: wer === 'muffin' ? 'netz' : 'masche' });
      pfeifUnterwegs(
        s,
        [...'CAFE'].map((b) => BUCHSTABEN.indexOf(b)),
      );
      abwarten(s);
      expect(s.welt.gemerkt('masche-gefragt'), wer).toBe(true);
      expect(s.welt.geloest('cafe'), wer).toBe(true);
    }
  });

  it('bleibt nach der Pfeiltaste nichts Angetipptes übrig', () => {
    const s = brownieImGarten();
    s.geh(150);
    const x = s.welt.x;
    s.warte(3);
    expect(s.welt.x).toBe(x);
  });
});

describe('10: bei offenem Heft', () => {
  it('steht auch der angetippte Weg, und danach geht es weiter', () => {
    const s = brownieImGarten();
    s.tu({ gehZu: 300 });
    s.warte(0.3);
    s.tu({ heft: true });
    const x = s.welt.x;
    s.warte(5);
    expect(s.welt.x).toBe(x);
    expect(s.welt.figur.geht).toBe(false);
    s.tu({ heft: true });
    s.warte(5);
    expect(s.welt.x).toBeCloseTo(300, 0);
  });
});
