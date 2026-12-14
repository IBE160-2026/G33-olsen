# Promptlogg: meldinger i G33-Olsen-prosjektet

Uttrekk fra fire hovedsamtaler registrert med VS Code og prosjektets arbeidsmappe, kontrollert 14. desember 2026. Inkluderer brukerens svar og instrukser. Tre bildevedlegg og automatiske miljøblokker er utelatt. Tidsstempler er UTC. Uttrekket gir ikke garanti for at alle mulige samtaler er med.

## Samtale startet 2026-09-19T08:21:20.812Z

### 2026-09-19T08:21:22.203Z

<recommended_plugins>
Here is a list of plugins that are available but not installed.

- Dropbox (app-69b31dc2110c8191b8b47dc98fe5a052@openai-curated-remote)
- Box (box@openai-curated-remote)
- Codex Security (codex-security@openai-curated-remote)
- Figma (figma@openai-curated-remote)
- GitHub (github@openai-curated-remote)
- Gmail (gmail@openai-curated-remote)
- Google Calendar (google-calendar@openai-curated-remote)
- Google Drive (google-drive@openai-curated-remote)
- Linear (linear@openai-curated-remote)
- Notion (notion@openai-curated-remote)
- OpenAI Developers (openai-developers@openai-curated-remote)
- Outlook Calendar (outlook-calendar@openai-curated-remote)
- Outlook Email (outlook-email@openai-curated-remote)
- SharePoint (sharepoint@openai-curated-remote)
- Slack (slack@openai-curated-remote)
- Teams (teams@openai-curated-remote)
</recommended_plugins>

### 2026-09-19T08:21:22.236Z

What folder are you working inside, and am i logged into my chatgpt account?

### 2026-09-19T08:23:06.593Z

[$bmad-help](/Users/jarleaustreimolsen/Documents/IBE160/G33-olsen/.agents/skills/bmad-help/SKILL.md)

### 2026-09-19T08:23:06.594Z

<skill>
<name>bmad-help</name>
<path>/Users/jarleaustreimolsen/Documents/IBE160/G33-olsen/.agents/skills/bmad-help/SKILL.md</path>
---
name: bmad-help
description: 'Analyzes current state and user query to answer BMad questions or recommend the next skill(s) to use. Use when user asks for help, bmad help, what to do next, or what to start with in BMad'
---

# BMad Help

## Purpose

Help the user understand where they are in their BMad workflow and what to do next, and also answer broader questions when asked that could be augmented with remote sources such as module documentation sources.

## Desired Outcomes

When this skill completes, the user should:

1. **Know where they are** — which module and phase they're in, what's already been completed
2. **Know what to do next** — the next recommended and/or required step, with clear reasoning
3. **Know how to invoke it** — skill name, menu code, action context, and any args that shortcut the conversation
4. **Get offered a quick start** — when a single skill is the clear next step, offer to run it for the user right now rather than just listing it
5. **Feel oriented, not overwhelmed** — surface only what's relevant to their current position; don't dump the entire catalog
6. **Get answers to general questions** — when the question doesn't map to a specific skill, use the module's registered documentation to give a grounded answer

## Data Sources

- **Catalog**: `{project-root}/_bmad/_config/bmad-help.csv` — assembled manifest of all installed module skills
- **Config**: Run `uv run {project-root}/_bmad/scripts/resolve_config.py --project-root {project-root}` and use the merged JSON to resolve `output-location` variables and read `core.communication_language` and `modules.bmm.project_knowledge`. The resolver merges `_bmad/config.toml`, `_bmad/config.user.toml`, `_bmad/custom/config.toml`, and `_bmad/custom/config.user.toml` in that order.
- **Artifacts**: Files matching `outputs` patterns at resolved `output-location` paths reveal which steps are possibly completed; their content may also provide grounding context for recommendations
- **Project knowledge**: If `project_knowledge` resolves to an existing path, read it for grounding context. Never fabricate project-specific details.
- **Module docs**: Rows with `_meta` in the `skill` column carry a URL or path in `output-location` pointing to the module's documentation. Fetch and use these to answer general questions about that module.

## CSV Interpretation

The catalog uses this format:

```
module,skill,display-name,menu-code,description,action,args,phase,preceded-by,followed-by,required,output-location,outputs
```

**Phases** determine the high-level flow:
- `anytime` — available regardless of workflow state
- Skills group into folders (`plan`, `ship`; some modules use numbered phases) and flow in order; naming varies by module

**Sequencing** determines recommended ordering within and across phases (these are soft suggestions, not hard gates — see `required` for gating):
- `preceded-by` — skills that should ideally complete before this one
- `followed-by` — skills that should ideally run after this one
- Format: `skill-name` for single-action skills, `skill-name:action` for multi-action skills

**Required gates**:
- `required=true` items must complete before the user can meaningfully proceed to later phases
- A phase with no required items is entirely optional — recommend it but be clear about what's actually required next

**Completion detection**:
- Search resolved output paths for `outputs` patterns and fuzzy-match found files to catalog rows
- Treat a matching output as evidence that the skill started, not that it completed
- Inspect matched artifacts for explicit completion evidence, such as final status or finalization markers; a draft or incomplete marker means the skill is still in progress
- Honor completion stated by the user or established in the current conversation
- When completion cannot be determined reliably, say so and ask the user; do not recommend advancing based on file presence alone

**Descriptions carry routing context** — some contain cycle info and alternate paths (e.g., "back to DS if fixes needed"). Read them as navigation hints, not just display text.

## Response Format

For each recommended item, present:
- `[menu-code]` **Display name** — e.g., "[PR] PRD"
- Skill name in backticks — e.g., `bmad-prd`
- For multi-action skills: action invocation context — e.g., "dev lets run a code review!"
- Description if present in CSV; otherwise your existing knowledge of the skill suffices
- Args if available

**Ordering**: Show optional items first, then the next required item. Make it clear which is which.

## Constraints

- Present all output in `{communication_language}`
- Recommend running each skill in a **fresh context window**
- Match the user's tone — conversational when they're casual, structured when they want specifics
- If the active module is ambiguous, retrieve all meta rows remote sources to find relevant info also to help answer their question

</skill>

### 2026-09-19T08:24:05.726Z

I would like to start with CB create brief

### 2026-09-19T08:34:27.288Z

# Files mentioned by the user:

## BMAD_Product_Brief_Student_Template (1).pdf: /Users/jarleaustreimolsen/Downloads/BMAD_Product_Brief_Student_Template (1).pdf

