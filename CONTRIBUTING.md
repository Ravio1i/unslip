# Mitmachen bei Unslip

Schön, dass du helfen willst. Deutsch und Englisch sind beide willkommen. *Issues and pull requests in English are welcome.*

## Wohin womit

- **Frage oder lose Idee:** [Discussions](https://github.com/Ravio1i/unslip/discussions)
- **Fehler oder konkreter Vorschlag:** [Issue](https://github.com/Ravio1i/unslip/issues/new/choose), vorher kurz nach einem gleichen suchen
- **Sicherheitslücke:** nie öffentlich, siehe [SECURITY.md](SECURITY.md)

Bitte nie Gesundheitsdaten, Zugangscodes oder Namen in Issues, Screenshots, Tests oder Pull Requests, auch nicht die eigenen.

## Persönliche Daten

`npm ci` richtet eine Prüfung ein, die vor jedem Commit und Push nach Zugangscodes, E-Mail-Adressen, Telefonnummern und Geheimnisdateien sucht. Die CI prüft dasselbe noch einmal. Personen in Tests heißen „Test“ oder sind erfunden.

Echte Namen erkennt sie nur mit einer eigenen Liste auf deinem Gerät, ein Name je Zeile in `~/.config/datenschutz/namen.txt`. Diese Liste gehört nie ins Repo. Schlägt die Prüfung an, nie mit `--no-verify` umgehen.

## Lokal starten

Du brauchst Node ab Version 22, die CI nutzt 26. Ein Cloudflare-Konto ist nicht nötig.

```bash
npm ci
npm run lokal      # http://localhost:8787, Zugangscode TESTTESTTEST
npm test
```

Die lokale Fassung (`wrangler.lokal.jsonc`) hat eine eigene, leere Datenbank und keine KI, deren Funktionen melden dort einen Fehler. Von vorn beginnen: Ordner `.wrangler` löschen. Eine offene Registrierung hat Unslip noch nicht.

## Pull Requests

1. Bei größeren Änderungen zuerst ein Issue oder eine Discussion, damit niemand umsonst arbeitet.
2. Fork, eigener Branch, eine Sache pro Pull Request.
3. Neues Verhalten bekommt einen Test, `npm test` ist grün.
4. Der Titel ist ein [Conventional Commit](https://www.conventionalcommits.org/de/v1.0.0/), zum Beispiel `fix: Serie zählt den ersten Tag mit`. Daraus entstehen Version und Änderungsliste.
5. Die Prüfungen `checks` und `security` müssen grün sein. Übernommen wird per Squash-Merge.

Worauf wir achten:

- Die App bleibt ohne Build-Schritt. Neue Pakete nur mit gutem Grund.
- Entscheidungen mit längerer Wirkung stehen als ADR in [`docs/adr`](docs/adr/README.md).
- Übungen, Sperren und Warnzeichen kommen aus festen Regeln mit Quelle, nie von der KI.
- Tabellen und gespeicherte Einträge wachsen nur, alte Einträge müssen lesbar bleiben.
- Unslip gibt keine medizinische Beratung. Aussagen zur Gesundheit brauchen eine gute Quelle im Pull Request.

## Lizenz deiner Beiträge

Unslip steht unter der [AGPL-3.0](LICENSE). Dein Beitrag steht unter derselben Lizenz.

Damit Unslip auch in App-Stores oder mit bezahlten Funktionen angeboten werden kann, räumst du dem Betreiber (@Ravio1i) zusätzlich ein einfaches, unentgeltliches, unwiderrufliches, weltweites, zeitlich unbegrenztes, übertragbares und unterlizenzierbares Recht ein, deinen Beitrag in allen bekannten Nutzungsarten zu nutzen, zu bearbeiten, zu verbreiten, öffentlich zugänglich zu machen und unter beliebigen, auch kommerziellen und proprietären Lizenzen anzubieten. Deine Rechte an deinem Beitrag behältst du, du darfst ihn auch anderswo verwenden.

Du bestätigst, dass der Beitrag von dir stammt, dass weder Arbeitgeber noch andere Rechte daran haben und dass du fremden Code samt Lizenz im Pull Request nennst. Vor der ersten Übernahme bitten wir dich, das im Pull Request als Kommentar zu bestätigen: „Ich stimme den Bedingungen für Beiträge in CONTRIBUTING.md zu.“

Es gilt der [Verhaltenskodex](CODE_OF_CONDUCT.md).
