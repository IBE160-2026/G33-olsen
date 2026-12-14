# Leveransestatus og sporbarhet

Denne oversikten beskriver faktisk implementasjon og bygger på faglærerens [tilbakemelding på product brief](../planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/tilbakemelding-product-brief.md). Den opprinnelige oppgaveteksten er ikke funnet i prosjektet. Derfor kan oversikten ikke bekrefte at alle formelle innleveringskrav er oppfylt.

Ved synkronisering med GitHub 2026-12-14 ble også en [nyere tilbakemelding på PRD](../planning-artifacts/prds/prd-G33-Olsen-2026-10-18/tilbakemelding-prd.md) funnet. Den vurderer blant annet omfang, testbare krav, scenariotall, modelltilgang og brukbarhetstesting. Den må gjennomgås mot den ferdige løsningen før det kan hevdes at alle punktene er fulgt opp.

| Faglærerens punkt | Status og dokumentasjon |
| --- | --- |
| Beregningsregler, ledetid og kontroll av tall | [Beregningsregler og håndregnede scenarioer](../planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/calculation-rules.md); implementasjon i `src/domain/mrp` og automatiske scenario- og nettlesertester. |
| Tre demoer med mangel, årsak og mulige handlinger | Se scenariooversikten i [README](../../README.md); automatiske nettlesertester kontrollerer tall og datoer. |
| Kjørbarhet uten gruppens nøkler eller betalte tjenester | Lokal app med fiktive data og standardforklaring uten nøkkel. En separat kopi med `npm ci --offline` fra lokal npm-cache besto bygg, lint, 146 enhets-/integrasjonstester og 18 nettlesertester 14. desember 2026. Nettverkstilgang for ny installasjon fra offentlig register og Linux er ikke verifisert i denne kontrollen. Fremgangsmåte og begrensninger står i README. |
| Prioritert omfang og spor fra plan til kode | [Brief](../planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/brief.md), [PRD](../planning-artifacts/prds/prd-G33-Olsen-2026-10-18/prd.md), [epics](../planning-artifacts/epics.md), [sprintstatus](sprint-status.yaml) og test-/storydokumentasjon i denne mappen. Trendstatistikk og innlogging er utsatt. |
| Arkitektur, UX og test | Beregning i egne domenefunksjoner; brukergrensesnitt i `src/ui`. Testene finnes i `src/test` og `tests/e2e`. Spor og begrensninger finnes i storydokumentasjonen; automatiske tester er ikke bevis på full universell utforming. |
| KI-forklaring | Faglæreren ba om modellvalg, sikker nøkkelhåndtering, fallback og begrensning til allerede beregnede tall. [Planen](../planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/ai-explanation-plan.md) beskriver dette. Standardforklaring finnes, men selve KI-integrasjonen er ikke implementert og er utsatt etter brukerens ønske. Det er uavklart om den opprinnelige oppgaven krever dette. |

Story 2.3–2.4 og 3.1–3.3 er gjennomgått og godkjent av brukeren. Se [åpne punkter](../../.logs/jarle-austreim-olsen/issues.md). Ingen karakter eller formell godkjenning fra faglærer er påstått.
