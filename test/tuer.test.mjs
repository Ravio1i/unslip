// Die Tür: Wege für neue Leute zuerst, ein Wort für den Passkey, der Code geht von selbst ab
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const quelle = readFileSync(new URL('../public/anmelden.js', import.meta.url), 'utf8');
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');

function lade(lager = {}) {
  const window = {}, localStorage = { getItem: k => lager[k] ?? null, setItem: (k, v) => { lager[k] = String(v); } };
  vm.runInNewContext(quelle, { window, localStorage, Konto: {} });
  return window.Anmelden;
}

// Ein Formular, das nur kann, was die Tür braucht
function formular() {
  const form = { isConnected: true, html: '', werte: {}, fokus: '' };
  const feld = id => ({ id, get value() { return form.werte[id] ?? ''; }, set value(v) { form.werte[id] = v; }, focus() { form.fokus = id; } });
  Object.defineProperty(form, 'innerHTML', { get: () => form.html, set(v) { form.html = v; form.werte = {}; form.meldung = ''; } });
  form.querySelector = was => {
    if (was === '.err') return form.html.includes('class="err"') ? { set textContent(t) { form.meldung = t; } } : null;
    if (was === '#mailcode') return form.html.includes('id="mailcode"') ? feld('mailcode') : null;
    if (was === '#email') return form.html.includes('id="email"') ? feld('email') : null;
    const id = /<input id="(\w+)"/.exec(form.html)?.[1];
    if (was === 'input') return id ? feld(id) : null;
    if (was === 'input,button') return id ? feld(id) : { focus() { form.fokus = 'knopf'; } };
    return null;
  };
  form.querySelectorAll = () => [];
  form.klick = an => form.onclick({ target: { closest: () => ({ dataset: { an } }) }, stopPropagation() {} });
  form.tippe = (id, wert) => { form.werte[id] = wert; form.oninput({ target: feld(id) }); };
  form.sende = () => form.onsubmit({ preventDefault() {}, stopPropagation() {} });
  return form;
}
const warte = () => new Promise(r => setTimeout(r, 0));
async function tuer({ wege, lager = {}, konto = {} }) {
  const window = {}, localStorage = { getItem: k => lager[k] ?? null, setItem: (k, v) => { lager[k] = String(v); } };
  vm.runInNewContext(quelle, { window, localStorage, Konto: { anbieter: async () => wege, ...konto } });
  const form = formular(), fertig = [];
  await window.Anmelden.zeige(form, { fertig: (...a) => { fertig.push(a); } });
  return { form, fertig, lager };
}
const knoepfe = html => [...html.matchAll(/<button[^>]*class="([^"]*)"[^>]*data-an="(\w+)"/g)].map(m => `${m[2]}:${m[1].split(' ')[0]}`);

test('Reihenfolge: Apple, Google, E-Mail, der Passkey nur vorn, wenn das Gerät einen kennt', () => {
  const A = lade();
  assert.deepEqual([...A.reihenfolge({ google: true, apple: true, email: true }, false)], ['apple', 'google', 'email']);
  assert.deepEqual([...A.reihenfolge({ google: true, email: true }, true)], ['passkey', 'google', 'email']);
  assert.deepEqual([...A.reihenfolge(null, false)], []);
});

test('Erster Besuch: drei Knöpfe, kein Feld, der Passkey klein darunter', async () => {
  const { form } = await tuer({ wege: { google: true, apple: true, email: true } });
  assert.deepEqual(knoepfe(form.html), ['apple:w', 'google:w', 'email:w', 'passkey:ruhig', 'zugang:ruhig']);
  assert.ok(!form.html.includes('<input'), 'das Feld kommt erst im nächsten Schritt');
  assert.match(form.html, /Mit Passkey anmelden/);
});

test('Kennt das Gerät einen Passkey, ist er der große Knopf und steht nicht doppelt da', async () => {
  const { form } = await tuer({ wege: { google: true, email: true }, lager: { 'unslip-passkey': '1' } });
  assert.deepEqual(knoepfe(form.html), ['passkey:go', 'google:w', 'email:w', 'zugang:ruhig']);
});

test('Nach der Anmeldung mit Passkey merkt sich das Gerät das, nach einem Abbruch nicht und ohne Meldung', async () => {
  const gut = await tuer({ wege: { email: true }, konto: { login: async () => false } });
  gut.form.klick('passkey'); await warte();
  assert.equal(gut.lager['unslip-passkey'], '1'); assert.equal(gut.fertig.length, 1);
  const ab = await tuer({ wege: { email: true }, konto: { login: async () => { throw Object.assign(new Error('x'), { name: 'NotAllowedError' }); } } });
  ab.form.klick('passkey'); await warte();
  assert.equal(ab.lager['unslip-passkey'], undefined); assert.equal(ab.fertig.length, 0); assert.ok(!ab.form.meldung);
});

test('Nur der Zugangscode: sein Feld steht gleich da', async () => {
  const { form, fertig } = await tuer({ wege: {}, konto: { code: async c => c === 'TESTTESTTEST' } });
  assert.match(form.html, /id="code"/);
  assert.deepEqual(knoepfe(form.html), ['passkey:ruhig']);
  form.werte.code = 'TESTTESTTEST'; form.sende(); await warte();
  assert.deepEqual(fertig, [[true, true]]);
});

