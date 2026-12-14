# Plan for resten av oppgaven

Planen prioriterer en stabil og etterprøvbar eksamensleveranse med begrenset tid og brukskvote. Sjekk selve oppgaveteksten før noe som er obligatorisk utsettes; faglærerens tilbakemelding er ikke alene en fullstendig fasit for leveransen.

## Prioritert rekkefølge

1. **Avslutt Story 2.3.** Kontroller endringene for beregning, konflikter og dataintegritet. Fullfør uavhengig review og eventuelle manglende tester før historien godkjennes. Arbeidet er ikke ferdig selv om testene passerer.
2. **Fullfør Story 2.4 grundig.** Produksjonsføring endrer fysisk lager og historikk. Test nøyaktig beregning, alle materialer samlet, utilstrekkelig lager, allokeringskonflikt, eksplisitt bekreftelse, dobbeltklikk/reprise, scenario/reset og lagringsfeil. Etterpå: kontroller at Completed-rader er skrivebeskyttet og ikke telles med i fremtidig behov.
3. **Kontroller obligatoriske oppgavekrav mot faktisk kode.** Bruk oppgaveteksten, faglærers tilbakemeldinger og kravene som kilder. Marker implementert, testet og utsatt hver for seg. Brukeren har opplyst at Codex er tillatt; selve oppgaveteksten er ikke funnet i prosjektet. Avklar øvrige krav til eksamensdokumentasjon.
4. **Leverandøroppfølging, Epic 3.** Prioriter gyldig historikk, forsinkelser og sammenligning hvis disse kreves eller tiden strekker til. Test at beskrivende leverandørdata aldri endrer behovsberegning eller velger leverandør automatisk.
5. **Valgfri KI, Epic 4.** Avklar om faktisk KI-integrasjon er obligatorisk. Hvis ja, bygg minste forsvarlige løsning med server-side nøkkel, tydelig fallback, validering og tester uten nøkkel. Hvis nei og tiden er knapp, dokumenter den som uferdig; standardforklaringen finnes allerede. Ikke påstå at planlagt funksjonalitet er implementert.
6. **Siste leveransesjekk.** Oppdater README og eksamensdokumentasjon til faktisk tilstand, loggfør valg og begrensninger, kjør full testsuite og bygg, sjekk hemmeligheter og prøv oppstart fra ren kopi etter siste kodeendring. Gjennomfør en kort manuell demo av de tre scenarioene og de implementerte lagerflytene.

## Hvor vi skal bruke mest innsats

- Tall og lagertilstand: presis desimalregning, allokering, mottak og forbruk; feil kan ødelegge andre resultater.
- Engangsoperasjoner og lagring: atomisk oppdatering, reprise, konflikt, reset, gamle data og lagringsfeil.
- Oppgavekrav og bevis: kravsporbarhet, faktisk KI-bruk, eksamensdokumentasjon og hva sensor kan kjøre.
- Minimum tilgjengelighet: tydelige feil, tastatur og at hovedflyten kan brukes på liten skjerm; ikke hev full WCAG uten kontroll.

## Hvor vi kan spare tid og kvote

- Bruk én målrettet review per endring, med ekstra uavhengig kontroll for lager, lagring og sikkerhet. Ikke kjør alle metoder eller flere Party Mode-runder som standard.
- Slå sammen spørsmål, rapporter og beslutninger. Start med lavt eller middels resonneringsnivå; bruk høyere nivå der en vanskelig feil eller viktig arkitekturbeslutning trenger det.
- Kjør relevante tester underveis og hele testpakken ved integrasjon og før levering, ikke etter hver liten tekstendring.
- Gå raskere frem på kosmetikk, omfattende omformulering av ferdig planverk, valgfrie retrospektiver, ekstra visualiseringer og trendstatistikk. Utsett forbedringer som ikke er krav og ikke hindrer en stabil demo.

## Status ved planlegging

Epic 1 og Story 2.1–2.2 er godkjent. Story 2.3 og 2.4 er gjennomgått og står til menneskelig godkjenning; Epic 3–4 gjenstår. Siste lokale kontroll etter Story 2.4 passerte 131 enhets-/integrasjonstester, 14 nettlesertester og bygging. Skjermleserbruk, full WCAG-samsvar og Linux er ikke dokumentert som verifisert. Formateringskontrollen dekker bare et dokumentert utvalg filer.
