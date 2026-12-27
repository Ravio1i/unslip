// Das Formular zum Anmelden: an der Tür und zum Verbinden einer E-Mail-Adresse.
// Welche Wege es gibt, sagt der Server. Kennt er nur den Zugangscode, steht gleich dessen Feld da
window.Anmelden = (() => {
  const NAMEN = { google: 'Google', apple: 'Apple', email: 'E-Mail' }, E = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  let da = null;
  // Ohne Antwort bleibt der Zugangscode. Gemerkt wird nur, was wirklich vom Server kam
  const anbieter = async () => da ??= await Konto.anbieter().catch(() => null);
  // Was in ?login= steht, wenn Google oder Apple zurückschicken
  const meldung = grund => ({
    verbunden: 'Verbunden.', vergeben: 'Damit ist schon ein anderes Konto verbunden.', 'schon-da': 'Davon ist schon eines verbunden. Trenne es erst.',
    'kein-konto': 'Dazu gibt es noch kein Konto. Melde dich mit deinem Zugangscode an und verbinde den Weg im Profil.', 'zu-oft': 'Zu viele Versuche. Probier es später nochmal.', fehler: 'Die Anmeldung hat nicht geklappt.',
  })[grund];
  const fehlerText = e => !e.status ? 'Keine Verbindung. Bitte nochmal.' : ({
    code: 'Der Code stimmt nicht.', adresse: 'Das ist keine E-Mail-Adresse.', mail: 'Die Mail ließ sich gerade nicht verschicken. Versuch es gleich nochmal.', passkey: 'Diesen Fingerabdruck kenne ich nicht. Nimm einen anderen Weg.',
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
    const err = '<p class="err" role="alert"></p>', zu = '<button type="button" class="w" data-an="zurueck">Zurück</button>', finger = '<button type="button" class="go" data-an="passkey">Mit Fingerabdruck anmelden</button>';
    const zugang = `<label class="lab" for="code">Zugangscode</label><input id="code" autocomplete="off" autocapitalize="characters" spellcheck="false">${err}<button class="w">Mit Code anmelden</button>`;
    const mail = w.email ? `<label class="lab" for="email">E-Mail-Adresse</label><input id="email" type="email" autocomplete="email" autocapitalize="none" spellcheck="false">` : '';
    const INNEN = {
      start: () => verbinden ? `${mail}${err}${mail && '<button class="go">Code schicken</button>'}`
        : nurCode ? `${finger}<h2>Neues Gerät?</h2>${zugang}`
        : `${finger}<h2>Neues Gerät?</h2>${['google', 'apple'].filter(n => w[n]).map(n => `<button type="button" class="w" data-an="${n}">Mit ${NAMEN[n]} anmelden</button>`).join('')}${mail}${err}${mail && '<button class="w">Code schicken</button>'}<button type="button" class="ruhig" data-an="zugang">Mit Zugangscode anmelden</button>`,
      mail: () => `<p>Der Code ist unterwegs an ${E(email)}. Er gilt zehn Minuten.</p><label class="lab" for="mailcode">Code aus der Mail</label><input id="mailcode" inputmode="numeric" autocomplete="one-time-code" maxlength="7">${err}<button class="go">${verbinden ? 'Verbinden' : 'Anmelden'}</button>${zu}`,
      zugang: () => zugang + zu,
    };
    const geh = (s, fokus = true) => { schritt = s; form.innerHTML = INNEN[s](); const e = form.querySelector('#email'); if (e) e.value = email; if (fokus) form.querySelector('input,button')?.focus(); };
    const versuch = async f => {
      const l = [...form.querySelectorAll('button')]; l.forEach(b => { b.disabled = true; }); fehler('');
      try { await f(); } catch (e) { if (form.querySelector('.err')) fehler(e.name === 'NotAllowedError' ? 'Das hat nicht geklappt. Beim ersten Mal auf diesem Gerät nimm bitte einen anderen Weg.' : fehlerText(e)); } finally { l.forEach(b => { b.disabled = false; }); }
    };
    form.onclick = ev => {
      const k = ev.target.closest('[data-an]'); if (!k) return;
      ev.stopPropagation(); const was = k.dataset.an;
      if (was === 'zugang') geh('zugang');
      else if (was === 'zurueck') geh('start');
      else if (was === 'passkey') versuch(async () => fertig(await Konto.login()));
      else location.href = `/api/auth/${was}/start`;
    };
    form.onsubmit = ev => {
      ev.preventDefault(); ev.stopPropagation(); const wert = form.querySelector('input')?.value.trim(); if (!wert) return;
      versuch(async () => {
        if (schritt === 'zugang' || nurCode) return fertig(await Konto.code(wert), true);
        if (schritt === 'start') { email = wert; challenge = (await Konto.mailStart(wert)).challenge; return geh('mail'); }
        await fertig(await (verbinden ? Konto.mailVerbinden(challenge, wert) : Konto.mailLogin(challenge, wert)));
      });
    };
    geh('start', false); if (hinweis) fehler(hinweis);
    else if (verbinden) form.querySelector('input')?.focus();
  }
  return { zeige, anbieter, meldung, fehlerText, NAMEN };
})();
