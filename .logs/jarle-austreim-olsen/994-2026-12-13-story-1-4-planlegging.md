# Story 1.4 – planlegging av beregningsgrunnlag

## 2026-12-13 — Jarle Austreim Olsen

### Oppgave

Forberede neste story om materialdetaljer og beregningsgrunnlag.

### Plan

Undersøke kravene og formulere en spesifikasjon for implementering.

### Resultat

Detaljpanel og prioritert handlingsliste er implementert. «Order soon» gjelder én til sju kalenderdager før siste trygge bestillingsdato. Story 1.3 står fortsatt til menneskelig gjennomgang.

Gjennomgangen rettet fokus, skjermstørrelse og delvise beregninger. 70 tester, bygg og lint besto. Chrome er kontrollert ved 390 og 1280 piksler, samt 640 CSS-piksler som tilnærming til 200 % zoom. Implementasjonen er lagret i lokal commit `9edfde4`.

### Åpne punkter

- Gjennomfør menneskelig gjennomgang av Story 1.4. Kontroller nettleserens faktiske 200 % zoom.
