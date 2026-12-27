# ADR-0010: Google, Apple und ein Code per E-Mail führen neben dem Passkey ins Konto

Status: **Vorgeschlagen** · 2026-12-27 · Issue #4

## Kontext

Bisher trägt der Betreiber jede Person von Hand ein und gibt ihr einen Zugangscode. Wer ihn verliert und kein angemeldetes Gerät mehr hat, braucht wieder den Betreiber. Alle Apps sollen dieselben Wege haben: Google, Apple, Code per E-Mail und Passkey. Discipals und Symptide haben sie schon, Unslip übernimmt den Aufbau von Symptide (dort ADR-0017). Weil es hier um Gesundheitsdaten geht, soll möglichst wenig über die Person gespeichert werden.

## Entscheidung

Ein Konto hat beliebig viele Wege, verwaltet im Profil. Dieselbe bestätigte E-Mail-Adresse führt immer zum selben Konto, egal über welchen Weg. Adresse und Kennung stehen nur als HMAC in der Datenbank, nach dem Namen wird nicht gefragt. Bestehende Konten, Einträge und Zugangscodes bleiben. Neue Konten entstehen erst mit `KONTEN_OFFEN=1`, und das wird erst gesetzt, wenn es Datenschutzerklärung, Einwilligung und Kontolöschung gibt (#2).

## Konsequenzen

- Ein Weg außer dem Passkey bleibt immer, der letzte lässt sich nicht trennen. Der Zugangscode lässt sich abschalten, sobald zwei andere Wege verbunden sind.
- Wer das Postfach einer Person oder ihr Konto bei Google oder Apple hat, kommt an ihre Einträge. Das ist der Preis dafür, dass man das Konto ohne Betreiber zurückbekommt.
- Eine Adresse, die der Anbieter nicht als bestätigt meldet, verbindet nie. Zwei bestehende Konten werden nie zusammengelegt.
- Die App kann nicht anzeigen, welche Adresse verbunden ist, und der Betreiber kann niemanden anschreiben. Geht `AUTH_SECRET` verloren oder ändert es sich, sind alle verbundenen Wege weg, es bleiben Zugangscode und Passkey.
- Neue Empfänger: Scaleway in Paris bekommt Adresse und Code zum Verschicken. Google und Apple erfahren, dass sich jemand bei Unslip anmeldet, aber nur, wenn die Person diesen Weg wählt.
- Jeder Weg erscheint erst, wenn seine Secrets hinterlegt sind.
- Passkeys und die Rückadressen bei Google und Apple hängen an der Adresse der App. Bekommt Unslip später eine eigene Domain, muss man den Fingerabdruck neu einrichten, die anderen Wege gelten weiter.
- Die Mails brauchen einen Absender auf einer eigenen Domain, `workers.dev` geht dafür nicht. Welche das ist, ist offen.

## Alternativen

- Nur Mail-Code und Passkey: weniger Empfänger, aber die Apps wären wieder verschieden.
- Adresse im Klartext speichern: Man könnte sie anzeigen und anschreiben. In einer App mit Gesundheitsdaten verrät ein Leck damit sofort, um wen es geht.
- Ein zentraler Anmeldedienst für alle Apps: Er wüsste, wer welche App nutzt.