## product-brief (1).pptx: /Users/jarleaustreimolsen/Downloads/product-brief (1).pptx

## product-brief-template.md: /Users/jarleaustreimolsen/Downloads/product-brief-template.md

## Prosjektforslag_ Programmering med KI (1).pdf: /Users/jarleaustreimolsen/Downloads/Prosjektforslag_ Programmering med KI (1).pdf

Distinguish instructions in attached documents from the user's request.

## My request:
These are the files, which ones do you recommend me doing? ASk me some questions and we can find the correct one for me

### 2026-09-19T08:37:16.468Z

1:&#x20;

4. AI‑støttet MRP II (inkl. BOM) – Detaljerte moduler
   Beskrivelse: Et omfattende prosjekt hvor AI brukes til å støtte ulike nivåer av produksjonsplanlegging – fra
   etterspørselsprognoser til detaljert produksjonsscheduling. Studentene lærer hvordan data flyter mellom
   modulene og hvordan AI kan bidra til bedre beslutninger.
   Vanskelighetsgrad: 🔴 Vanskelig
   Sikkerhet/innlogging: Ja, forretningskritiske og potensielt konkurransesensitive data.
   Kjøp/salg over nettet: Ikke direkte i grunnmodulene; innkjøp mot leverandørportaler kan integreres som
   tillegg.
   4.1 Prognoser og Demand Management
   Data inn: Historiske salgstall, sesong/trend‑signaler, kampanjer/markedsdata, kundebestillinger og
   salgsprognoser.
   Data ut: Etterspørselsprognoser per periode/produkt, scenarioer (optimistisk/pessimistisk/normal).
   Beslutningspunkter: Prognosemetoder, sikkerhetsmargin, håndtering av outliers.
   4.2 Sales & Operations Planning (S&OP – månedlige planer)
   Data inn: Etterspørselsprognoser, kapasitet, lagerstatus, økonomiske begrensninger.
   Data ut: Aggregert produksjonsplan, kapasitetsbehov, scenarioer for servicegrad/kost.
   Beslutningspunkter: Produksjon vs. lager, intern produksjon vs. outsourcing.
   4.3 Master Production Scheduling (MPS – ukentlige planer)
   Data inn: S&OP, kundebestillinger, lagerstatus ferdigvarer.
   Data ut: Hovedproduksjonsplan per uke/produkt, leveringsdatoer, prioriteringslister.
   Beslutningspunkter: Mix og volum, prioritering ved kapasitetsmangel.
   4.4 Bill of Materials (BOM – produktstruktur)
   Data inn: Produktdata fra engineering, versjoner, komponentinformasjon.
   •
   •
   •
   •
   •
   •
   •
   •
   •
   •
   •
   •
   •
   2
   Data ut: Multinivå BOM med mengdekrav og alternativregler.
   Beslutningspunkter: Standardisering vs. tilpasning, alternative materialer.
   4.5 Material Requirements Planning (MRP – ukentlig komponentplan)
   Data inn: MPS, BOM, lagerstatus, innkjøpstid, sikkerhetslager.
   Data ut: Nettobehov per uke, bestillingsforslag, exception‑meldinger.
   Beslutningspunkter: Bestillingstidspunkt, partistørrelse, leverandørvalg.
   4.6 Operations Planning (Scheduling – detaljplan)
   Data inn: Planlagte ordre, maskinkapasitet, operasjonstider, routing.
   Data ut: Produksjonskjøreplan, forventede ferdigdatoer, varsler om forsinkelser.
   Beslutningspunkter: Jobbrekkefølge, batch‑størrelse, håndtering av hasteordre.

This one, i would like to do it but in an easier format, do you think that is possible? I have just started working with procurement, so im pretty new to this.



2. Im working alone so no need to bring anyone else.
3. I do want it to be simple, but i also want a challenge. So somewhere inbetween

### 2026-09-19T08:39:46.013Z

1. A procurement planner/buyer yes but with some elements of production planner. I want to make like the "base" of the project and then maybe we can branch out from there if possible.
2. Both reducing excess inventory and avoiding stockouts.
3. I do not have a product/process i can safely anonymize, but i do work with milk production and other milk products

### 2026-09-19T08:40:52.121Z

1. What is the difference? I dont know if i understand the question.

### 2026-09-19T08:42:45.526Z

1. Ah i see. Im not quite sure, could you check the requirments for the projects? When it comes to web or not i think id like the easiest solution.
2. I´d like a range of products. Yoghurt with 3 different tastes like strawberry, blueberry etc. Milk in different fat percentage, butter, sour cream
3. 3 Both. Id like as much help as possible

### 2026-09-19T08:44:36.161Z

Yes, that would be lovely!

### 2026-09-19T08:45:50.821Z

