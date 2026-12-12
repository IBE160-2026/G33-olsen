# Story 1.1 – repeterbart planleggingsscenario

## 2026-12-10 kl. 20:38 — Jarle Austreim Olsen

### Oppgave
Implementere Story 1.1 for ProsjektMelk: åpne et repeterbart, lokalt planleggingsscenario med scenariovalg, gjenoppretting og bekreftet tilbakestilling av demo-data.

### Plan
- Etablere React-, TypeScript-, Vite- og Vitest-grunnlaget fra godkjent arkitektur.
- Implementere typed demo-fixtures, isolerte scenarioer og én versjonert `localStorage`-adapter.
- Bygge det smale Operational Workbench-skallet med kontekst, recovery og tilgjengelig reset-dialog.
- Verifisere med tester, bygg, lint og uavhengig BMad-gjennomgang før lokal commit.

### Resultat
- Implementerte Story 1.1 og opprettet tre fiktive scenarioer med fast Planning Date, ISO week, plan og delt Delivery Record-historikk.
- Implementerte strengt validert, namespacet lagring (`prosjektmelk.demo.v1`), recovery ved korrupt/ikke-tilgjengelig data og atomisk reset etter vellykket lagring.
- Bygget en nøktern Operational Workbench-startside på engelsk med synlig scenario-kontekst, `Current-state demo`, valg av scenario og tilgjengelig reset-dialog med fokusfelle, Escape, inert bakgrunn og fokusretur ved avbrytelse.
- BMad-gjennomgangen avdekket og rettet lagringstilgang før recovery, semantisk dato-/uke-/ledetidsvalidering og flere testhull. Ingen funn ble utsatt.
- Kontrollert med `npm run test` (4 testfiler, 13 tester), `npm run build`, `npm run lint` og `git diff --check`; alt besto.
- Lagret lokalt i commit `ceddf2d` (`feat: open a repeatable planning scenario`). Ingenting er pushet.

### Åpne punkter
- Gjennomfør menneskelig gjennomgang av Story 1.1 før historien flyttes fra `review` til `done`.
- Når Story 1.1 er godkjent, start Story 1.2: transparent ukentlig materialberegning.
