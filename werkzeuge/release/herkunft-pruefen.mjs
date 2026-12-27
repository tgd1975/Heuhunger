/**
 * Prüft, dass der Stand auf `release` unverändert von `main` kommt: Der Commit selbst oder
 * ein Elternteil des Merges liegt auf main und hat genau denselben Inhalt.
 * Aufruf: node werkzeuge/release/herkunft-pruefen.mjs   (braucht origin/main)
 */
import { spawnSync } from 'node:child_process';
import { WURZEL, git, scheitere } from './gemeinsam.mjs';

const liegtAufMain = (commit) => spawnSync('git', ['merge-base', '--is-ancestor', commit, 'origin/main'], { cwd: WURZEL }).status === 0;
const inhalt = (commit) => git('rev-parse', `${commit}^{tree}`);

const [kopf, ...eltern] = git('rev-list', '--parents', '-n', '1', 'HEAD').split(' ');
const quelle = [kopf, ...eltern].find((c) => inhalt(c) === inhalt(kopf) && liegtAufMain(c));
if (!quelle) scheitere('Dieser Stand kommt nicht unverändert von main. Änderungen zuerst nach main bringen, dann main nach release mergen (Merge-Commit, kein Squash).');
console.log(`Entspricht ${quelle.slice(0, 7)} auf main.`);