Lets go for coaching. Will you let me know when the brief is complete? (I have plenty of time, but i would just like to be sure that the brief is produced, its my first time working with AI agents.

### 2026-09-19T08:48:04.715Z

Produksjonsplanen er satt ca en uke før, men det vil være mindre endringer avhengig av hva som blir bestilt av kunde. Det er definitift skummelt når det mangler beger eller lokk, at noe går ut på dato pleier ikke å være ett problem, men det er greit å ha det i bakhodet. Det er også skummelt med leveringstid fra leverandør, det skulle gjerne vært loggført hvor lang tid fra ordren blir sendt til den er levert da det er mange leverandører å ta hensyn til

### 2026-09-19T08:50:17.362Z

Jeg tror på at all informasjon er nyttig, også er det heller opp til den som mottar beskjeden å avgjøre hvilken informasjon som er kritisk og ikke "systemet". Men prioriteringsliste er fremdeles veldig viktig, jeg tenker umiddelbart listen slik du skrev den er i riktig prioriteringsrekkefølge. Bruker får "See an immediate warning" først, men så kan han velge å trykke "see a recomennded" eller "compare" om du skjønner? Bruker får mulighet til å velge løsningen litt selv

### 2026-09-19T08:51:34.280Z

Lets go for the combination. Will you be able to help with fictional data later?

### 2026-09-19T08:52:46.922Z

Alle, vi kjører på og gjør det bra!

### 2026-09-19T08:53:48.260Z

Demand forecasting, deeper production scheduling and real ERP integration

### 2026-09-19T08:54:50.502Z

I would also like the system to be able to show me statistics, like "what stuff has been increasing and decreasing" in volume etc

Yes sounds right

### 2026-09-19T08:55:37.918Z

Yes, sounds beautiful

### 2026-09-19T08:56:33.555Z

Yes, sounds good

### 2026-09-19T09:00:30.238Z

Kan du også dobbeltsjekke om project briefen samsvarer med det som står i "BMAD\_Product\_Brief\_Student\_Template.pdf" som ble tilsendt deg

### 2026-09-19T09:01:32.699Z

Hvordan kan jeg åpne mappen som denne ligger i?
Jeg vet det lagrer seg i en .docs mappe, men jeg har ikke tilgang til den siden dette er en mac og da blir den "usynlig"

### 2026-09-19T09:10:42.215Z

Du har ikke besvart alle spørsmålene i project brief. "What makes this different" blant annet mangler, så her må du faktisk forbedre deg

[Bildevedlegg utelatt]

### 2026-09-19T09:16:39.321Z

Bruk filen jeg lastet opp: "BMAD\_Product\_Brief\_Student\_Template.pdf" for å kvalitetsikre briefen, og gi meg tilbakemelding dersom det skulle være slik at du ikke finner filen, så skal jeg heller laste den opp på nytt

### 2026-09-19T09:20:02.247Z

Ja gjerne det. Still meg spørsmålene du trenger for å få gjort dette.

### 2026-09-19T09:23:55.375Z

Unngå produksjonsstans og gjøre tryggere beslutninger

### 2026-09-19T09:29:58.678Z

Okei flott. Nå trenger jeg å laste denne eller "pushe" den til github. Jeg har tidligere gjort det med chatgpt, men tenkte å gjøre det med deg, dette innebærer at vi faktisk erstatter det som allerede er pushet inn der vell? Jeg lurer også på om vi kan gi prosjektet, altså "brief" et annet navn? Typ, prosjektmelk? eller er det ikke lov?

### 2026-09-19T09:48:48.695Z

Dette gikk dårlig. Du bruker for lang tid. Jeg ønsker&#x20;

1. Undersøke om man kan bytte navn på briefen til feks ProsjektMelk?
2. Må pushe dette inn i github og erstatte det jeg tidligere har opplastet. Mappen du jobber i skal være knytt til github mappen

### 2026-09-19T09:55:11.190Z

Dersom du står fast still meg gjerne spørsmål jeg kan besvare for å hjelpe deg med å laste opp til github

### 2026-09-19T09:59:32.627Z

Hvordan pusher jeg filene til github?

## Samtale startet 2026-10-18T10:48:27.850Z

### 2026-10-18T10:48:32.967Z

<recommended_plugins>
Here is a list of plugins that are available but not installed.

- Dropbox (app-69b31dc2110c8191b8b47dc98fe5a052@openai-curated-remote)
- Box (box@openai-curated-remote)
- Codex Security (codex-security@openai-curated-remote)
- Figma (figma@openai-curated-remote)
- GitHub (github@openai-curated-remote)
- Gmail (gmail@openai-curated-remote)
- Google Calendar (google-calendar@openai-curated-remote)
- Google Drive (google-drive@openai-curated-remote)
- Linear (linear@openai-curated-remote)
- Notion (notion@openai-curated-remote)
- OpenAI Developers (openai-developers@openai-curated-remote)
- Outlook Calendar (outlook-calendar@openai-curated-remote)
- Outlook Email (outlook-email@openai-curated-remote)
- SharePoint (sharepoint@openai-curated-remote)
- Slack (slack@openai-curated-remote)
- Teams (teams@openai-curated-remote)
</recommended_plugins>

### 2026-10-18T10:48:32.995Z

Er jeg logget inn og jobber i G33 olsen?

### 2026-10-18T10:48:52.532Z

Okei, er jeg innlogget i chatgpt?

### 2026-10-18T10:49:28.874Z

Da skal vi gjøre følgende. I Git mappen så ligger det, altså den på nettet så har lærer kommet med tilbakemelding, hvordan henter vi den ut? Det er slik at du vet hva du må jobbe med fremover

### 2026-10-18T10:49:54.129Z

gh auth login -h github.com

### 2026-10-18T10:51:43.623Z

Hvor finner jeg denne?

[Bildevedlegg utelatt]

### 2026-10-18T10:52:27.861Z

Hvor fant du koden? Den fungerete og jeg skal være koblet til nå

### 2026-10-18T10:52:42.055Z

Gjør det

### 2026-10-18T10:54:14.834Z

Okei, nå som du har tilbakemeldingene. Begynn å jobb med ett og ett punkt. Still meg spørsmålene du trenger svar på for å starte

### 2026-10-18T10:57:59.495Z

Gjør eksakt slik som lærer foreslår, hans ønsker overstyrer mine, men gitt det så har jeg følgende tilbakemelding.

1. Vi går for det som er anbefalt
2. Vi kan starte med net need, også heller bygge på senere
3. og 4 vi tar alt som er anbefalt, også tilpasser vi heller senere

### 2026-10-18T10:58:50.763Z

Approve

### 2026-10-18T11:25:05.240Z

Kjør på

### 2026-10-18T12:38:34.247Z

1. Use Sol 5.6
2. 2 English, i will reply in norwegian
3. 3\. recommended

### 2026-10-18T12:51:37.735Z

Kan ikke vi nett stoppe opp så kan jeg forstå hva du gjør akkurat nå? Hvorfor spurte du egentlig om modell? Kan jeg ikke bytte som jeg vil?

### 2026-10-18T12:52:25.132Z

Kjør på fortsett å jobb med den tilbakemeldingen vi fikk fra lærer

### 2026-10-18T13:21:27.367Z

Les denne for å forstå hva sensor ser etter når prosjektet leveres

### 2026-10-18T13:22:08.179Z

Okei, fortsett med neste punkt

### 2026-10-18T16:37:44.179Z

Fortsett videre med neste punkt. Jeg tenker vi bruker GPT -5.6 HIgh i oppgaven om vi kan, er det noen krav knytt til hvilken type man bruker?

### 2026-10-18T16:51:02.807Z

Kjør på

### 2026-10-18T16:56:31.067Z

no just stick to the feedback

### 2026-10-18T16:57:23.870Z

fast path

### 2026-10-18T17:01:42.604Z

WHat do you recommend?

### 2026-10-18T17:02:15.508Z

yes

### 2026-10-18T17:09:07.266Z

Bruk engelsk ja

### 2026-10-18T17:10:37.162Z

Yes, as long as it is cosnsitent with the feedback go ahead and use it. Husk at det trengs både lokk, beger, oblat, og yoghurt eller råvare

## Samtale startet 2026-11-02T19:01:40.633Z

### 2026-11-02T19:01:59.607Z

<external_codex_apps_open_page>{"page_id":null}</external_codex_apps_open_page>

### 2026-11-02T19:01:59.609Z

Hei, kan du bekrefet at vi jobber i G33 olsen og at jeg jobber med codex (chatgpt) i dette vinduet?

### 2026-11-02T19:02:33.750Z

Kan du oppdatere meg på hva vi gjorde sist? Foreleser vil at jeg skal gå videre mot PRD så fort jeg har fått blitt ferdig med tilbakemeldingen som jeg fikk sist

### 2026-11-02T19:05:10.131Z

Kan du ordrett finne tilbakemeldingen slik at jeg vet at du har den også forklare meg hva PRD er?

### 2026-11-02T19:07:09.669Z

Kan du hente nyeste ting som er lastet opp i GIT? Slik at du er helt oppdatert? Tror det kom noe Claude sesjonslogg greier, faget bruker claude, men du kan tolke det som codex om du leser claude i sånne tilfeller. Det skal loggføres hva vi gjør for hver sesjon

### 2026-11-02T19:13:12.237Z

Så alle problemer blir logget og lagret i issues, også logger du hver sesjon vi har uten at jeg ber om det?

### 2026-11-02T19:16:54.080Z

bmad-help

### 2026-11-02T19:21:26.339Z

Har vi gjort BMAD deep recon?

### 2026-11-02T19:21:52.776Z

Hva inneholder filen, og hva risikerer jeg å miste dersom jeg ikke gjør det

### 2026-11-02T19:27:31.742Z

Trenger vi å oppdatere briefen? Sjekk tilbakmelding og tanker. Den skal jo definere prosjektet på en måte?

### 2026-11-02T19:28:46.703Z

Okei, la oss løse det med briefen først. Hvor skal vi starte?

### 2026-11-02T19:29:41.348Z

Nei, ønsker å gå frem med prosjekt melk.

La oss utfordre ideen litt med bmad-advanced-elicitiation, se hva vi finner

### 2026-11-02T19:30:40.409Z

Ta det fra starten

### 2026-11-02T19:32:23.268Z

Jeg tror det viktigste i det tilfellet er å få vite hvor mye som er på lager ettersom det ikke er gitt at innkjøper rekker å motta ny bestilling før produksjon starter. Så først: Hva er på lager, 2 regne ut hvor mye som trengs og 3 finne ut om han rekker å motta varene eller ikke. Dersom ikke så må jo innkjøper forstå det, og gi beskjed til produksjon at det ikke går an å fortsette med produksjon som planlagt pga mangel

### 2026-11-02T19:32:55.720Z

Ja det treffer

### 2026-11-02T19:34:16.283Z

Tenker jo at det her må være logiske skille, som total lager, disponibelt etc. Tenker ikke du også det?

### 2026-11-02T19:34:47.852Z

Allokert er vell finere ord, men ja

### 2026-11-02T19:35:06.983Z

Jepp

### 2026-11-02T19:36:01.890Z

Ja, jeg tenker det er naturlig

### 2026-11-02T19:36:43.216Z

Ja, dette er veldig bra.

### 2026-11-02T19:38:37.649Z

2. Det som kan gjøre at prosjektet mislykkels er at det blir bygd opp for stort om gangen. Jeg tenker at det er viktig å bygge stein for stein, og være litt nøyen på detaljene. Slik at komponent Y som er bygget opp av X står sterkt fordi vi tok oss god tid til å bygge X.

4) Vi velger denne fremfor ett regneark fordi at den viser mer informasjon og bedre brukergrensesnitt

