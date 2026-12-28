// Das Formular zum Anmelden: an der Tür und zum Verbinden einer E-Mail-Adresse.
// Welche Wege es gibt, sagt der Server. Kennt er nur den Zugangscode, steht gleich dessen Feld da.
// Zuerst stehen nur Knöpfe da: Apple, Google, E-Mail. Das Feld für die Adresse kommt im nächsten Schritt
window.Anmelden = (() => {
  const NAMEN = { google: 'Google', apple: 'Apple', email: 'E-Mail' }, E = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  // Die Zeichen von Apple und Google in ihren eigenen Farben und Formen, so verlangen es beide
  const ZEICHEN = {
    apple: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>',
    google: '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>',
    email: '<svg class="strich" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7.5 8 6 8-6"/></svg>',
  };
  // Kennt dieses Gerät schon einen Passkey? Das merkt sich nur das Gerät, der Server erfährt es nicht
  const PK = 'unslip-passkey';
  const kennt = () => { try { return localStorage.getItem(PK) === '1'; } catch (_) { return false; } };
  const merkePasskey = () => { try { localStorage.setItem(PK, '1'); } catch (_) {} };
  // Der Code aus der Mail: nur die Ziffern zählen, Leerzeichen und Striche vom Einfügen nicht
  const ziffern = t => String(t).replace(/\D/g, '').slice(0, 6);
  // Was an der Tür steht, von oben nach unten. Wege, die beim ersten Besuch gehen, zuerst.
  // Der Passkey ist nur dann der große Knopf, wenn dieses Gerät schon einen kennt
  const reihenfolge = (w, mitPasskey) => { const wege = ['apple', 'google', 'email'].filter(n => w?.[n]); return mitPasskey ? ['passkey', ...wege] : wege; };
  let da = null;
  // Ohne Antwort bleibt der Zugangscode. Gemerkt wird nur, was wirklich vom Server kam
  const anbieter = async () => da ??= await Konto.anbieter().catch(() => null);
  // Was in ?login= steht, wenn Google oder Apple zurückschicken
  const meldung = grund => ({
    verbunden: 'Verbunden.', vergeben: 'Damit ist schon ein anderes Konto verbunden.', 'schon-da': 'Davon ist schon eines verbunden. Trenne es erst.',
    'kein-konto': 'Dazu gibt es noch kein Konto. Melde dich mit deinem Zugangscode an und verbinde den Weg im Profil.', 'zu-oft': 'Zu viele Versuche. Probier es später nochmal.', fehler: 'Die Anmeldung hat nicht geklappt.',
  })[grund];
  const fehlerText = e => !e.status ? 'Keine Verbindung. Bitte nochmal.' : ({
    code: 'Der Code stimmt nicht.', adresse: 'Das ist keine E-Mail-Adresse.', mail: 'Die Mail ließ sich gerade nicht verschicken. Versuch es gleich nochmal.', passkey: 'Diesen Passkey kenne ich nicht. Nimm einen anderen Weg.',
    'zu oft': meldung('zu-oft'), 'kein konto': meldung('kein-konto'), vergeben: meldung('vergeben'), 'schon da': meldung('schon-da'),
  })[e.message] || meldung('fehler');

  // form: leeres <form>. fertig(anders, code) läuft nach der Anmeldung. anders: vorher war jemand anderes angemeldet, code: es war der Zugangscode.
  // verbinden: nur E-Mail, für das angemeldete Konto
  async function zeige(form, { fertig, verbinden = false, hinweis = '' }) {
    form.noValidate = true;
    let schritt = '', challenge = '', email = '';
    const w = await anbieter() || {}, nurCode = !verbinden && !w.google && !w.apple && !w.email;
    if (!form.isConnected) return;
    const fehler = t => { form.querySelector('.err').textContent = t; };
    const err = '<p class="err" role="alert"></p>', zu = '<button type="button" class="w" data-an="zurueck">Zurück</button>';
    const gross = kennt(), oben = reihenfolge(w, gross);
    const knopf = n => n === 'passkey' ? '<button type="button" class="go" data-an="passkey">Mit Passkey anmelden</button>'
      : `<button type="button" class="w weg" data-an="${n}">${ZEICHEN[n]}Mit ${NAMEN[n]} anmelden</button>`;
    const klein = `<div class="neben">${gross ? '' : '<button type="button" class="ruhig" data-an="passkey">Mit Passkey anmelden</button>'}${nurCode ? '' : '<button type="button" class="ruhig" data-an="zugang">Zugangscode</button>'}</div>`;
    const zugang = `<label class="lab" for="code">Zugangscode</label><input id="code" autocomplete="off" autocapitalize="characters" spellcheck="false">${err}<button class="${gross ? 'w' : 'go'}">Mit Code anmelden</button>`;
    const adresse = `<label class="lab" for="email">E-Mail-Adresse</label><input id="email" type="email" autocomplete="email" autocapitalize="none" spellcheck="false" enterkeyhint="send">${err}<button class="go">Code schicken</button>`;
    const INNEN = {
      start: () => verbinden ? (w.email ? adresse : err)
        : nurCode ? `${gross ? knopf('passkey') + '<h2>Oder</h2>' : ''}${zugang}${klein}`
        : `${err}${oben.map(knopf).join('')}${klein}`,
      adresse: () => adresse + zu,
      mail: () => `<p>Der Code ist unterwegs an ${E(email)}. Er gilt zehn Minuten.</p><label class="lab" for="mailcode">Code aus der Mail</label><input id="mailcode" inputmode="numeric" autocomplete="one-time-code" maxlength="12">${err}<button class="go">${verbinden ? 'Verbinden' : 'Anmelden'}</button>${zu}`,
      zugang: () => zugang + zu,
    };
    const geh = (s, fokus = true) => { schritt = s; form.innerHTML = INNEN[s](); const e = form.querySelector('#email'); if (e) e.value = email; if (fokus) form.querySelector('input,button')?.focus(); };
    let laeuft = false, gesendet = '';
    // Wer den Code verbessert, während der alte noch unterwegs war: Der neue geht nach dessen Fehlschlag einmal von selbst ab.
    // Nie nach einem Erfolg und nie, wenn das Formular inzwischen weg ist
    const offen = () => { const c = form.isConnected && schritt === 'mail' && !verbinden && form.querySelector('#mailcode'), neu = c ? ziffern(c.value || '') : ''; return neu.length === 6 && neu !== gesendet; };
    const versuch = async f => {
      if (laeuft) return; laeuft = true;
      const l = [...form.querySelectorAll('button')]; l.forEach(b => { b.disabled = true; }); fehler('');
      // Wer den Dialog des Passkeys schließt, hat nichts falsch gemacht: keine Meldung
      let schief = false;
      try { await f(); } catch (e) { schief = true; if (e.name !== 'NotAllowedError' && form.querySelector('.err')) fehler(fehlerText(e)); } finally { laeuft = false; l.forEach(b => { b.disabled = false; }); }
      if (schief && offen()) ab();
    };
    const mailSchritt = () => verbinden ? 'start' : 'adresse';
    form.onclick = ev => {
      const k = ev.target.closest('[data-an]'); if (!k) return;
      ev.stopPropagation(); const was = k.dataset.an;
      if (was === 'zugang') geh('zugang');
      else if (was === 'email') geh('adresse');
      else if (was === 'zurueck') geh(schritt === 'mail' ? mailSchritt() : 'start');
      else if (was === 'passkey') versuch(async () => { const anders = await Konto.login(); merkePasskey(); await fertig(anders); });
      else location.href = `/api/auth/${was}/start`;
    };
    const ab = () => {
      const feld = form.querySelector('input'), wert = feld?.value.trim(); if (!wert) return;
      versuch(async () => {
        if (schritt === 'zugang' || (nurCode && schritt === 'start')) return fertig(await Konto.code(wert), true);
        if (schritt !== 'mail') { email = wert; challenge = (await Konto.mailStart(wert)).challenge; return geh('mail'); }
        gesendet = ziffern(wert); await fertig(await (verbinden ? Konto.mailVerbinden(challenge, gesendet) : Konto.mailLogin(challenge, gesendet)));
      });
    };
    form.onsubmit = ev => { ev.preventDefault(); ev.stopPropagation(); ab(); };
    // Mit der sechsten Ziffer geht der Code von selbst ab, auch beim Einfügen und beim Vorschlag der Tastatur.
    // Beim Verbinden nicht: Dort ändert der Code das Konto, das bestätigt der Knopf
    form.oninput = ev => { if (!verbinden && ev.target.id === 'mailcode' && ziffern(ev.target.value).length === 6) ab(); };
    geh('start', false); if (hinweis) fehler(hinweis);
    else if (verbinden) form.querySelector('input')?.focus();
  }
  return { zeige, anbieter, meldung, fehlerText, NAMEN, reihenfolge, ziffern, kennt, merkePasskey };
})();
