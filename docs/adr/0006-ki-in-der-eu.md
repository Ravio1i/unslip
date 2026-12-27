# ADR-0006: Die KI läuft bei einem Anbieter mit Verarbeitung in der EU

Status: **Vorgeschlagen** · 2026-12-25 · Issue [#6](https://github.com/trashures/unslip/issues/6)

## Kontext

Texte mit Gesundheitsbezug gehen an Workers AI. Cloudflare speichert sie laut eigener Angabe nicht und trainiert nicht damit, bietet für Workers AI aber keine Festlegung der Verarbeitung auf die EU.

## Entscheidung

Wir rufen Mistral direkt mit Verarbeitung in der EU auf. Die KI bleibt freiwillig und aus, bis die Person sie einschaltet.

## Konsequenzen

- Ein weiterer Dienst mit Schlüssel und Vertrag zur Auftragsverarbeitung.
- Das kostenlose Kontingent von Workers AI entfällt, es braucht eine Grenze pro Person.

## Alternativen

- Bei Workers AI bleiben: Ort der Verarbeitung nicht zugesichert.
- KI ganz weglassen: einfachste Lösung, falls sie kaum genutzt wird.