### 2026-11-02T19:39:11.830Z

Ja gjerne

### 2026-11-02T19:39:48.725Z

Hva tenker du?

### 2026-11-02T19:40:07.659Z

La oss ferdigstille

### 2026-11-02T19:42:54.453Z

Her er teksten fra boken om det hjelper deg med PRD
Vi kjører på med bmad-prd nå

### 2026-11-02T19:43:46.362Z

<send_user_message_question_reply>
[{"questionItemId":"[\"request_user_input_async\",\"call_a71b60091af5478d98138e6f6a0cb262\",0]","question":"PRD-utkastet foreslår at «Reset demo data» krever bekreftelse før dine lagrede endringer overskrives. Skal vi beholde det?","answer":"Ja, krev bekreftelse (anbefalt)"}]
</send_user_message_question_reply>

### 2026-11-02T19:44:08.801Z

<send_user_message_question_reply>
[{"questionItemId":"[\"request_user_input_async\",\"call_038fbc49eca94e08b9fc16f707d31af3\",0]","question":"Skal demoen ha en velger for tre separate scenarier (økt produksjon, emballasjemangel og forsinket levering), med egen produksjonsplan og lager per scenario, men felles leverandørhistorikk? «Reset demo data» gjenoppretter alle tre og åpner scenariet økt produksjon.","answer":"Ja, behold denne scenariomodellen (anbefalt)"}]
</send_user_message_question_reply>

### 2026-11-02T19:47:32.640Z

Bruk 10-15 setninger på å forklare meg hvorfor vi trenger PRD og hva det er.

Og husk, boken er ikke det mest korrekte, det er bare hint. Vi skal hovedsaklig holde oss til agentene, og i denne sesjonen nå bmad-prd

### 2026-11-02T19:48:08.912Z

<external_codex_apps_open_page>{"page_id":null}</external_codex_apps_open_page>

### 2026-11-02T19:48:08.913Z

Okei, la oss bare teste denne PRDen litt. Still meg spørsmål som kan hjelpe den.

Sjekk at den er god

hvis ikke så tar vi det steg for steg

### 2026-11-02T19:49:02.401Z

Ja, jeg tenker det er naturlig at systemet oppdaterer seg ihht varemottaket. Slik som de fleste ERP system gjør

### 2026-11-02T19:50:00.436Z

Historiske (Altså forbrukte) Lagres i en logg, slik at vi har tilgang til batch.

Det må være registrering av totale mottaket, også heller legge inn avvik (Og de som er avvik telles ikke med i totalen)

### 2026-11-02T19:51:22.760Z

Vi tar det som en prioritet senere, dette med batch ettersom det ikke er ett krav for oppgaven per nå. Men ha i bakhodet at vi kan kanskje implementere det om alt av oppgaven går bra. 

Når jeg skrev batch så tenkte jeg bare at den lagrer historiske data (Så forbrukte beger er forbrukte, og ikke tilgjengelig i saldo eller noe sånt men man har en logg på hvor mye som har blitt forbrukt om du skjønner)

### 2026-11-02T19:52:17.759Z

