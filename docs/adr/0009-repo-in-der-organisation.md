# ADR-0009: Das Repo zieht in die Organisation trashures

Status: **Vorgeschlagen** · 2026-12-27 · ersetzt den Ort aus [ADR-0003](0003-open-source-im-privaten-konto.md)

## Kontext

ADR-0003 ließ das Repo im privaten Konto, damit sich Produkte und Zugriffe nicht mischen. Inzwischen sollen alle Apps an einer Stelle liegen und gleich verwaltet werden. Die Organisation `trashures` gibt es schon, eine weitere kostet extra.

## Entscheidung

Das Repo zieht von `Ravio1i` nach `trashures`. Es bleibt öffentlich, Lizenz und Sponsoring bleiben, wie sie sind. Gebaut wird weiter auf den Runnern von GitHub, nicht auf den eigenen Laptops der Organisation.

## Konsequenzen

- Alte Links und `git`-Adressen leitet GitHub weiter, solange unter `Ravio1i` kein neues Repo mit diesem Namen entsteht.
- Die Runner von GitHub sind für öffentliche Repos kostenlos. Eigene Runner würden Code aus fremden Pull Requests auf den Laptops ausführen.
- Grundrechte und Regeln der Organisation gelten auch hier. Wer später in die Organisation kommt, bekommt je nach Grundrecht Zugriff.
- Unslip und Trashures teilen weiter weder Code noch Daten, auch die Konten bei Cloudflare bleiben getrennt.

## Alternativen

- Im privaten Konto bleiben: funktioniert, aber die Apps liegen an zwei Stellen.
- Eigene Organisation: kostet zusätzlich je Person und Monat.
