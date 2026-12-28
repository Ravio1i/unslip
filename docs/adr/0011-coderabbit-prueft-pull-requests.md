# ADR-0011: CodeRabbit kommentiert Pull Requests, entscheidet aber nichts

Status: **Vorgeschlagen** · 2026-12-28

## Kontext

Unslip hat einen einzigen Betreiber, niemand sonst liest die Pull Requests. CodeRabbit prüft sie mit KI und ist für öffentliche Repositories kostenlos, ohne Abo und ohne Karte ([Pläne](https://docs.coderabbit.ai/management/plans), gelesen am 2026-12-28). Der Dienst sitzt in den USA und nutzt laut [Datenschutzerklärung](https://www.coderabbit.ai/privacy-policy) (gelesen am 2026-12-28) Open-Source-Projekte zum Trainieren.

## Entscheidung

CodeRabbit bekommt Zugriff auf dieses Repository und kommentiert Pull Requests auf Englisch, nur in der kostenlosen Fassung für Open Source. Was es darf, steht in `.coderabbit.yaml`. Es ist keine Pflichtprüfung und gibt nichts frei.

## Konsequenzen

- Es sieht nur, was ohnehin öffentlich ist. Daten aus der App bekommt es nicht.
- Die GitHub-App verlangt Schreibrechte auf Code, Pull Requests, Issues und Workflows. Die Funktionen, die schreiben, sind abgeschaltet, das Recht bleibt aber. `main` ist durch die Branch-Regeln geschützt.
- Unter 10 Sternen kann es sein, dass man jede Prüfung selbst starten muss: Kommentar `@coderabbitai review`.
- Kostet es irgendwann Geld, fällt es weg: App deinstallieren, `.coderabbit.yaml` löschen.

## Alternativen

- Bezahlter Plan: 1 bis 5 US-Dollar je Prüfung, dafür ist das Projekt zu klein.
- Keine zweite Prüfung: Fehler fallen dann erst in Tests oder auf dev auf.
