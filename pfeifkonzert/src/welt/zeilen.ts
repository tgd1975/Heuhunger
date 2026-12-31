/** Bricht an Wortgrenzen nach Zeichen um: Eine Sprechblase hat höchstens drei Zeilen zu 26 Zeichen. */
export function brich(text: string, zeichen: number): string[] {
  const zeilen: string[] = [];
  let zeile = '';
  for (const wort of text.split(' ')) {
    const versuch = zeile ? `${zeile} ${wort}` : wort;
    if (zeile && versuch.length > zeichen) {
      zeilen.push(zeile);
      zeile = wort;
    } else zeile = versuch;
  }
  if (zeile) zeilen.push(zeile);
  return zeilen;
}
