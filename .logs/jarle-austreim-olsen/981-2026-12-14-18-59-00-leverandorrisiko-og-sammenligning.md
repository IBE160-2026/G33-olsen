# Leverandørrisiko og sammenligning

## 2026-12-14 kl. 18:59 — Jarle Austreim Olsen

### Oppgave

Fortsette mot ferdig eksamensleveranse og utsette KI-integrasjonen etter brukerens ønske.

### Plan

- Fullføre og kontrollere leverandørrisiko og deretter sammenligne de dokumenterte leverandørene uten å endre beregning eller lager.
- Følge [planen for resten](../../.docs/implementation-artifacts/plan-resten-av-oppgaven.md) og dokumentere hva som gjenstår.

### Resultat

Story 3.2 viser kvalifisert historisk risiko og bevarer standardforklaringen ved ufullstendige data. Gjennomgangen avdekket og rettet manglende fristdiagnostikk og feil valg ved ufullstendig resultat. Story 3.3 viser begge leverandørene med historikk, ufullstendige data og tydelig skille mellom valgt og alternativ leverandør. Ingen automatisk leverandørendring eller lagerendring gjøres.

146 enhets- og integrasjonstester, 18 nettlesertester, bygg og lint er grønne. Nettlesertestene ble kjørt på nytt etter en rettelse i testens fokusrekkefølge. Begge historiene er klare for gjennomgang, ikke menneskelig godkjent.

### Åpne punkter

- Gjennomfør menneskelig gjennomgang av Story 3.2 og 3.3, uavhengig review av sammenligningen og kontroll av sammenligningen ved 200 % zoom.
- KI-integrasjonen er utsatt etter brukerens ønske; oppgaveteksten er ikke funnet, så et eventuelt obligatorisk KI-krav er ikke verifisert.
- Kontroller øvrige obligatoriske krav og eksamensdokumentasjon som allerede er ført i issues.md.
