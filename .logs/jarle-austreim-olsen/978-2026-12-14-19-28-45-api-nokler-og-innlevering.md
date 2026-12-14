# API-nøkler og innlevering

## 2026-12-14 kl. 19:28 — Jarle Austreim Olsen

### Oppgave

Brukeren videreformidlet faglærerens beskjed om at publisering ikke er nødvendig, at nøkler ikke skal lastes opp, og at eventuelle nøkler som trengs for lokal kjøring skal dokumenteres.

### Plan

Kontroller faktisk implementasjon og forklar oppsettet tydelig for sensor uten å hevde at planlagt KI-funksjonalitet finnes.

### Resultat

README sier nå eksplisitt at den implementerte appen ikke trenger API-nøkkel og ikke kaller en KI-tjeneste. `.env.example` er merket som et eksempel for fremtidig integrasjon, og `.gitignore` ignorerer lokale nøkkelfiler. KI-integrasjon er fortsatt utsatt etter brukerens ønske. Formatkontroll og `git diff --check` passerte.

Brukeren ba om å laste opp API-dokumentasjonen, men holde refleksjonsrapporten lokal for egen innlevering i WiseFlow. Dokumentasjonen er lagret i commit `95afffd`; opplastingen følger etter loggføring. Rapportutkastet er ikke tatt med i committen.

### Åpne punkter

- Kontroller om oppgaven krever KI-integrasjon i appen; dette er allerede ført i issues.md. Brukerens utsettelse gjelder til annet er avtalt.
