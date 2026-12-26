# Unslip

[![Lizenz: AGPL-3.0](https://img.shields.io/badge/Lizenz-AGPL--3.0-blue)](LICENSE) [![Sponsern](https://img.shields.io/badge/Sponsern-GitHub-ea4aaa)](https://github.com/sponsors/Ravio1i)

*Back exercises with a 3D figure, timer, history and reminders. An installable web app on Cloudflare Workers, in German.*

Persönliche Rücken-App: Übungseinheiten mit 3D-Figur und Timer, Verlauf, Erinnerungen.
Läuft als ein Cloudflare Worker mit D1-Datenbank (EU) und einem Cron, der jede Minute fällige Erinnerungen prüft.
Beim Spaziergang zählt nur die Endzeit (Android hält die Seite bei gesperrtem Handy an). Sie steht in `meta/uhr`, und der Cron schickt am Ende eine Mitteilung.

- `public/` App (ohne Build-Schritt), `src/` Server
- `public/gym.js` Gym-Modus: Geräte, Übungen je Phase, Quellen. `npm test` prüft, dass nichts vor seiner Phase erscheint
- Textstile stehen oben in `public/index.html` (`--f1` bis `--f4`, Stärken 400 und 600). Keine weiteren Größen anlegen. Hinweise `.phin`, Warnungen `.phin.warn`, Vorschläge und Fragen `.auf`, Erklärungen über `klapp()` in app.js, Schalter `.schalt` mit `role="switch"`
- Profil (`#mehr`): Übersicht aus Karten `.grp` mit Zeilen `pzeile()`, Unterseiten `erinnern`, `musik`, `konto`, `privat` (Liste `PROF` in app.js)
- `public/gut.js` „Tut mir gut“: markierte Übungen (`meta/gut`) kommen in passende Einheiten dazu, Sperren gehen vor
- `public/ort.js` Büro, Unterwegs, Nur sitzen, Im Bett: welche Übungen dort gehen, wie lange die Auswahl gilt
- Vorschau auf „Heute“: `schau()` in app.js zeigt die vorgeschlagene Einheit als Streifen zum Wischen, mit stehenden Bildern aus `fig/`
- Vor dem Start fragt `frag()` in app.js, wie es gerade ist (Seite `vorher`, Überspringen geht immer). Nicht, wenn der letzte Eintrag jünger als 15 Minuten ist, beim Weitermachen, beim Bewegungstest und unter „Gerade schlimm“
- „Heute“: `kopfZeile()` (Phase, Ort, Profil), letzter Eintrag, Vorschlag, darunter `deinTag()` als Zeitlinie. Sobald jemand etwas einträgt, steht dort nur noch die Frage (`fragt()`)
- Knöpfe: `.go` gefüllt, einer je Ansicht. Alle anderen getönt (`--ctl`) ohne Rahmen. Auf den Seiten in `FUSS` (app.js) liegt der letzte `.go` fest unten und ersetzt die Leiste, dort braucht es oben ein „Zurück“
- `public/dauer.js` Dauer der Einheit (`meta/dauer`): der Regler auf „Heute“ und unter „Einheiten“ („Nach Zeit“, `dFrei()`, dort wählt man auch die Phase selbst) stellt die Einheit so zusammen, dass sie samt Seitenwechsel und Pausen in die Zeit passt. Was infrage kommt, sagt `dVorrat()` in app.js, gemischt wird nach `X[id].art`. Neue Übungen kommen von selbst dazu
- `public/eigen.js` Eigene Einheiten (`meta/einheiten`): Auswahl aller Übungen und welche davon heute mitlaufen. Eine Einheit hat mehrere Übungen, im Code heißt sie an vielen Stellen noch „runde“
- `public/koerper.js` Körper zum Bemalen: welche Stelle zu welchem Körperteil und zu welcher Ausstrahlung gehört, dazu die 3D-Ansicht. Ein Eintrag hat dann `stellen: [{lv, r, p}]`, `level` und `reach` werden immer daraus mitgespeichert. Netz `koerper.bin` aus MakeHuman (CC0), gebaut mit `werkzeug/koerper.mjs`. Bei allen Schmerzfragen gleich: `wieStark` in `app.js`
- Neue Übung: Text in `X` und Tipp in `TI` (`public/daten.js`), Pose in `P` (`public/figur.js`), Phase in `UEBUNG` (`public/phase.js`), Bild `public/fig/<Kennung>.webp` (544 × 384, Pose am Ende der Bewegung), Art in `ARTEN`. Kreise und Sprünge: `rk` in `X`, `rund`/`sp`/`loop` in `P`. `test/abwechslung.test.mjs` prüft, dass nichts fehlt
- `ABWECHSELN` in `public/phase.js`: welche Einheiten sich auf „Heute“ je Phase abwechseln. Die Seite „Einheiten“ zeigt die eigene Phase und „Beruhigen“ offen, die anderen zum Aufklappen (`phListe` in app.js)
- `public/musik.js` Musik über Spotify (Web API, PKCE ohne Secret). `ID` ist die Client-ID, leer blendet alles aus. Zugang liegt nur auf dem Gerät, `musik()` in app.js entscheidet, wann etwas läuft. Weiterleitung nach der Anmeldung: `https://app.unslip.workers.dev/`, genau so im Spotify-Dashboard
- `public/rueckblick.js` zählt den Rückblick auf dem Gerät aus. `src/ki.js` macht daraus mit Workers AI Empfehlungen für den Alltag, nur nach Einschalten (`meta/ki` `tipps`) und nur aus diesen Zeilen. Übungen empfiehlt die KI nie
- `src/symptide.js` übernimmt Einheiten, Schmerz und Nächte der Person mit `symptide = 1` in `personen` (Adresse: `SYMPTIDE_URL` in `wrangler.jsonc`) in ihr Tagebuch Symptide, gleicher Eintrag bei späteren Änderungen. Wartendes liegt in der Tabelle `symptide`. Schlüssel: Secret `SYMPTIDE_KEY`, gleicher Wert wie `UNSLIP_KEY` in Symptide, ohne ihn ist es aus
- `npm run dev` startet lokal, `npm test` prüft Übungsregeln, Zeitplan, Push, Server (mit Test-Datenbank im Speicher) und den Offline-Speicher
- Tabellen legt der Server selbst an. Online stellen: siehe „Versionen und Deployments“
- Wer die App nutzt, steht nur in der Tabelle `personen`, nie im Repo: `INSERT INTO personen(id, name, start) VALUES('…', '…', '<SHA-256 des Codes, base64url>')`. Das wirkt sofort, ohne Release. Wer dort gelöscht wird, kommt sofort nicht mehr hinein. Jede Person hat eigenen Code, eigene Einträge, Passkeys und Erinnerungen. Der Code bestimmt, wer man ist.
- Anmeldung: Zugangscode, danach Passkey. In der Datenbank steht nur der SHA-256 jedes Codes. Wer in der App einen neuen Code erstellt, ersetzt ihn, der neue Hash steht dann in der Tabelle `codes`. Kein Zugang mehr: Zeile der Person dort löschen, dann gilt wieder `start` aus `personen`.
- `public/daten.js` `NOT`: die Warnzeichen, nur an dieser einen Stelle ändern. `public/erkunden.js` `pausen`: welche Übungen nach einem Abbruch oder schlechten Test pausieren
- Einheiten werden am Ende sofort gespeichert (`offen: true`), die Antwort danach kommt in denselben Eintrag
- Gesundheitsdaten gehören nicht in dieses Repository.

## Versionen und Deployments

**Heute noch:** Cloudflare Workers Builds stellt jeden Commit auf `main` nach `npm test` direkt auf prod, also auf die echten Einträge. Der folgende Ablauf gilt erst nach „Einmal einrichten“.

| Umgebung | Adresse | Was dort läuft |
|---|---|---|
| dev | https://dev.unslip.workers.dev | jeder Merge auf `main`, nur erfundene Einträge |
| prod | https://app.unslip.workers.dev | nur Versionen `vX.Y.Z`, echte Einträge |

- Gearbeitet wird auf Branches, nach `main` geht es per Pull Request mit Squash-Merge. Der Titel ist ein Conventional Commit, daraus entsteht die Version: `feat:` hebt die mittlere Stelle an, `fix:` die letzte, die übrigen keine.
- Release: Actions > `release` > Run workflow. Mit `dry_run` zeigt es nur die nächste Version. Auf prod geht es erst, wenn die Repo-Variable `PROD_ENABLED` auf `true` steht.
- Zurückrollen: Actions > `deploy` > `prod` mit einer älteren Version. Die Datenbank geht dabei nicht zurück, Tabellen deshalb nur ergänzen.
- Welche Version läuft, steht unter `/version.json`. Notfalls von Hand: `npm run deploy`.

### Einmal einrichten

1. Erledigt: Datenbank `unslip-dev` mit EU-Vorgabe, die `database_id` steht in `wrangler.jsonc` unter `env.dev`
2. Erledigt: eigener Zugang „Test“ für dev, er steht in der Datenbank `unslip-dev`
3. Repo-Secret `CLOUDFLARE_API_TOKEN`, nur für dieses Cloudflare-Konto, mit den Rechten Workers Editor und D1 Write. Workers Editor legt keinen neuen Worker an: `dev` entsteht mit `npx wrangler deploy --env dev` von Hand
4. Repo-Variable `DEV_ENABLED` auf `true` setzen und den Stand auf dev prüfen
5. Im Cloudflare-Dashboard beim Worker `app` unter Settings > Builds die Verbindung zum Repo trennen, auch die Vorschau für andere Branches. Sonst geht `main` weiter direkt auf prod
6. Repo-Variable `PROD_ENABLED` auf `true` setzen, danach ein Release starten
7. Settings > General > Pull Requests: beim Squash-Merge „Pull request title“ als Vorgabe wählen

## Mitmachen

Fragen und Ideen gehören in die [Discussions](https://github.com/Ravio1i/unslip/discussions), Fehler in die [Issues](https://github.com/Ravio1i/unslip/issues/new/choose). Wie du mitentwickelst, steht in [CONTRIBUTING.md](CONTRIBUTING.md), der Umgang miteinander im [Verhaltenskodex](CODE_OF_CONDUCT.md). Sicherheitslücken bitte vertraulich melden, siehe [SECURITY.md](SECURITY.md). Wenn dir die App hilft, freue ich mich über [Unterstützung](https://github.com/sponsors/Ravio1i).

Unslip ersetzt keine ärztliche Beratung. Bei starken oder neuen Beschwerden bitte ärztlich abklären lassen.

## Lizenz

Copyright 2026 Luka (@Ravio1i) und Beitragende. [AGPL-3.0-only](LICENSE). Die Lizenz gibt kein Recht, unter dem Namen dieser App aufzutreten. Three.js steht unter der MIT-Lizenz (`licenses/three-MIT.txt`), die Schrift Figtree unter der SIL Open Font License (`licenses/Figtree-OFL.txt`), das Körpernetz aus MakeHuman unter CC0.
