# ADR-0008: Unslip steht unter der AGPL-3.0

Status: **Vorgeschlagen** · 2026-12-26 · Issue [#1](https://github.com/trashures/unslip/issues/1)

## Kontext

Öffentlicher Code ohne Lizenz ist kein Open Source, niemand dürfte ihn nutzen. ADR-0003 hat die Lizenz offen gelassen. Die App soll später Geld verdienen können.

## Entscheidung

Der Code steht unter der AGPL-3.0 (`AGPL-3.0-only`). Wer beiträgt, erlaubt dem Betreiber zusätzlich eine Veröffentlichung unter anderen Bedingungen (`CONTRIBUTING.md`).

## Konsequenzen

- Wer eine veränderte Fassung als Dienst anbietet, muss seinen Quelltext offenlegen. Verkaufen und selbst betreiben ist erlaubt.
- Der Betreiber kann die App selbst auch anders anbieten, etwa in den App-Stores, deren Bedingungen mit der AGPL kollidieren können.
- Schon veröffentlichte Stände behalten ihre Lizenz, auch wenn sie später wechselt.
- Die Lizenz gibt keine Rechte am Namen der App. Symbole und Bilder im Repo stehen mit unter der AGPL.
- Fremde Teile behalten ihre Lizenz, die Texte liegen in `licenses/`.

## Alternativen

- MIT oder Apache-2.0: Jeder dürfte daraus einen geschlossenen Dienst machen.
- Keine Lizenz oder nur „Quelltext einsehbar“: kein Open Source, passt nicht zu ADR-0003.
