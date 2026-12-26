// Hell oder dunkel, gilt nur für dieses Gerät. Läuft vor allem anderen, damit beim Öffnen nichts aufblitzt.
// Ohne Auswahl entscheidet die Einstellung des Geräts
window.Hell = (() => {
  const K = 'unslip-hell', ARTEN = { '': 'Auto', light: 'Hell', dark: 'Dunkel' };
  let art = ''; try { art = localStorage.getItem(K) || ''; } catch (_) {}
  const zeig = () => { if (art) document.documentElement.dataset.theme = art; else delete document.documentElement.dataset.theme; };
  if (!Object.hasOwn(ARTEN, art)) art = '';
  zeig();
  return { ARTEN, art: () => art, setze(a) { art = Object.hasOwn(ARTEN, a) ? a : ''; try { art ? localStorage.setItem(K, art) : localStorage.removeItem(K); } catch (_) {} zeig(); } };
})();
