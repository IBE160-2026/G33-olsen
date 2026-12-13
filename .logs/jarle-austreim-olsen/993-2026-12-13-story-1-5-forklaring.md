# Story 1.5 – forklaring og valg

## 2026-12-13 — Jarle Austreim Olsen

### Oppgave

Forberede standardforklaring og valgmuligheter for materialresultater.

### Plan

Samordne storyen med eksisterende beregningsresultater og forklaringskontrakten.

### Resultat

Utkastet til Story 1.5 beskriver deterministisk forklaring, tilgjengelige fakta og innkjøperens valg. Review med Advanced Elicitation og Party Mode presiserte delvise resultater, rekkefølge og tester. En eksisterende feilaktig maksimumsmelding er registrert som retting i storyen.

Brukeren godkjente at en gyldig mangel med leverandør, men uten tilgjengelig frist eller hastetilstand, viser forslag om planendring og lagerkontroll. Forklaringskontrakten og storyutkastet er samordnet med beslutningen.

Story 1.5 er implementert i lokal commit `f364e74`. Standardforklaringen og valgene bygger på vurderingsfakta. Review rettet feil ved summer over maksimum og flere samtidige feil. 84 tester, bygg og lint besto.

### Åpne punkter

- Gjennomfør menneskelig gjennomgang av Story 1.5.
- Samordne MRP-R3s ordlyd om ugyldig produksjonsdato med godkjent visning av uavhengig gyldig brutto behov. Avklar også diagnostikk for frister utenfor støttet datointervall.