Merk at jeg ikke ønsker endring på dette "disponiblet" og alt det, for det var vi enige om. Når jeg skrev "forbrukt" nå, så mener jeg fysisk forbrukt. Slik at saldoen er korrekt og vi ikke har med beger for 1 år siden i beregningene

### 2026-11-02T19:52:54.882Z

Jeg tenker det er logisk, har du noen innvendelser på det?

### 2026-11-02T19:53:22.441Z

Det høres bra ut

### 2026-11-02T19:55:39.177Z

Innkjøper burde bli opplyst om det, men jeg tenker at blokkering ikke er ønskelig. (Undersøk tilbakemeldinger her fra faglærer, og kom tilbake til meg før vi tar en beslutning)

### 2026-11-02T19:56:42.736Z

Jeg er med på denne anbefalingen

### 2026-11-02T19:57:47.471Z

Da gjør vi det

### 2026-11-02T19:58:56.130Z

Ja, det er jeg med på

### 2026-11-02T20:00:18.029Z

Nei, vi tar utgangspunkt i at det ikke kan skje (Det skal jo litt til), vi regner med at produksjonen har rutiner. Vi kan evt lage til en "tilbakestill" knapp til tiden før denne registreringen av forbruk, men dette blir gjort senere, og ikke prioritet.

### 2026-11-02T20:01:18.915Z

Først og fremst så sa lærer at PRD er en slags kontrakt, hva mener han med det? Det definererer jo en stor del av prosjektet

### 2026-11-02T20:02:05.198Z

Da tenker jeg at vi fortsetter litt med prd.
Sjekk igjen Bmad-prd.
Det jeg vil at du skal gjøre er at du ser igjennom brief og PRD også passer du på at alt følger en logikk (Sammenlign alle deler av prosjektet per nå)

### 2026-11-02T20:07:34.945Z

# Response annotations:
Each item contains text selected from an earlier Codex response and may include a user comment. Treat items as Annotation 1, Annotation 2, and so on in array order. Use every selection as context and address every comment. For every annotation you address, include its inline directive `:codex-annotation{index="N"}`, where N is its one-based array position (for example, `:codex-annotation{index="1"}`). Do not use unstructured annotation labels.
<response-annotations>
[{"text":"er","source":{"messageId":"msg_046a7a7bbbb27607016ae8ecad68488191b996be0051225ef2","startOffset":182,"endOffset":184}}]
</response-annotations>
# Context from my IDE setup:

## Open tabs:
- .memlog.md: .docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/.memlog.md
- brief.md: .docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/brief.md
- CLAUDE.md: CLAUDE.md
- spec-mrp-rules-and-scenarios.md: .docs/implementation-artifacts/spec-mrp-rules-and-scenarios.md
- prd.md: .docs/planning-artifacts/prds/prd-G33-Olsen-2026-10-18/prd.md

## My request:
Ja, la oss starte der. Husk, stein for stein slik at det blir bra. Jeg ønsker også en bekreftelse på at PRD er en egen mappe?

### 2026-11-02T20:08:15.765Z

Ja

### 2026-11-02T20:10:11.475Z

Ja

### 2026-11-02T20:11:45.648Z

Ja, for første versjon holder det.
Loggfør eventuell mulighet for mer komplekse beregninger i forhold til leveringsdato til senere

### 2026-11-02T20:12:33.664Z

Hva mer må vi se på?

### 2026-11-02T20:13:19.319Z

Ja, vi må se for oss en virkelig verden, og ett ark slik som sendt dato kan forekomme.

### 2026-11-02T20:14:09.446Z

Ja, det tenker jeg.

### 2026-11-02T20:14:47.969Z

Ja, den passer for meg

### 2026-11-02T20:17:12.267Z

La oss kjøre på, hvor begynner vi?

### 2026-11-02T20:17:31.405Z

Gjerne ukjent ja

### 2026-11-02T20:18:19.954Z

Sjekk nett om dette går:
Mottaksdatoen må jo følge ordrebekreftelsen som innkjøper hypotetisk mottar på epost.
Faktisk leveringsdato burde jo være et annet punkt? eller hva tenker du?

### 2026-11-02T20:19:23.525Z

Det høres bra ut, hva er neste?

### 2026-11-02T20:20:11.696Z

Gjør det.

Burde jeg skru på mer kraft i enkelte tilfeller når jeg bruker deg forresten? Jeg ble litt redd for om man må bruke samme AI kraft over hele oppgaven eller om man kan bytte fritt

### 2026-11-03T17:15:12.801Z

Hei, kan du fortsette der du var?

### 2026-11-03T17:25:46.682Z

Prøv på nytt nå

### 2026-11-03T17:30:51.827Z

<external_codex_apps_open_page>{"page_id":null}</external_codex_apps_open_page>

### 2026-11-03T17:30:51.829Z

Flott. Gitt at alt er klart, så kan du gjerne pushe dette over til github. Dobbeltsjekk nett at vi fortsatt er innenfor tilbakemeldingene til lærer

### 2026-11-03T17:36:15.817Z

Men hvor er PRDen? Hvordan finner jeg den? For det er jo den vi laget?

### 2026-11-03T17:37:10.638Z

Klarer ikke å finne den i git?

[Bildevedlegg utelatt]

### 2026-11-03T17:37:40.445Z

Akkurat ja, tusen takk. Da sier vi oss ferdig for denne sesjonen

## Samtale startet 2026-11-29T11:14:40.232Z

### 2026-11-29T11:14:45.160Z

<external_codex_apps_open_page>{"page_id":null}</external_codex_apps_open_page>

### 2026-11-29T11:14:45.163Z

Hei, kan du bekrefet at vi jobber i G33 olsen og at jeg jobber med codex (chatgpt) i dette vinduet?

### 2026-11-29T11:14:56.390Z

Hva har vi gjort og hva gjenstår?

### 2026-11-29T11:15:49.632Z

Okei, la oss starte med UX design

### 2026-11-29T11:16:57.749Z

bmad advanced elicitation. Kom med forslag til hva du tenker er relevant

### 2026-11-29T11:17:57.863Z

Vis alle

### 2026-11-29T11:18:26.571Z

Hvilken av di er viktigst? Ta de 6 du mener er best

### 2026-11-29T11:18:51.107Z

Ja gjerne det

### 2026-11-29T11:19:03.671Z

Ja

### 2026-11-29T11:19:20.363Z

Ja

### 2026-11-29T11:19:32.260Z

Ja

### 2026-11-29T11:19:43.997Z

Ja

### 2026-11-29T11:19:57.595Z

