# Unslip

[![Licence: AGPL-3.0](https://img.shields.io/badge/licence-AGPL--3.0-blue)](LICENSE) [![Sponsor](https://img.shields.io/badge/sponsor-GitHub-ea4aaa)](https://github.com/sponsors/Ravio1i)

Personal back care app: exercise sessions with a 3D figure and timer, history, reminders. An installable web app, itself in German.
Runs as one Cloudflare Worker with a D1 database (EU) and a cron job that checks for due reminders every minute.
For walks only the end time counts (Android suspends the page while the phone is locked). It is stored in `meta/uhr`, and the cron job sends a notification at the end.

- `public/` app (no build step), `src/` server
- `public/gym.js` gym mode: machines, exercises per phase, sources. `npm test` checks that nothing appears before its phase
- Text styles are at the top of `public/index.html` (`--f1` to `--f4`, weights 400 and 600). Do not add further sizes. Hints `.phin`, warnings `.phin.warn`, suggestions and questions `.auf`, explanations via `klapp()` in app.js, switches `.schalt` with `role="switch"`
- Profile (`#mehr`): overview of cards `.grp` with rows `pzeile()`, subpages `erinnern`, `musik`, `symptide`, `konto`, `mail`, `privat` (list `PROF` in app.js)
- `public/gut.js` "Tut mir gut" (does me good): marked exercises (`meta/gut`) are added to suitable sessions, restrictions take precedence
- `public/ort.js` office, on the go, sitting only, in bed: which exercises work there and how long the choice applies
- Preview on "Heute" (Today): `schau()` in app.js shows the suggested session as a swipeable strip with still images from `fig/`
- Before the start, `frag()` in app.js asks how things are right now (page `vorher`, skipping is always possible). Not when the last entry is less than 15 minutes old, when resuming, during the movement test and under "Gerade schlimm" (bad right now)
- Ending or aborting during a session always asks once first (`frageAuf()` in app.js, in the gym `sicher()`), and the timer stands still while the question is open in the session player
- "Heute": `kopfZeile()` (phase, place, profile), last entry, suggestion, below that `deinTag()` as a timeline. As soon as someone enters something, only the question is shown there (`fragt()`)
- Buttons: `.go` filled, one per view. All others tinted (`--ctl`) without a border. On the pages in `FUSS` (app.js) the last `.go` is fixed at the bottom and replaces the bar, so those pages need a "Zurück" (back) at the top
- `public/dauer.js` session length (`meta/dauer`): the slider on "Heute" and under "Einheiten" (sessions; "Nach Zeit", `dFrei()`, where you also choose the phase yourself) builds the session so that it fits the time including side changes and breaks. `dVorrat()` in app.js says what is eligible, mixing follows `X[id].art`. New exercises are included automatically. In every overview before the start, a row can be swiped aside (or opened with its three dots) to remove the exercise or get another one, and holding a row lets you move it, for this session only. On "Heute" the rows are under "Anpassen" and the change lasts until the next entry: `geaendert()`, `aendere()`, `verschiebe()` and `ersatz()` decide, `umVorrat()` in app.js says what is eligible
- `public/heute.js` small rules for "Heute" and the end of a session: when the button "Wie um 08:13: … Starten" may be offered (an entry between 15 minutes and 4 hours old, complete, no numbness or weakness, and the gentle check would have nothing to ask), the copy of that entry, what is still missing after a session, and when saving goes straight back to "Heute". No question is removed, only repeated typing.
- `public/eigen.js` own sessions (`meta/einheiten`): a choice of all exercises and which of them are part of today. A session has several exercises, in many places in the code it is still called "runde"
- `public/koerper.js` body to paint on: which spot belongs to which body part and which radiation, plus the 3D view. An entry then has `stellen: [{lv, r, p}]`, `level` and `reach` are always derived from it and stored too. Mesh `koerper.bin` from MakeHuman (CC0), built with `werkzeug/koerper.mjs`. The same for all pain questions: `wieStark` in `app.js`
- New exercise: text in `X` and tip in `TI` (`public/daten.js`), pose in `P` (`public/figur.js`), phase in `UEBUNG` (`public/phase.js`), image `public/fig/<id>.webp` (544 × 384, pose at the end of the movement), kind in `ARTEN`. Circles and jumps: `rk` in `X`, `rund`/`sp`/`loop` in `P`. `test/abwechslung.test.mjs` checks that nothing is missing
- `ABWECHSELN` in `public/phase.js`: which sessions alternate on "Heute" per phase. The page "Einheiten" shows your own phase and "Beruhigen" (calming) open, the others folded (`phListe` in app.js)
- `public/musik.js` music via Spotify (Web API, PKCE without a secret). `ID` is the client ID, empty hides everything. Access is kept only on the device, `musik()` in app.js decides when something plays. Redirect after sign-in: `https://app.unslip.workers.dev/`, exactly like this in the Spotify dashboard
- `public/rueckblick.js` computes the review on the device. `src/ki.js` turns it into everyday recommendations with Workers AI, only after opting in (`meta/ki` `tipps`) and only from these lines. The AI never recommends exercises
- `src/verbindung.js` connects a person to their Symptide diary with a button (profile, `#symptide`): OAuth with PKCE, one key per person, stored encrypted in `symptide_verbindung` ([ADR-0012](docs/adr/0012-symptide-per-knopf-verbinden.md)). The address is `SYMPTIDE_APP` in `wrangler.jsonc`, the button only appears with the secret `SYMPTIDE_SECRET`. The other side is described in Symptide under `docs/connect-unslip.md`
- `src/symptide.js` transfers sessions, pain and nights of connected people, updating the same entry on later changes. Pending items are in the table `symptide_wartet`. Until it is switched over, the earlier connection of the person with `symptide = 1` in `personen` keeps working (`SYMPTIDE_URL`, secret `SYMPTIDE_KEY`, the same value as `UNSLIP_KEY` in Symptide)
- `npm run dev` starts it locally, `npm test` checks exercise rules, schedule, push, server (with an in-memory test database) and offline storage
- The server creates its tables itself. Publishing: see "Versions and deployments"
- Who uses the app is stored only in the table `personen`, never in the repository: `INSERT INTO personen(id, name, start) VALUES('…', '…', '<SHA-256 of the code, base64url>')`. This takes effect immediately, without a release. Anyone deleted there loses access immediately. Each person has their own code, entries, passkeys and reminders. The code determines who you are.
- `src/anmeldung.js`, `src/oidc.js`, `public/anmelden.js`: sign-in with a code by email, Google and Apple, connected and disconnected in the profile (ADR-0010). The same confirmed address always leads to the same account. Address and identifier are only stored as an HMAC (table `wege`), never in plain text. One way other than a passkey always stays. New accounts are only created with the variable `KONTEN_OFFEN=1`, it stays off until privacy policy, consent and account deletion exist ([issue #2](https://github.com/trashures/unslip/issues/2))
- `src/einwilligung.js`: explicit consent to health data (ADR-0013, table `einwilligungen`). Without it the server takes no entries, sends no reminders and passes nothing on. If the purpose changes, raise `FASSUNG` there and in `public/store.js`, then the app asks again. A new table with a column `nutzer` also belongs into `KONTO` in `src/worker.js`, a test checks it
- `public/impressum/`, `public/datenschutz/`: legal notice and privacy policy with placeholders. The deploy fills them in from the secret `IMPRESSUM` (`deploy/rechtliches.mjs`)
- Sign-in with an access code: access code, then passkey. The database only holds the SHA-256 of each code. Creating a new code in the app replaces the old one, the new hash is then in the table `codes`. Locked out: delete the person's row there, then `start` from `personen` applies again.
- `public/daten.js` `NOT`: the warning signs, change them only in this one place. `public/erkunden.js` `pausen`: which exercises pause after an abort or a bad test
- Sessions are saved immediately at the end (`offen: true`), the answer afterwards goes into the same entry
- Health data does not belong in this repository.

## Versions and deployments

| Environment | Address | What runs there |
|---|---|---|
| dev | https://dev.unslip.workers.dev | every merge to `main`, only made-up entries |
| prod | https://app.unslip.workers.dev | only versions `vX.Y.Z`, real entries |

- Work happens on branches and reaches `main` through a squash-merged pull request. The title is a Conventional Commit in English and determines the version: `feat:` raises the middle number, `fix:` the last one, the others none.
- Release: Actions > `release` > Run workflow. With `dry_run` it only shows the next version. Without it, the new version goes straight to prod.
- By hand: Actions > `deploy`, choose environment and version. This is also how to roll back prod to an older version. The database is not rolled back, so only ever add to tables. Versions before the Symptide button do not know its tables: entries waiting there stay until the next update, and "delete all my data" does not remove the connection. Once people have connected, do not roll back prod past that version, or delete `SYMPTIDE_SECRET` and empty `symptide_verbindung`, `symptide_start` and `symptide_wartet` before updating again. Versions before the consent step store entries without asking and have no legal pages, so only roll back that far for as long as it takes to fix the problem.
- The running version is shown at `/version.json`. In an emergency from your own machine: `IMPRESSUM="$(cat <file>)" npm run deploy -- prod`. The file has the same four lines as the secret `IMPRESSUM` and must stay outside the repository. The script fills a temporary copy, so the address never ends up in the working tree.

### Sign-in secrets

Set per environment on the Worker, never in the repository. A way only appears in the app once its secrets are there. `npx wrangler secret put NAME --env dev`, for prod `--env=""`.

- For all three: `AUTH_SECRET`, at least 32 random characters. Never change it, otherwise every connected way is lost
- Email: `SCW_SECRET_KEY`, `SCW_PROJECT_ID`, `MAIL_FROM` (Scaleway Transactional Email, Paris, an address of a verified domain). Locally `MAIL_MODE=log` writes the code to the log instead
- Google: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- Apple: `APPLE_SERVICES_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`
- Redirect addresses at the provider: `https://dev.unslip.workers.dev/api/auth/google/callback` and the same with `apple`, for prod with `app.unslip.workers.dev`

### Symptide secret

`SYMPTIDE_SECRET`, at least 32 random characters, different for dev and prod. It encrypts the keys for Symptide and turns the button on. If it changes, everyone has to connect again. If it is deleted, the button is gone and nothing is sent over these connections. The earlier connection is separate: to stop it, delete `SYMPTIDE_KEY`.

```
openssl rand -base64 48 | npx wrangler secret put SYMPTIDE_SECRET --env dev
```

### One-time setup

Already done, listed here in case it has to be set up again:

1. Databases, the Workers `dev` and `app` and a separate "Test" login for dev
2. Repository secret `CLOUDFLARE_API_TOKEN`, for this Cloudflare account only, with the permissions Workers Editor and D1 Write. Workers Editor cannot create a new Worker, that takes `npm run deploy -- dev` (or `prod`) by hand, see above
3. Repository secret `IMPRESSUM` with four lines: name, street with number, postal code with city, email address. Without it no deploy runs
4. Settings > General > Pull Requests: "Pull request title" as the default for squash merges

## Contributing

Questions and ideas belong in the [Discussions](https://github.com/trashures/unslip/discussions), bugs in the [Issues](https://github.com/trashures/unslip/issues/new/choose). [CONTRIBUTING.md](CONTRIBUTING.md) explains how to help with development, the [Code of Conduct](CODE_OF_CONDUCT.md) how we treat each other. Please report security vulnerabilities privately, see [SECURITY.md](SECURITY.md). If the app helps you, I appreciate your [support](https://github.com/sponsors/Ravio1i).

Unslip does not replace medical advice. Please see a doctor about severe or new symptoms.

## Licence

Copyright 2026 Luka (@Ravio1i) and contributors. [AGPL-3.0-only](LICENSE). The licence does not grant any right to use the name of this app. Three.js is under the MIT licence (`licenses/three-MIT.txt`), the font Figtree under the SIL Open Font License (`licenses/Figtree-OFL.txt`), the body mesh from MakeHuman under CC0.
