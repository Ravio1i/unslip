# ADR-0002: Cloudflare ist die Basis, Daten liegen mit EU-Vorgabe

Status: **Angenommen** · 2026-12-25

## Kontext

Die App läuft als ein Cloudflare Worker mit D1-Datenbank. Gewünscht ist möglichst viel Hosting in der EU, zugleich wenig Betrieb und gemeinsame Wege mit den anderen Apps.

## Entscheidung

Wir bleiben bei Cloudflare. Jede Datenbank und jeder Speicher wird mit `jurisdiction: eu` angelegt. Scaleway kommt dazu, wo Cloudflare etwas nicht oder nicht in der EU kann.

## Konsequenzen

- Kein Server zu pflegen, der Code bleibt, wie er ist.
- Die EU-Vorgabe geht nur beim Anlegen, nachträglich nicht.
- Sie gilt für Speicherung und Betrieb der Datenbank. Der Worker selbst kann auch außerhalb der EU laufen, und Cloudflare ist eine US-Firma. Das gehört in die Datenschutzerklärung.

## Alternativen

- Alles zu Scaleway (Container und PostgreSQL): Umbau von Datenbank, Cron und Auslieferung ohne Gewinn für die Nutzer. Bleibt möglich, falls die US-Firma zum Hindernis wird.
