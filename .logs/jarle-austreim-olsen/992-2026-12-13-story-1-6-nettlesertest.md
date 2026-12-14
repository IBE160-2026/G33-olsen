# Story 1.6 – nettlesertest av kjerneflyten

## 2026-12-13 — Jarle Austreim Olsen

### Oppgave

Forberede repeterbar nettlesertesting av den nøkkelfrie kjerneflyten.

### Plan

Velge nettlesetestrammeverk og beskrive test av scenarioer, redigering, tilbakestilling og tilgjengelighet.

### Resultat

Utkastet velger Playwright med Chromium og dekker de tre scenarioene med dokumenterte før- og etterverdier. Epic 1-konteksten er oppdatert etter den godkjente kontraktspresiseringen.

Etter review er testkravene presisert for unike test-ID-er, nettverkskontroll, scenarioisolering, faktiske ukegrenser, brukergrensesnitt, 200 % nettleserzoom og sporbarhet mellom krav og tester.

### Åpne punkter

- Godkjenn Story 1.6-spesifikasjonen før testoppsettet implementeres.

## 2026-12-14 kl. 13:17 — Jarle Austreim Olsen

### Oppgave

Implementere og gjennomgå de godkjente nettlesertestene for Story 1.6.

### Plan

Teste de tre scenarioene, planendringer, beregninger, ukegrenser, lagring, tilbakestilling, tastatur og skjermstørrelser i Chromium.

### Resultat

Playwright-suiten kjører lokalt uten leverandørnøkkel og kontrollerer faktisk nettleserzoom på 200 %. Review førte til tydeligere kontroller av beregninger etter tilstandsendringer, tastaturnavigasjon, layout og nettverk. Alle 8 nettlesertestene og 84 øvrige tester passerte, sammen med bygging og linting. Story 1.6 står i review.

### Åpne punkter

- Gjennomfør menneskelig gjennomgang av Story 1.6 og de tidligere historiene som fortsatt står i review.
- Story 1.7 skal oppdatere den eldre README-teksten og dokumentere en gjennomkjøring fra en ren kopi.
- Automatiske DOM-kontroller bekrefter ikke skjermleseratferd eller full WCAG-samsvar.
