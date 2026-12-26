# ADR-0007: Übungen kommen aus festen Regeln, nie von der KI

Status: **Angenommen (nachgetragen)** · 2026-12-25

## Kontext

Eine falsche Übung zur falschen Zeit kann schaden.

## Entscheidung

Welche Übung wann erscheint, steigt oder pausiert, bestimmen feste Regeln im Code. Die KI gibt nur Empfehlungen für den Alltag aus ausgezählten Zeilen, der Server verwirft Verbotenes.

## Konsequenzen

- Jede Regel lässt sich nachlesen und testen.
- Neue Übungen machen mehr Arbeit, weil Phase und Sperren dazugehören.

## Alternativen

- Übungen von der KI auswählen lassen: nicht nachprüfbar.
