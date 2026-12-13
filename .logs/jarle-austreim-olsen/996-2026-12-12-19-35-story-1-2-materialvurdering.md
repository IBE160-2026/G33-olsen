# Story 1.2 – transparent ukentlig materialvurdering

## 2026-12-12 kl. 19:35 — Jarle Austreim Olsen

### Resultat

- Implementerte en ren, eksakt desimalbasert ukentlig MRP-vurdering med deterministisk lagerallokering, frister og valideringsdiagnostikk.
- La til et nøytralt, lesebeskyttet vurderingsområde med alltid synlig beregningsspor og mobil tilpasning.
- BMad-gjennomgangen resulterte i ekstra vern for ugyldig ISO-uke, dato-overflyt og blokkerte rader.
- Verifisert med 26 tester, bygg, lint og diff-kontroll. Lokale commits: `1a17cb9` og `baf4ae7`; ingenting er pushet.
- 2026-12-13: Menneskelig walkthrough godkjente Story 1.2. Demo-scenarioene viser nå de dokumenterte mangeltilfellene direkte.

### Åpne punkter

- Story 1.2 er ferdig. Neste steg er Story 1.3: redigering av en gjenstående produksjonsrad.
