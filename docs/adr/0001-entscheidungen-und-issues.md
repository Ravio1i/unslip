# ADR-0001: Entscheidungen stehen als ADR im Repo, offene Arbeit als Issue

Status: **Angenommen** · 2026-12-25

## Kontext

Ein großer Teil der Arbeit läuft mit KI-Sitzungen, die nichts von früheren Gesprächen wissen. Ohne feste Stelle geht verloren, warum etwas so ist und was noch offen ist.

## Entscheidung

Entscheidungen mit längerer Wirkung stehen kurz als ADR in `docs/adr/`, offene Arbeit steht in den Issues dieses Repos. Ein Pull Request nennt das Issue, das er erledigt.

## Konsequenzen

- Eine neue Sitzung liest `CLAUDE.md`, die Übersicht der ADRs und das Issue und kennt damit den Stand.
- Angenommene ADRs werden nicht umgeschrieben, sondern durch eine neue ersetzt.
- Kleinigkeiten brauchen weder ADR noch Issue.

## Alternativen

- Eigenes Handbook-Repo und Board wie bei Trashures: zu viel Pflege für eine kleine App.
- Alles im README: zeigt nur den heutigen Stand, nicht die Gründe.