test('E-Mail: Feld mit Fokus, der Code geht mit der sechsten Ziffer von selbst ab, genau einmal', async () => {
  const rufe = [];
  const { form, fertig } = await tuer({ wege: { email: true }, konto: {
    mailStart: async a => { rufe.push(['start', a]); return { challenge: 'c1' }; },
    mailLogin: async (c, code) => { rufe.push(['login', c, code]); await warte(); return false; },
  } });
  form.klick('email');
  assert.match(form.html, /id="email" type="email" autocomplete="email"[^>]*enterkeyhint="send"/); assert.equal(form.fokus, 'email');
  form.werte.email = 'post@example.com'; form.sende(); await warte();
  assert.match(form.html, /inputmode="numeric" autocomplete="one-time-code"/); assert.equal(form.fokus, 'mailcode');
  form.tippe('mailcode', '12345'); await warte();
  assert.equal(rufe.length, 1, 'fünf Ziffern schicken nichts ab');
  form.tippe('mailcode', '123 456'); form.sende(); await warte(); await warte();
  assert.deepEqual(rufe.slice(1), [['login', 'c1', '123456']]);
  assert.equal(fertig.length, 1);
});

test('Ein verbesserter Code geht nach dem Fehlschlag des alten einmal von selbst ab', async () => {
  const rufe = [];
  const { form, fertig } = await tuer({ wege: { email: true }, konto: {
    mailStart: async () => ({ challenge: 'c1' }),
    mailLogin: async (c, code) => { rufe.push(code); await warte(); if (code === '111111') throw Object.assign(new Error('code'), { status: 400 }); return false; },
  } });
  form.klick('email'); form.werte.email = 'post@example.com'; form.sende(); await warte();
  form.tippe('mailcode', '111111'); form.tippe('mailcode', '222222');
  await warte(); await warte(); await warte(); await warte();
  assert.deepEqual(rufe, ['111111', '222222']); assert.equal(fertig.length, 1);
});

test('Nach einem Erfolg oder wenn das Formular weg ist, geht nichts mehr von selbst ab', async () => {
  const rufe = [];
  const konto = { mailStart: async () => ({ challenge: 'c1' }), mailLogin: async (c, code) => { rufe.push(code); await warte(); if (code === '111111') throw Object.assign(new Error('code'), { status: 400 }); return false; } };
  const gut = await tuer({ wege: { email: true }, konto });
  gut.form.klick('email'); gut.form.werte.email = 'post@example.com'; gut.form.sende(); await warte();
  gut.form.tippe('mailcode', '333333'); gut.form.werte.mailcode = '444444'; await warte(); await warte(); await warte();
  assert.deepEqual(rufe, ['333333']); assert.equal(gut.fertig.length, 1);
  rufe.length = 0;
  const fort = await tuer({ wege: { email: true }, konto });
  fort.form.klick('email'); fort.form.werte.email = 'post@example.com'; fort.form.sende(); await warte();
  fort.form.tippe('mailcode', '111111'); fort.form.werte.mailcode = '222222'; fort.form.isConnected = false; await warte(); await warte(); await warte();
  assert.deepEqual(rufe, ['111111']);
});

test('Beim Verbinden einer Adresse schickt erst der Knopf den Code ab', async () => {
  const rufe = [], window = {}, form = formular();
  vm.runInNewContext(quelle, { window, localStorage: { getItem: () => null, setItem() {} }, Konto: { anbieter: async () => ({ email: true }), mailStart: async () => ({ challenge: 'c1' }), mailVerbinden: async (c, code) => { rufe.push(code); } } });
  await window.Anmelden.zeige(form, { verbinden: true, fertig() {} });
  form.werte.email = 'post@example.com'; form.sende(); await warte();
  form.tippe('mailcode', '123456'); await warte();
  assert.deepEqual(rufe, []);
  form.sende(); await warte();
  assert.deepEqual(rufe, ['123456']);
});

test('Ein falscher Code geht nicht von selbst nochmal ab', async () => {
  const rufe = [];
  const { form } = await tuer({ wege: { email: true }, konto: { mailStart: async () => ({ challenge: 'c1' }), mailLogin: async (c, code) => { rufe.push(code); throw Object.assign(new Error('code'), { status: 400 }); } } });
  form.klick('email'); form.werte.email = 'post@example.com'; form.sende(); await warte();
  form.tippe('mailcode', '111111'); await warte(); await warte(); await warte();
  assert.deepEqual(rufe, ['111111']); assert.equal(form.meldung, 'Der Code stimmt nicht.');
});

test('Zurück vom Code führt zur Adresse, die noch drinsteht', async () => {
  const { form } = await tuer({ wege: { email: true }, konto: { mailStart: async () => ({ challenge: 'c' }) } });
  form.klick('email'); form.werte.email = 'post@example.com'; form.sende(); await warte();
  form.klick('zurueck');
  assert.match(form.html, /id="email"/); assert.equal(form.werte.email, 'post@example.com');
  form.klick('zurueck');
  assert.ok(!form.html.includes('<input'));
});

test('Ein Wort: An der Tür und im Profil heißt es Passkey', () => {
  assert.ok(!/Fingerabdruck/.test(quelle), 'die Tür');
  assert.match(app, /'Passkey einrichten'/);
  assert.ok(!/Fingerabdruck (einrichten|neu ein)/.test(app), 'Profil und Hilfe');
  assert.match(app, /await db\.passkey\(\);Anmelden\.merkePasskey\?\.\(\)/, 'auch mit einer älteren anmelden.js aus dem Speicher');
});