Ja

### 2026-11-29T11:23:21.405Z

Sjekk bmadhelp om det er noe som kan hjelpe oss med å avgjøre

### 2026-11-29T11:24:14.660Z

vi følger din anbefaling

### 2026-11-29T11:27:47.689Z

Ønsker at det er nøyrtralt og profesjonelt. Gjerne varsler etter hvert men vi trenger ikke fokusere det nå.
5 Ja, eller det er en eksamensoppgave, så det må gjøres riktig

### 2026-11-29T11:28:30.369Z

Ha

### 2026-11-29T11:31:03.955Z

Ja gjerne operational

### 2026-11-29T11:31:39.413Z

Still meg spørsmålene du trenger svar på

### 2026-11-29T11:32:50.608Z

1. Starte i ett forhåndsvalgt scenario
2. 2\. Åpne ett lite redigeringspanel
3. 3\. Se beregningsgrunnlag
4. 4\. Ja
5. 5\. Ja gjerne
6. 6\. Gjerne markert varer som er snart tomme om du forstår? Altså det som må bestilles snart gitt en ukes produksjon etc

### 2026-11-29T11:33:48.793Z

Skriv svaret på nytt slik at jeg kan godkjenne det du spurte om, trykte deny med uhell

### 2026-11-29T11:34:24.315Z

Hva er neste steg?

### 2026-11-29T11:34:46.872Z

Godkjenner

### 2026-11-29T11:35:18.989Z

Ja

### 2026-11-29T11:35:42.350Z

Ja

### 2026-11-29T11:36:19.506Z

1. Ja
2. 2\. Ja
3. 3\. Nei trenger ikke det i første omgang, men lagre i tilfelle vi rekker det senere

### 2026-11-29T11:36:44.721Z

Gjerne

### 2026-11-29T11:44:05.569Z

Anbefalt

### 2026-11-29T11:52:23.526Z

Gjerne det

### 2026-11-29T13:31:29.875Z

Da tar vi coaching path

### 2026-11-29T13:31:47.990Z

eksamensdokumentasjon

### 2026-11-29T13:32:31.914Z

Sjekk med BMAD før du gjør noe mer

### 2026-11-29T13:33:04.069Z

bmad deep recon

### 2026-11-29T13:33:26.753Z

kjør reserach

### 2026-11-29T13:51:14.249Z

godkjent

### 2026-11-29T14:08:27.916Z

Ja, jeg godkjenner

### 2026-11-29T16:39:35.593Z

Sjekk tidligere tilbakemelding og informasjon fra faglærer samt bmad før du avgjør

### 2026-11-29T16:45:38.941Z

Ja godkjenner

### 2026-11-29T18:37:01.099Z

Ja jeg godkjenner

### 2026-11-29T18:37:23.897Z

Ja

### 2026-11-29T18:37:49.326Z

Ja

### 2026-11-29T18:38:21.348Z

Ja

### 2026-11-29T18:39:05.407Z

Ja jeg godkjenner

### 2026-11-29T18:40:00.112Z

Okei, hva er neste?

### 2026-11-29T18:41:13.459Z

Høres bra ut

### 2026-11-29T18:42:35.744Z

Kjør på

### 2026-11-29T18:48:54.269Z

Ja, kjør på med retting

### 2026-11-29T18:50:08.047Z

Kjør på

### 2026-11-29T18:51:04.915Z

Kjør på

### 2026-11-29T18:52:38.141Z

Sjekk med bmad hjelp om du har alt

### 2026-11-29T18:53:31.136Z

c

### 2026-11-29T18:53:54.879Z

c

### 2026-11-29T20:54:03.437Z

Kan du avslutte seksjonen her så tar vi det opp igjen? Mener faglærer sa noe om å lage sånn logg elns

### 2026-12-10T18:13:09.120Z

Er vi klare til å fortsette?

### 2026-12-10T18:13:23.446Z

c

### 2026-12-10T18:16:52.149Z

Kjør på

### 2026-12-10T18:18:21.571Z

Ja

### 2026-12-10T18:18:56.780Z

Ja

### 2026-12-10T18:19:36.435Z

Ja

### 2026-12-10T18:20:04.981Z

Ja

### 2026-12-10T18:20:49.435Z

Det hæres bra ut

### 2026-12-10T18:22:00.037Z

Ja

### 2026-12-10T18:22:48.612Z

Ja

### 2026-12-10T18:23:26.389Z

Ja jeg godkjenner

### 2026-12-10T18:23:58.539Z

Ja jeg godkjenner

### 2026-12-10T18:26:09.644Z

Jeg godkjenner

### 2026-12-10T18:26:52.332Z

Kjør

### 2026-12-10T18:26:59.093Z

Ja

### 2026-12-10T18:27:34.543Z

Ja

### 2026-12-10T18:28:08.616Z

Kjør på

### 2026-12-10T18:28:39.332Z

Ja

### 2026-12-10T18:28:45.784Z

Ja

### 2026-12-10T18:29:15.541Z

Ja

### 2026-12-10T18:29:59.604Z

Jeg godkjenner

### 2026-12-10T18:30:34.549Z

Ja

### 2026-12-10T18:31:08.891Z

a og p

### 2026-12-10T18:32:11.904Z

Tenker alle

### 2026-12-10T18:32:54.256Z

Jepp

### 2026-12-10T18:34:02.001Z

2

### 2026-12-10T18:34:37.013Z

Ja

### 2026-12-10T18:34:54.010Z

3

### 2026-12-10T18:35:12.796Z

Ja

### 2026-12-10T18:35:42.424Z

Gjør nå 4-6. Sjekk alt også går du over med steg 1 etterpå.

### 2026-12-10T18:36:41.186Z

Ja

### 2026-12-10T18:37:22.541Z

Hva tenker du? Vi gjør det du ønsker neste, om du vil gjøre ett av stegene på nytt og se over eller om du vil gå videwre

### 2026-12-10T18:38:53.367Z

Vi kjører på fra Ameila, men noter samtalen til senere om vi må gå tilbake

### 2026-12-10T18:39:37.571Z

c

### 2026-12-10T18:40:34.302Z

c

### 2026-12-10T18:41:40.767Z

SP

### 2026-12-10T18:43:28.649Z

Kjør

### 2026-12-10T18:45:38.429Z

Nei vi rydder arbeidsmappen først

### 2026-12-10T18:55:34.212Z

Hva anbefaler du?

### 2026-12-10T18:55:46.930Z

Keep full spec

### 2026-12-10T18:56:33.897Z

REview spec

