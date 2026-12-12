# Story 1.2 – transparent ukentlig materialvurdering

## 2026-12-12 kl. 19:35 — Jarle Austreim Olsen

### Resultat

- Implementerte en ren, eksakt desimalbasert ukentlig MRP-vurdering med deterministisk lagerallokering, frister og valideringsdiagnostikk.
- La til et nøytralt, lesebeskyttet vurderingsområde med alltid synlig beregningsspor og mobil tilpasning.
- BMad-gjennomgangen resulterte i ekstra vern for ugyldig ISO-uke, dato-overflyt og blokkerte rader.
- Verifisert med 24 tester, bygg, lint og diff-kontroll. Lokal commit: `1a17cb9`; ingenting er pushet.

### Åpne punkter

- Story 1.2 står i `review`; neste naturlige steg er menneskelig walkthrough eller Story 1.3.
