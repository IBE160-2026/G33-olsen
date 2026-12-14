# Story 3.1 – leveringshistorikk

## 2026-12-14 kl. 18:44 — Jarle Austreim Olsen

### Oppgave

Vise beskrivende leverandørhistorikk og registrere brukerens avklaring om at Codex er tillatt.

### Plan

Beregn gyldige og ekskluderte leveranser etter MRP-R5, hold historikken adskilt fra lager og materialberegning og test de håndregnede eksemplene.

### Resultat

Leverandørhistorikk vises i materialdetaljen. Review førte til sterkere tester for materialskille, faktisk mottak, delte data, datoer og lange ID-er. Alle 137 enhets- og integrasjonstester og 18 nettlesertester passerte, samt bygging, lint og avgrenset formatkontroll. En typefeil i en testmock ble rettet før vellykket bygging. Story 3.1 står i review.

Ved gjennomgang 2026-12-14 bekreftet brukeren at leveringshistorikken fungerer. Story 3.1 er markert som godkjent i sprintstatus.

### Åpne punkter

- Leverandørrisiko og sammenligning hører til Story 3.2 og 3.3.
- Oppgavetekstens øvrige krav og sluttdokumentasjonen må fortsatt kontrolleres; brukeren opplyste at Codex er tillatt.
