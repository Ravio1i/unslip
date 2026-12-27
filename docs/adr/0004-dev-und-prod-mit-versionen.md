# ADR-0004: Dev bekommt jeden Merge, prod nur Releases

Status: **Angenommen** · 2026-12-25

## Kontext

Ein fehlerhafter Stand soll nie direkt echte Einträge treffen, und es soll klar sein, welche Version läuft.

## Entscheidung

Jeder Merge auf `main` geht auf dev, prod bekommt nur Versionen `vX.Y.Z`. GitHub Actions deployt beides, semantic-release bestimmt die Version aus den Commits. Dev und prod haben getrennte Datenbanken.

## Konsequenzen

- PR-Titel müssen Conventional Commits sein, daraus entstehen Version und Änderungsliste.
- Zurückrollen geht mit einer älteren Version, die Datenbank geht dabei nicht zurück. Das Schema darf deshalb nur wachsen.
- Bis zur Umstellung ([#8](https://github.com/trashures/unslip/issues/8)) gilt das noch nicht: Cloudflare Workers Builds stellt jeden Commit auf `main` nach `npm test` direkt auf prod.

## Alternativen

- Deploy von Hand: niemand sieht, was läuft, und Tests lassen sich überspringen.
- Jeder Merge direkt auf prod: zu riskant bei echten Daten.
