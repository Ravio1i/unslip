# ADR-0013: Ohne ausdrückliche Einwilligung wird nichts gespeichert, Löschen ist der Widerruf

Status: **Vorgeschlagen** · 2026-12-29 · Issue #2

## Kontext

Unslip speichert Daten über Schmerzen und Bewegung, also Gesundheitsdaten. Die DSGVO erlaubt das hier nur mit ausdrücklicher Einwilligung ([Art. 9 Abs. 2 a](https://dsgvo-gesetz.de/art-9-dsgvo/)). Sie muss nachweisbar sein, und der Widerruf muss so einfach sein wie das Ja ([Art. 7](https://dsgvo-gesetz.de/art-7-dsgvo/)). Bei Diensten für Kinder reicht deren eigenes Ja ab 16 ([Art. 8](https://dsgvo-gesetz.de/art-8-dsgvo/)). Bisher fragt die App nicht, und löschen lassen sich nur die Einträge, nicht das Konto. Symptide hat dieselbe Frage zuerst gelöst (dort ADR-0018), die Quellen wurden dafür am 2026-12-27 gelesen, auf einer nicht amtlichen Seite mit dem Verordnungstext.

## Entscheidung

Vor dem ersten Eintrag fragt die App nach der Einwilligung und nach dem Alter ab 16, auch alle, die schon ein Konto haben. Ohne Ja nimmt der Server keine Einträge an, schickt keine Erinnerungen und gibt nichts an KI oder Symptide weiter. Widerrufen heißt löschen: entweder alle Daten, dann bleibt das Konto leer bestehen, oder das ganze Konto.

## Konsequenzen

- Gespeichert werden Zeitpunkt und Fassung des Textes. Ändert sich der Zweck, steigt die Fassung und die App fragt neu.
- Wer die App schon nutzt, bekommt nach dem Update keine Erinnerungen, bis das Ja da ist.
- Herunterladen und Löschen gehen immer, die Sicherung enthält auch, was auf dem Gerät noch wartet. Die Seiten der App, auch der Verlauf, öffnen sich erst mit dem Ja, damit es keine halb gesperrte App gibt. Was ein Gerät noch nicht gesendet hat, wartet dort bis zum Ja. An Symptide geht ohne Ja nur noch, dass ein Eintrag gelöscht ist.
- Mit den Daten verschwindet auch der Nachweis der Einwilligung. Ob er länger bleiben muss, ist offen.
- Die Datenbank lässt sich bis zu 30 Tage zurückdrehen ([Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)). Nach einem Zurückdrehen müssen gelöschte Konten erneut gelöscht werden.
- Name und Anschrift stehen nicht im öffentlichen Repository. Der Deploy setzt sie aus dem Secret `IMPRESSUM` ein und bricht ab, wenn es fehlt.
- Die Texte hat niemand mit Fachkenntnis geprüft. Das sollte geschehen, bevor neue Konten aufgehen (`KONTEN_OFFEN`). Auch die Verträge zur Auftragsverarbeitung und die Frage nach einer Datenschutz-Folgenabschätzung sind offen (#2).

## Alternativen

- Bestehende Personen nicht fragen: Für ihre Daten gilt dasselbe.
- Ohne Ja nur auf dem Gerät speichern, wie Symptide es inzwischen macht: Unslip bräuchte dafür einen Betrieb ohne Konto. Das kann später kommen.
- Alter genau prüfen: brächte noch mehr persönliche Daten auf den Server.
