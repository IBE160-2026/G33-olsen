# Story 1.3 – rediger produksjonsplan

## 2026-12-13 kl. 17:01 — Jarle Austreim Olsen

### Oppgave

Implementere redigering av en gjenstående produksjonsrad med oppdatert materialbehov.

### Plan

- Følge den godkjente [spesifikasjonen](../../.docs/implementation-artifacts/spec-1-3-change-an-outstanding-weekly-production-row.md), teste lagring og gjennomgå endringene.

### Resultat

- Redigeringspanelet validerer antall og dato, lagrer scenarioendringen og oppdaterer beregningen. Kvitteringer beskytter mot gjentatt lagring, og fullførte rader er skrivebeskyttet.
- Gjennomgangen rettet blant annet kompatibilitet for eldre lokale data og tilbakemelding ved feltfeil.
- 55 tester, bygg og lint besto. Chrome-kontroll på 390 × 844 viste at 800 til 900 beger ga en mangel på 250, også etter ny innlasting.
- Endringene er lagret i lokal commit `716f262`.

### Åpne punkter

- Gjennomfør menneskelig gjennomgang av Story 1.3 før sprintstatus settes til ferdig.