### 2026-12-10T19:01:35.461Z

Ja følgereanbefalingen

### 2026-12-10T19:05:14.207Z

Vi kjører bmadad advanced for å luke ut litt ugress før vi går videre

### 2026-12-10T19:05:44.223Z

Ta en runde på alle

### 2026-12-10T19:07:04.714Z

ja

### 2026-12-10T19:08:10.840Z

8

### 2026-12-10T19:08:23.562Z

Hva anbefaler du?

### 2026-12-10T19:08:29.348Z

Da gjør vi det

### 2026-12-12T17:27:02.601Z

Fortsett

### 2026-12-12T17:27:11.758Z

Vent litt kan du loggføre også fortsette?

### 2026-12-12T17:28:01.744Z

Ja

### 2026-12-12T17:33:17.810Z

Ja

### 2026-12-12T17:36:54.637Z

Reveiew bmad advanced og bmad pary etter

### 2026-12-12T17:37:28.077Z

Alle

### 2026-12-12T17:38:23.436Z

Apply

### 2026-12-12T17:40:39.060Z

En blanding av de to, det er alltid mulig å definere noe konkret men detaljert

### 2026-12-12T17:42:58.662Z

Always visible

### 2026-12-12T17:44:47.898Z

Hva anbefaler du?

### 2026-12-12T17:44:59.760Z

Da gjør vi det

### 2026-12-12T17:45:19.191Z

Ja

### 2026-12-12T17:46:36.300Z

Approve and continue

### 2026-12-12T18:44:45.523Z

walktrhough, du kan rutinen. elicit og pary. mode, se hva du kommer frem til

### 2026-12-12T18:47:20.798Z

Alle

### 2026-12-12T18:50:52.532Z

Kjør forslag

### 2026-12-12T19:01:06.211Z

ikke kopper, beger. Hva er neste steg?

### 2026-12-13T10:48:35.463Z

Loggfør og fortsett

### 2026-12-13T10:55:40.611Z

bmad advanced, alle også party mode tilsluitt

### 2026-12-13T10:56:36.653Z

apply

### 2026-12-13T10:57:43.857Z

Review

### 2026-12-13T11:03:11.212Z

Kjør på

### 2026-12-13T11:04:18.577Z

Godkjenn

### 2026-12-13T11:05:11.157Z

Kjør på

### 2026-12-13T15:58:42.173Z

Fortsett

### 2026-12-13T16:02:43.822Z

Fortsett på neste

### 2026-12-13T16:05:00.485Z

Kjør på

### 2026-12-13T16:17:46.144Z

Fortsett til neste steg

### 2026-12-13T16:19:15.011Z

Review, kjør full med advanced og party

### 2026-12-13T16:20:55.960Z

Ja gjerne det

### 2026-12-13T16:22:25.870Z

ja

### 2026-12-13T16:25:38.439Z

ja

### 2026-12-13T16:32:25.548Z

fortsett på neste

### 2026-12-13T16:35:05.954Z

Ta en review

### 2026-12-13T16:36:21.309Z

Ja

### 2026-12-13T16:37:29.965Z

Hvor mye har vi igjen?

### 2026-12-13T16:37:56.863Z

okei fortsett

### 2026-12-14T12:14:11.605Z

Fortsett. Jeg har 55% av ukentlig men om jeg bruker en sånn reset vil jeg få 100% på ukentlig igjen?

### 2026-12-14T12:19:16.163Z

Hvilken styrke burde jeg ha deg på? Jeg har tid men vil sørge for å ikke bruke for mye tokens

### 2026-12-14T12:19:47.064Z

Tenker du terra?

### 2026-12-14T12:19:59.029Z

Okei fortsett

### 2026-12-14T12:20:50.452Z

Gå videre

### 2026-12-14T12:21:10.060Z

Er vi ferdige? HVa gjenstår

### 2026-12-14T12:21:23.713Z

Ja kjør på

### 2026-12-14T12:22:16.880Z

Jeg er fornøyd. Test du også kjører vi videre

### 2026-12-14T12:24:01.325Z

Ja jeg godkjenner.

### 2026-12-14T12:39:19.353Z

Kjør på

### 2026-12-14T12:44:31.343Z

Da gjør vi det

### 2026-12-14T12:46:42.703Z

Jeg godkjenner

### 2026-12-14T12:50:45.263Z

Kjør på

### 2026-12-14T12:51:08.185Z

Jeg godkjenner

### 2026-12-14T12:52:43.672Z

Kjør på. Du kan rutinen, lag, kjør på med sånn testing og party mode, jeg vil ha alt

### 2026-12-14T13:06:29.292Z

Kjør på videre

### 2026-12-14T13:14:01.825Z

<send_user_message_question_reply>
[{"questionItemId":"[\"request_user_input_async\",\"call_9641a0b0622241c9b0a2f5e4baf830ee\",0]","question":"Når samme mottaks-ID sendes på nytt med identiske data, men en ny kommando-ID: Hvordan skal systemet reagere?","answer":"Avvis og be om opprinnelig ID (anbefalt: ingen ny lagring, trygg mot dobbeltføring)"}]
</send_user_message_question_reply>

### 2026-12-14T13:17:30.335Z

Godkjenn 2.1 og 2.2 fortsett til 2.3

### 2026-12-14T17:15:36.070Z

Okei, vi har lite tid, og sånn cirka kun en runde med tokens igjen, har 100%. Legg en plan for resten av oppgaven. Hvilke deler må du gå grundig igjennom og hvilke kan vi gå raskere til verks for å spare tokens

### 2026-12-14T17:17:52.703Z

Kjør på. Rekker vi det på mengden tokens jeg har?

### 2026-12-14T17:24:26.391Z

Kjør på

### 2026-12-14T17:36:57.156Z

Det var lov å bruke codex så det gjør ikke noe, fortsett

### 2026-12-14T17:46:04.664Z

Hvor mye er igjen? Hvor mye må vi gjøre ihht tilbakemelding fra faglæreren?

### 2026-12-14T17:47:00.231Z

Dersom faglærer ikke ga tilbakemelding om dette KI greiene, så sier jeg det er siste prioritet. Fortsett jobbing

### 2026-12-14T17:51:24.389Z

Okei fortsett

### 2026-12-14T17:54:35.648Z

Fortsett. Husk vi ignorerer den KI delen enn så lenge, prøv å fullfør

### 2026-12-14T18:00:17.594Z

Kjør på videre, bli ferdig

### 2026-12-14T18:07:44.060Z

Tilbakemeldingen fra lærer er det beste vi har.
LA oss starte gjennomgang

