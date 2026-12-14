# G33 — Jarle

Gruppeprosjekt i **IBE160 Programmering med KI** ved Høgskolen i Molde, høsten 2026 (15 studiepoeng).

Her utvikles **ProsjektMelk**, et dashboard for innkjøpsplanlegging hos et fiktivt meieri. Prosjektet er foreløpig i planleggingsfasen; applikasjonen og dens automatiserte tester er ikke implementert ennå.

## Planlegging og dokumentasjon

- [Product brief](.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/brief.md)
- [PRD – produktkrav](.docs/planning-artifacts/prds/prd-G33-Olsen-2026-10-18/prd.md)
- [Beregningsregler og håndregnede demoscenarier](.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/calculation-rules.md)
- [Valgfri KI-forklaring og nøkkelfri standardforklaring](.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/ai-explanation-plan.md)
- [Faglærerens tilbakemelding](.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/tilbakemelding-product-brief.md) og [oppfølging av punktene](.docs/planning-artifacts/prds/prd-G33-Olsen-2026-10-18/reconcile-teacher-feedback-2026-11-03.md)
- [Valideringsrapport for PRD](.docs/planning-artifacts/prds/prd-G33-Olsen-2026-10-18/validation-report.md)
- [Sesjonslogger](.logs/) og [åpne punkter](.logs/jarle-austreim-olsen/issues.md)

De tre opprinnelige fiktive scenariene og egne regneeksempler for lagerbevegelser ligger i beregningsdokumentet. Kjørbare seed-data, testfiler og installasjons-/startkommandoer dokumenteres her når appen implementeres.

Første byggetrinn er behovsberegning, mangelvarsler og bestillingsfrister uten innlogging eller API-nøkkel. Deretter følger mottak/forbruk, leverandøroppfølging og valgfri KI. Senere byggetrinn starter først når foregående flyt og tester er stabile.

## Nettlesertester

Installer Chromium for nettlesertestene og kjør den nøkkelfrie suiten:

```sh
npx playwright install chromium
npm run test:e2e
```

Enhetstestene kjøres separat med `npm run test`.
Nettlesersuiten bruker også en lokal testutvidelse for å kontrollere faktisk nettleserzoom ved 200 %.

## Medlemmer

- Jarle Austreim Olsen
