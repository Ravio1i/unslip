// Hält persönliche Daten aus dem Repo: läuft vor jedem Commit und Push (.githooks) und als Pflicht in der CI (security).
// Geprüft wird nur Neues: hinzugefügte Zeilen, Dateinamen, Commit-Texte, in der CI auch Titel und Text des Pull Requests.
// Namen kann kein Muster erkennen. Sie stehen deshalb in einer privaten Liste, nie hier: je Zeile einer in
// ~/.config/datenschutz/namen.txt oder in PRIVATE_NAMEN (in der CI das gleichnamige Secret).
// Ein Fund nennt nur Ort und Art, nie den Wert, denn das Protokoll der CI ist öffentlich.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const MAIL_OK = /@(example\.(com|org|net|de)|beispiel\.de|users\.noreply\.github\.com|anthropic\.com|discipals\.app|[a-z]\.[a-z]{2,3})$/i;
const REGELN = [
  // Erlaubt ist nur die erfundene Person „Test“
  ['Zugangscode einer Person (Hash)', z => /["']?code["']?\s*:\s*["'][\w-]{43}["']/.test(z) && !/"name"\s*:\s*"Test"/.test(z)],
  ['Zugangscode einer Person (SQL)', z => /\bINTO\s+personen\b.*['"][\w-]{43}['"]/i.test(z) && !/'Test'/.test(z)],
  ['Zugangscode im Klartext', z => (z.match(/(?<![\w-])[A-HJ-NP-Z2-9]{12,32}(?![\w-])/g) || []).some(c => /\d/.test(c) && /[A-Z]/.test(c) && !/ABCDEFGH/.test(c))],
  ['E-Mail-Adresse', z => (z.match(/[\w.+-]+@[\w-]+(\.[\w-]+)*\.[a-z]{2,}/gi) || []).some(m => !MAIL_OK.test(m))],
  ['Telefonnummer', z => /(?<![\w.])(\+49|0049|0)[ /-]?1[5-7]\d[ /-]?\d{3,4}[ ]?\d{3,5}(?!\w)/.test(z)],
  ['IBAN', z => /(?<!\w)DE\d{2} ?(\d{4} ?){4}\d{2}(?!\w)/.test(z)]
];
const DATEI = /(^|\/)(\.env(\..+)?|\.dev\.vars(\..+)?|[^/]+\.(sqlite3?|db|pem|p8|p12|key))$/, DATEI_OK = /\.(example|beispiel)$/;
const OHNE = /(^|\/)package-lock\.json$|\.min\.js$|^LICENSE$|^licenses\//;

export function namensliste(env = process.env, datei = join(homedir(), '.config/datenschutz/namen.txt')) {
  const roh = (env.PRIVATE_NAMEN || '') + '\n' + (existsSync(datei) ? readFileSync(datei, 'utf8') : '');
  return [...new Set(roh.split(/[\n,;]/).map(n => n.trim()).filter(n => n.length > 1))];
}

export function pruefe(zeile, namen = []) {
  const f = REGELN.filter(([, r]) => r(zeile)).map(([n]) => n);
  // Ganze Wörter, egal ob groß oder klein, auch mit angehängtem s
  if (namen.some(n => new RegExp(`(?<!\\p{L})${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?(?!\\p{L})`, 'iu').test(zeile))) f.push('Name aus der privaten Liste');
  return f;
}

export function pruefeDiff(diff, namen = []) {
  const funde = [];
  let datei = '', nr = 0, kopf = false;
  for (const z of diff.split('\n')) {
    if (z.startsWith('diff --git ')) { kopf = true; datei = ''; }
    else if (kopf && z.startsWith('+++ ')) {
      datei = z.slice(4).replace(/^"?b\//, '').replace(/"?\t?$/, '');
      if (datei !== '/dev/null') {
        if (DATEI.test(datei) && !DATEI_OK.test(datei)) funde.push([datei, 'Datei gehört nicht ins Repo']);
        if (pruefe(datei, namen).includes('Name aus der privaten Liste')) funde.push(['(Dateiname)', 'Name aus der privaten Liste']);
      }
    } else if (z.startsWith('@@')) { kopf = false; nr = +z.match(/\+(\d+)/)[1]; }
    else if (!kopf && z.startsWith('+')) {
      if (!OHNE.test(datei)) for (const f of pruefe(z.slice(1), namen)) funde.push([`${datei}:${nr}`, f]);
      nr++;
    }
  }
  return funde;
}

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 29 });
const DIFF = ['--no-color', '--no-ext-diff', '--no-renames', '-U0'];

// Jeder Commit einzeln: was in einem steht und im nächsten verschwindet, bleibt trotzdem in der Historie
export function pruefeCommits(commits, namen) {
  return commits.flatMap(c => {
    const kurz = c.slice(0, 7), text = git('show', '-s', '--format=%B', c).split('\n');
    return [
      ...text.flatMap(z => pruefe(z, namen).map(f => [`${kurz} Commit-Text`, f])),
      ...pruefeDiff(git('show', '--format=', '-m', '--first-parent', ...DIFF, c), namen).map(([o, f]) => [`${kurz} ${o}`, f])
    ];
  });
}

function main([art, wert]) {
  const namen = namensliste(), liste = (...a) => git('rev-list', ...a).split('\n').filter(Boolean);
  let funde = [];
  if (art === '--staged') funde = pruefeDiff(git('diff', '--cached', ...DIFF), namen);
  else if (art === '--bereich') {
    funde = pruefeCommits(liste(wert), namen);
    (process.env.PR_TEXT || '').split('\n').forEach(z => pruefe(z, namen).forEach(f => funde.push(['Titel, Branch oder Text des Pull Requests', f])));
  } else if (art === '--push') {
    // Von git auf der Eingabe: lokaler Ref, Commit, Ref auf GitHub, Commit dort
    for (const z of readFileSync(0, 'utf8').split('\n').filter(Boolean)) {
      const [, sha, ziel] = z.split(' ');
      if (/^0+$/.test(sha)) continue;
      funde.push(...pruefeCommits(liste(sha, '--not', '--remotes'), namen));
      pruefe(ziel.replace(/[-_/]/g, ' '), namen).forEach(f => funde.push(['Name des Branches', f]));
    }
  } else { console.error('Aufruf: datenschutz.mjs --staged | --bereich A..B | --push'); process.exit(2); }

  if (!namen.length) console.log('Hinweis: keine private Namensliste gefunden, Namen werden nicht geprüft (CONTRIBUTING.md, „Persönliche Daten“).');
  if (!funde.length) return console.log('Datenschutz: nichts gefunden.');
  for (const [ort, f] of new Map(funde.map(x => [x.join(), x])).values()) console.error(`${process.env.GITHUB_ACTIONS ? '::error::' : '  '}${ort}: ${f}`);
  console.error('\nGestoppt: Das darf nicht ins Repo. Bitte entfernen, auch aus schon gemachten Commits, denn die Historie bleibt sichtbar.');
  process.exit(1);
}
if (process.argv[1]?.endsWith('datenschutz.mjs')) main(process.argv.slice(2));
