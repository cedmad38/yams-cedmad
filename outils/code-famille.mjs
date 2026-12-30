// Choisit ou change le code famille. Le code n'est ni affiché ailleurs, ni enregistré : seule sa clé va dans la base.
import { pbkdf2Sync } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const nettoie = c => c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const calcule = c => pbkdf2Sync(nettoie(c), 'jeux-maduli', 200000, 32, 'sha256').toString('hex');

const TITRE = 'Code famille des Jeux Maduli';
const fenetre = (texte, options) => {
  try {
    return execFileSync('osascript', ['-e', 'on run argv', '-e', 'activate', '-e', `display dialog (item 1 of argv) with title "${TITRE}" ${options}`, '-e', 'end run', texte], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch { return null; } // Annuler
};
const demande = texte => {
  const r = fenetre(texte, 'default answer "" buttons {"Annuler", "Continuer"} default button 2 cancel button 1 giving up after 900');
  if (r === null || /gave up:true/.test(r)) return null;
  return r.replace(/^.*?text returned:/s, '').replace(/, gave up:false\s*$/, '');
};
const dit = texte => { fenetre(texte, 'buttons {"OK"} default button 1 giving up after 900'); };

if (process.argv[2] !== '--test') {
  let debut = '';
  for (;;) {
    const a = demande(debut + 'Choisissez au moins 12 lettres ou chiffres, par exemple trois mots faciles à retenir.\n\nMajuscules, accents, espaces et tirets ne comptent pas. Si un code existe déjà, il sera remplacé.');
    if (a === null) { console.log('annulé'); break; }
    if (nettoie(a).length < 12) { debut = 'TROP COURT : il faut au moins 12 lettres ou chiffres.\n\n'; continue; }
    const b = demande('Tapez le même code une deuxième fois, pour être sûr.');
    if (b === null) { console.log('annulé'); break; }
    if (nettoie(a) !== nettoie(b)) { debut = 'LES DEUX CODES ÉTAIENT DIFFÉRENTS, on recommence.\n\n'; continue; }
    const d = mkdtempSync(join(tmpdir(), 'famille-')), f = join(d, 'cles.json');
    try {
      writeFileSync(f, JSON.stringify({ [calcule(a)]: true }), { mode: 0o600 });
      execFileSync('firebase', ['database:set', '/cles', f, '--force', '--project', 'yams-cedmad', '--instance', 'yams-cedmad-default-rtdb'], { cwd: d, stdio: 'ignore' });
      console.log('enregistré');
      dit('C\'est fait : le code famille est enregistré.\n\nNotez-le bien : personne ne peut le relire ensuite. Il sera demandé une fois par téléphone.');
    } catch { console.log('échec'); dit('La base n\'a pas répondu. Rien n\'a été changé.'); }
    finally { rmSync(d, { recursive: true, force: true }); }
    break;
  }
}