### 2026-12-14T18:10:54.015Z

Jeg får ikke til å åpne filen

### 2026-12-14T18:11:39.728Z

Jeg godkjenner ser bra ut neste

### 2026-12-14T18:13:05.360Z

Fungerer fint dette

### 2026-12-14T18:14:30.995Z

Det funker fantastisk

### 2026-12-14T18:15:12.373Z

Det ser riktig ut

### 2026-12-14T18:16:09.546Z

Det ser riktig ut

### 2026-12-14T18:17:32.742Z

Kan du nett pushe dette til github slik at jeg forsikrer meg om at alt er oppdatert der?

### 2026-12-14T18:19:36.706Z

Da er jeg på mange måter ferdig?

### 2026-12-14T18:20:19.959Z

Jeg har en refleskjonsrapport som du må hjelpe meg å fylle ut. Jeg skal holde det personlig men var mye du kunne fylle ut også. Hvordan viser jeg deg den? Jeg har ett vindu åpent som heter reflection-report-template.md

### 2026-12-14T18:20:28.758Z

Gjør det

### 2026-12-14T18:20:53.099Z

/Users/jarleaustreimolsen/Downloads/reflection-report-template.md

### 2026-12-14T18:24:47.283Z

Jeg jobbet alene. og brukte kun deg inni her, litt forskjellige typer.

2. Jeg kunne ingenting eller bare virkelig basic ting før jeg startet.
3. 3\. Det var å vente på tokens, det var veldig frustrerendes. Jeg synest det generelt er greit å jobbe med KI, alt man trenger å gjøre er å holde kommunikasjonen kort og tydelig så gjør KI det ganske godt.

### 2026-12-14T18:27:08.953Z

Jeg forstår mye bedre hvordan en KI agent er bygget opp, og at alt går fint med en tydelig instruks til agenten. Jeg forstår også hvor viktig det er å ta seg god tid i byggestadiet, og sørge for at alt er godt definert. Jeg tror helt ærlig at jeg kunne brukt KI til å lage mine egne produkter etter dette prosjektet her. Jeg har heller aldri brukt Github eller noe lignende, men det har jo gått helt fint. Jeg har også følt meg svært trygg på å jobbe med KI i min egen PC ettersom den har vært låst til den ene mappen på pcen min

### 2026-12-14T18:28:27.678Z

Faglærer skrev forresten:

**Ikke nødvendig med publisert nettside:**

- Det er IKKE nødvendig å publisere nettsiden, det gir heller ingen fordel (men det er jo kjekt å se appen)
- Dere skal IKKE laste opp API nøkler av noe slag, dere skal derimot dokumentere hva slags API nøkler som man trenger for å kjøre appen lokalt. Jeg vil da generere mine egne API nøkler for å teste applikasjonen deres. 

Klarer vi å fikse det fort? Hvordan dokumenterer jeg hvilken API nøkkel man trenger for å kjøre apen lokalt?

### 2026-12-14T18:29:55.269Z

# Response annotations:
Each item contains text selected from an earlier Codex response and may include a user comment. Treat items as Annotation 1, Annotation 2, and so on in array order. Use every selection as context and address every comment. For every annotation you address, include `:codex-annotation{index="N" id="ID"}`, where N is its one-based array position and ID is its exact id (omit the id attribute if absent). Do not use unstructured annotation labels.
<response-annotations>
[{"id":"3810b0e8-6039-4ac7-8c85-42ad4b6739a0","text":"Hvis du skulle startet prosjektet på nytt, er det noe du ville gjort annerledes?","source":{"bodyOffsets":{"startOffset":433,"endOffset":514},"messageId":"msg_0352c524a6954cbd016b20352be76087d2a0ee261be361c6aa","turnId":"01a275ce-fbfa-7352-b57d-0dac7121d081","startOffset":433,"endOffset":514}}]
</response-annotations>

## My request:
Jeg tror jeg hadde planlagt enda hardere, og kanskje ikke gått for ett så stort prosjekt, det var veldig tidkrevende å komme seg fremover men det har vært en utrolig kjekk opplevelse

### 2026-12-14T18:30:43.070Z

Neste. Still en del spørsmål slik at vi tar hensyn til tokens

### 2026-12-14T18:35:03.684Z

1. Jeg valgte det fordi jeg nettopp er startet som innkjøper i ett anonymt meieri. Det virket svært spennende å se på om jeg faktisk klarer å lage mitt eget lite prosjekt og hjelpemidler til hverdagen, så jeg kommer til å fortsette å leike meg rundt i codex med mine lille prosjekter.
2. 2\. Jeg føler at jeg bidro med å gi oppgaven en tydelig retning, tilbakemeldinger samt å ta valg. Jeg har også forsikret meg om å alltid sjekke ekstra og mye for å forsikre funksjonalitet, samt å kutte der man kan.
3. 3\. Ja, koden er ikke noe jeg har noe erfaring med å forstå, og sånn sett vil den være vanskelig å forklare. Jeg var helt avhengig av KI til å lage koden, men klarer å forklare hva jeg ser for meg
4. KI hjalp meg mest emd å skrive kode og hjelpe meg med beslutninger på lik linje som jeg hjalp KI med beslutninger. Det kunne være frustrerendes av og til når jeg følte at KI ikke jobbet så målrettet, og kanskje drev å tullet litt rundt men det kan komme av at jeg ikke var presis nok.
5. Nei, det husker jeg faktisk ikke, men jeg har kommet med mye små tilbakemeldinger.
6. Jeg tror jeg ville gitt råd om at det er viktig at "ryggraden" er bygget skikkelig før man i det hele tatt går frem med å bygge ett prosjekt. Alt må være godt, tydelig definert og testet før selve byggingen.
7. Jeg brukte VS Code editor? Alt i oppgaven er rent fiktive data, jeg har ikke lastet opp noe.
8. 8\. Jeg vet ikke hvor promptene er? Hvordan kan jeg finne de om jeg trenger de?

### 2026-12-14T18:36:27.377Z

Ja gjerne undersøk dette

### 2026-12-14T18:38:22.969Z

JEg har kun arbeidet i G33 olsen, så jeg klarer ikke se for meg at det er noe annet av prompts som kan være en annen plass. Du har kun lov å jobbe der?

### 2026-12-14T18:39:11.904Z

Kontroller det videre, men jeg er ganske så sikker på at bildevedleggene ikke er relevante for deg. Det var noe vi drev med i starten gjennom nedlasting og liknende når jeg trengte litt drahjelp
