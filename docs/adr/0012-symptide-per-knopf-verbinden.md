# ADR-0012: Jede Person verbindet Symptide selbst per Knopf und hat einen eigenen Schlüssel

Status: **Vorgeschlagen** · 2026-12-28 · Issue #42

## Kontext

Bisher gehen Einträge mit einem gemeinsamen Schlüssel für genau eine Person nach Symptide, die der Betreiber in beiden Datenbanken von Hand markiert. Andere können das nicht nutzen, und trennen kann nur der Betreiber. Symptide bekommt dafür einen Zugang über OAuth (dort ADR-0025).

## Entscheidung

Im Profil gibt es die Seite „Symptide“ mit einem Knopf zum Verbinden und Trennen (OAuth 2.0 mit Einmalcode und PKCE). Jede Person hat einen eigenen Schlüssel, der in Symptide nur Einträge aus Unslip schreiben und löschen darf. Er liegt verschlüsselt in der Datenbank. Welche Daten übertragen werden, ändert sich nicht: Schmerz, Nächte und Einheiten, keine Notizen.

## Konsequenzen

- Symptide bekommt Gesundheitsdaten von jeder Person, die sich verbindet, und nur von ihr. Die Seite sagt vor dem Verbinden, was übertragen wird, zugestimmt wird in Symptide.
- Den Knopf gibt es erst mit dem Secret `SYMPTIDE_SECRET`. So kann der Code auf prod liegen, bevor das Verbinden dort freigegeben ist.
- Die Rückkehr aus Symptide gilt nur für die Person, die das Verbinden in diesem Browser angefangen hat. Öffnet das iPhone Symptide getrennt von der App auf dem Startbildschirm, kann das scheitern. Das ist noch nicht ausprobiert.
- Trennen, alles Löschen und ein neuer Anfang brechen ein laufendes Verbinden ab. Antwortet Symptide beim Trennen nicht, sagt die App, dass man es dort nachholen muss.
- Versionen von vor dieser Entscheidung kennen die neuen Tabellen nicht. Sind Personen verbunden, geht das Zurückrollen nur mit den Schritten im README.
- Ältere Einträge werden nicht nachgetragen.
- Trennt die Person in Symptide, erfährt Unslip es erst beim nächsten Eintrag (Antwort 401) und löscht dann Schlüssel und Wartendes.
- Die Verbindung von früher läuft weiter, bis sich die Person neu verbindet. Dabei wird `personen.symptide` auf 0 gesetzt, sonst ginge jeder Eintrag doppelt.
- Zieht Unslip auf eine andere Adresse um, muss zuerst die Rückkehradresse in Symptide geändert werden.
- Die Datenschutzerklärung (#2) muss Symptide als Empfänger nennen.

## Alternativen

- Den gemeinsamen Schlüssel für alle nutzen: Wer ihn hat, könnte in jedes Tagebuch schreiben.
- Den Schlüssel im Klartext speichern: einfacher, aber ein Leck der Datenbank reichte dann zum Schreiben in fremde Tagebücher.
- Schlüssel von Hand kopieren: fehleranfällig, und er läge in der Zwischenablage.
