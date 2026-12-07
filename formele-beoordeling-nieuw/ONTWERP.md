# Formele beoordeling box 3 — ontwerp en beslisregels

Stand van onderzoek: 21 november 2026; documentsoorten toegevoegd en wetsvalidatie op 7 december 2026. Regelset **2026.12-1**.

## Status: gebouwd, in testfase (nog niet gekoppeld aan de hoofdtool)

- **Testen:** open `formele-beoordeling.html` in de browser en vul een dossier in.
- **Geautomatiseerde tests:** `tests/formele-beoordeling.html` in de browser, of op de opdrachtregel `sh tests/formele-beoordeling-jsc.sh`. Stand: 53 van 53 geslaagd (12 casussen uit de opdracht, casus 2b, 8 grensgevallen, 12 casussen voor documentsoorten en 20 tests voor termijnen, regelbibliotheek en vragenlijst).
- **Hoofdtool:** `index.html` en de bestaande map `formele-beoordeling/` zijn ongewijzigd. De koppeling volgt pas na akkoord (§6.4 en §8, stap 7).
- **Bronnen:** ik bouw met de markering `BRON_NIET_GEVERIFIEERD` waar de letterlijke tekst niet is gelezen. Na eigen controle werk je `status` en `laatst_gecontroleerd` bij in `bronnen/bronnen.js`.

Leeswijzer: §3 en §4 zijn de controleerbare beslisregels; de code volgt ze één op één (regel-ID's zijn gelijk).

## Bronverificatie 23 november 2026

35 van de 37 bronnen zijn letterlijk gelezen: de wetten op wetten.overheid.nl (actuele tekst), de uitspraken via de open data van rechtspraak.nl, en verder Staatscourant, Kamerstukken en belastingdienst.nl. De actuele status per bron staat in `bronnen/bronnen.js`; die gaat voor de tabel in §3.1. Er staan nog twee bronnen open: de motiveringstermijn en het generaal uitstel (alleen in vakliteratuur gevonden) en de BRK (niet onderzocht).

Correcties na verificatie:

| Onderwerp | Was | Is nu |
|---|---|---|
| Goede Vrijdag | Geen feestdag; alleen een signaal | Feestdag voor de Algemene termijnenwet (art. 3 lid 2 Atw) |
| Vijfjaarstermijn als 31 december in het weekend valt | Juridische controle (regel ALG-033) | Geen verlenging: de Atw geldt niet voor termijnen in jaren (art. 4 Atw). ALG-033 is vervallen |
| Grondslag vijfjaarstermijn | Art. 9.6 Wet IB 2001 | Art. 45aa onderdeel a URIB 2001 (BWBR0012031), op grond van art. 9.6 lid 2 Wet IB 2001 |
| Voorlopige aanslag (ALG-002) | Herziening of bezwaar, met juridische controle | Niet voor bezwaar vatbaar (art. 9.5 lid 3); verzoek om herziening; afwijzing bij voor bezwaar vatbare beschikking (lid 2) |
| Art. 45aa onderdeel b voor 2021–2022 (F21-003) | Aanname | Conclusie: MvT par. 3.2 ('geen ander juridisch oordeel dan met het Kerstarrest') en de Belastingdienst (OWR 2021–2024 altijd toegestaan) |
| Massaal bezwaar 2017–2020 | Bezwaren vóór 15-07-2018 | Stcrt. 2022, 4198: tijdige bezwaren tegen aanslagen 2017–2020, ingediend tot en met 3 februari 2022 |
| OWR in de aanslagregeling (ALG-055) | 12 of 26 weken (vakliteratuur) | Uiterste datum staat in de brief; aanslag binnen 24 weken (40 met consulent); belastingrente alleen bij OWR vóór de aanslag (art. 30fe AWR) |
| 2025: OWR na de aanslag (F23-002) | — | Gegevens op aangiftewijze na de aanslag gelden als verzoek om ambtshalve vermindering (art. 9.6 lid 4 Wet IB 2001) |

---

## 1. Kern in vijf punten

1. **De datum 6 juni 2024 is géén formele scheidslijn.** De MvT van de Wet tegenbewijsregeling zegt letterlijk: *"Een nieuwe opsplitsing in doelgroepen … per 6 juni 2024 is dan ook niet aan de orde"* (Kamerstukken 36 706, nr. 3, par. 3.2). Casus 4 en 5 krijgen daarom dezelfde formele uitkomst.
2. **De datum 24 december 2021 is wél een harde scheidslijn voor 2017–2020.** Stond de aanslag toen al onherroepelijk vast? Dan geldt geen rechtsherstel. De HR bevestigde dat op 25 juni 2026 (ECLI:NL:HR:2026:907). Daarna volgde de collectieve afwijzing van massaal bezwaar plus op 17 juli 2026 (Stcrt. 2026, 25867), waartegen geen bezwaar of beroep openstaat. In de praktijk ligt de grens bij een **dagtekening vóór 12 november 2021** zonder tijdig bezwaar. Bij dagtekening 12-11-2021 eindigt de bezwaartermijn precies op 24-12-2021.
3. **De vijfjaarstermijn voor ambtshalve vermindering (art. 9.6 Wet IB 2001) is de spil.** Voor 2017–2020 is die termijn verstreken: de laatste, voor 2020, eindigde op 31-12-2025. Voor 2021 eindigt de termijn op **31 december 2026, dus over 40 dagen.** De tool moet dat als urgent signaleren.
4. **Een OWR is geen zelfstandig rechtsmiddel.** Het formulier is de verplichte vorm om tegenbewijs te leveren (art. 5.25 lid 6 Wet IB 2001; art. 6a Wet rechtsherstel box 3). De formele vraag is altijd: *in welke procedure* wordt de OWR betrokken? Dat kan zijn: de aanslagregeling, bezwaar, beroep of een verzoek om ambtshalve vermindering.
5. **Formele status en materiële berekening blijven gescheiden.** De tool kan altijd rekenen. De formele module bepaalt alleen of en via welke route een uitkomst tot vermindering kan leiden.

---

## 2. Analyse bestaande codebase (fase 1)

| Onderdeel | Wat er is | Gevolg voor de nieuwe module |
|---|---|---|
| [formele-beoordeling/beoordeling.js](../formele-beoordeling/beoordeling.js) (1.207 regels) | Vragenlijst 2017–2020 en de 'modern'-route. Logica en DOM zijn sterk verweven. Uitkomst `TOEGANG_RECHTSHERSTEL` / `GEEN_TOEGANG_RECHTSHERSTEL` / `NADER_ONDERZOEK` via `data-relief-access-status` en het event `box3:relief-access-status`. | Niet hergebruiken als basis. Het **uitvoercontract** (dataset en event) blijft bestaan, zodat de materiële module niet hoeft te veranderen. |
| [formele-beoordeling/beoordeling-2021-2022.js](../formele-beoordeling/beoordeling-2021-2022.js) | Aparte route 2021–2022. | Wordt vervangen door de jaarmappen 2021 en 2022. |
| [formele-beoordeling/snelle-toegang.js](../formele-beoordeling/snelle-toegang.js) | Snelle keuze wel/geen toegang (2017–2020). Gaat vóór de uitgebreide beoordeling. | **Blijft ongewijzigd**, zoals jij hebt aangegeven. |
| 2023–2024 en 2025–2028 in [index.html](../index.html) | Alleen een eerste vraag (panelen 'Overbruggingswet'). | Wordt vervangen door de jaarmappen 2023–2026. |
| Rekenmodules (`berekeningen/`) | Zuiver, zonder DOM. `calculateBox3Year` leest de toegangsstatus. | Blijven ongemoeid. De formele module rekent zelf niets. |
| Tests | Browserpagina [tests/berekeningen.html](../tests/berekeningen.html). Er is geen Node op deze machine. | Formele tests worden net zo opgezet: `tests/formele-beoordeling.html`. |
| Opslag | `sessionStorage` / `localStorage` met versiesleutels. | Nieuwe sleutel `box3-formeel-v2`. |

Wat de formele module van de materiële module nodig heeft: niets. Omgekeerd levert de formele module per jaar een status af, zie §6.4.

---

## 3. Juridische inventarisatie (fase 2)

### 3.1 Bronnen en verificatiestatus

`GEVERIFIEERD` betekent: de tekst of het kernoordeel is in de primaire bron gelezen. `BRON_NIET_GEVERIFIEERD` betekent: de inhoud komt uit secundaire bronnen of het geheugen. Zo'n regel mag **nooit zelfstandig een afwijzing opleveren**; die geeft hooguit `JURIDISCHE_CONTROLE_VEREIST`.

| Bron | Inhoud voor de module | Status |
|---|---|---|
| Art. 6:7 Awb | Bezwaar- en beroepstermijn zes weken | Gangbaar recht; tekst nog niet letterlijk nagelezen → `BRON_NIET_GEVERIFIEERD` (formeel) |
| Art. 22j AWR | Termijn begint de dag na dagtekening, of later als de uitreiking later was | idem |
| Art. 6:9 Awb | Tijdig bij ontvangst binnen de termijn. Bij post: vóór einde termijn verzonden en uiterlijk een week later ontvangen | idem |
| Art. 6:10 / 6:11 Awb | Prematuur bezwaar / verschoonbare termijnoverschrijding | idem |
| Art. 6:5, 6:6, 6:15 Awb | Eisen bezwaarschrift, herstel verzuim, doorzenden | idem |
| Art. 7:10 Awb, art. 25 AWR | Beslistermijn bezwaar. Of art. 25 AWR afwijkt, is **nog niet geverifieerd** | `BRON_NIET_GEVERIFIEERD` |
| Algemene termijnenwet | Termijn eindigt op za/zo/feestdag → volgende werkdag | idem |
| Art. 26–28 AWR | Beroep, hoger beroep, cassatie (zes weken) | idem |
| **Art. 9.6 Wet IB 2001** | Ambtshalve vermindering. Verzoek binnen vijf jaar na afloop van het belastingjaar. Beslissing is een voor bezwaar vatbare beschikking | Kern bevestigd door MvT 36 706 nr. 3 par. 3.2 en art. IV-A (*"voor de aanslagen over het kalenderjaar 2020 verstrijkt deze termijn op 31 december 2025"*). Letterlijke leden nog niet gelezen |
| **Art. 45aa URIB 2001** | Onderdeel a: vijfjaarstermijn. Onderdeel b: geen vermindering bij nieuwe jurisprudentie na onherroepelijk worden | Bevestigd via MvT (vn. 8 en 47), HR 2026:907, Stcrt. 2026, 25867 en Rb. Zeeland-West-Brabant 14-07-2025. Letterlijke tekst niet gelezen |
| **Wet rechtsherstel box 3**, art. 1 lid 2 | Doelgroep: aanslagen die op 24-12-2021 nog niet onherroepelijk vaststonden of nog niet waren vastgesteld | Bevestigd via MvT 36 706 nr. 3 par. 3.2 |
| **Wet tegenbewijsregeling box 3** (Stb. 2025, 195; in werking 19-07-2025, Stb. 2025, 196) | Art. 5.25–5.36 Wet IB (vanaf 2023), art. 6a Wet rechtsherstel box 3 (2017–2022). Formulier verplicht (5.25 lid 6). Aanvullende stukken tot zes weken na indiening (lid 7). Lid 6–7 vervallen als de gegevens met de aangifte worden gevraagd (lid 8) | `GEVERIFIEERD` (Staatsblad gelezen) |
| MvT 36 706 nr. 3 par. 3.2 | Geen nieuwe doelgroepsplitsing per 6 juni 2024. Vijfjaarstermijn zonder uitzonderingen | `GEVERIFIEERD` |
| MvT par. 3.5.4 / 8 | OWR bij onherroepelijke aanslag loopt via een verzoek om ambtshalve vermindering | Alleen via samenvatting gezien → `BRON_NIET_GEVERIFIEERD`. Wel ondersteund door de Belastingdienst-FAQ |
| HR 24-12-2021, ECLI:NL:HR:2021:1963 | Kerstarrest | `GEVERIFIEERD` (algemeen bekend, veel geciteerd) |
| HR 20-05-2022, ECLI:NL:HR:2022:720 | Kerstarrest is nieuwe jurisprudentie, dus geen ambtshalve vermindering bij onherroepelijke aanslag | Inhoud bevestigd via secundaire bronnen |
| HR 6-6-2024, ECLI:NL:HR:2024:704 en 705 (+ 756, 771, 813); 14-6-2024 (855–860); 2-8-2024 (1083–1087); 20-12-2024 (1788, 1878, 1879, 1882) | Werkelijk rendement / tegenbewijs | ECLI's via Taxlive-dossier; 704/705 ook in MvT vn. 4 |
| HR 25-06-2026, ECLI:NL:HR:2026:907 | Niet-bezwaarmakers 2017–2020: geen ambtshalve vermindering | `GEVERIFIEERD` (Stcrt. 2026, 25867 noemt het arrest) |
| Stcrt. 2026, 25867 (17-07-2026) | Collectieve afwijzing massaal bezwaar plus. Geen bezwaar en geen beroep mogelijk | `GEVERIFIEERD` |
| Belastingdienst-FAQ OWR | 2021 en later: geen bezwaar nodig. 2017–2020: alleen bij tijdig bezwaar of verzoek. Grens 12-11-2021. 2025 via de aangifte. Formulier binnen vijf jaar na het jaar | `GEVERIFIEERD` (pagina gelezen) |
| Taxlive / SRA-dossier | Aanslagregeling: OWR binnen 12 weken (26 met adviseur) na uitnodiging. Motiveringsbrief: 12 weken. Generaal uitstel tot 1-10-2026 (alleen 2021+, alleen met adviseur). Belastingrente alleen als de OWR vóór dagtekening van de definitieve aanslag is ontvangen | Secundair → `BRON_NIET_GEVERIFIEERD`, alleen als signaal |
| 2026: tegenbewijs via aangifte IB 2026 | Ligt voor de hand, maar is nergens letterlijk gelezen | `BRON_NIET_GEVERIFIEERD` |

**Voor jou:** kun jij de letterlijke tekst van art. 9.6 Wet IB, art. 45aa URIB en art. 1 Wet rechtsherstel box 3 nalezen? Mijn ophaalpogingen liepen vast op de lengte van de pagina's op wetten.overheid.nl. In de regelbibliotheek komt per bron een veld `laatst_gecontroleerd`, dat jij dan kunt bijwerken.

### 3.2 Termijnen ambtshalve vermindering (berekend, niet hardcoded)

`einde = 31 december van (belastingjaar + 5)`

| Jaar | Uiterste datum | Stand op 21-11-2026 |
|---|---|---|
| 2017 | 31-12-2022 | verstreken |
| 2018 | 31-12-2023 | verstreken |
| 2019 | 31-12-2024 | verstreken |
| 2020 | 31-12-2025 | verstreken |
| 2021 | 31-12-2026 | **loopt nog 40 dagen** |
| 2022 | 31-12-2027 | loopt |
| 2023 | 31-12-2028 | loopt |
| 2024 | 31-12-2029 | loopt |
| 2025 | 31-12-2030 | loopt |
| 2026 | 31-12-2031 | loopt (jaar nog niet afgelopen) |

---

## 4. Beslisregels (het controleerbare overzicht)

Notatie: elke regel krijgt een `rule_id`, voorwaarden, uitkomst en bronnen, zoals in de opdracht. Onbekende feiten (`unknown`) leiden nooit tot 'nee'. Ze leiden tot `AANVULLENDE_INFORMATIE_NODIG`.

### 4.1 Algemene regels (alle jaren)

| ID | Regel | Uitkomst | Bron |
|---|---|---|---|
| ALG-001 | Geen definitieve aanslag opgelegd | `AANSLAGREGELING`. Een OWR of verzoek wordt in de aanslagregeling betrokken | art. 5.25 lid 6–8 Wet IB; FAQ |
| ALG-002 | Alleen een voorlopige aanslag | `AANSLAGREGELING` + `JURIDISCHE_CONTROLE_VEREIST` (route: herziening voorlopige aanslag of bezwaar; exacte grondslag nog te verifiëren) | art. 22j/26 AWR, art. 9.5 Wet IB → **niet geverifieerd** |
| ALG-010 | Einde bezwaartermijn = dagtekening + 1 dag + 6 weken − 1 dag. Valt dat op za/zo/feestdag, dan de eerstvolgende werkdag | berekend gegeven | art. 6:7 Awb, 22j AWR, Atw |
| ALG-011 | Bezwaar ontvangen ≤ einde termijn, of per post verzonden vóór einde en ontvangen ≤ einde + 7 dagen | tijdig | art. 6:9 Awb |
| ALG-012 | Bezwaar te laat + beroep op bijzondere omstandigheden | `JURIDISCHE_CONTROLE_VEREIST` (verschoonbaarheid is een oordeel, geen rekensom) | art. 6:11 Awb |
| ALG-013 | Bezwaar te laat en niet verschoonbaar | Niet-ontvankelijk als bezwaar. **Daarna altijd** toetsen als verzoek om ambtshalve vermindering (ALG-030) | art. 6:11 Awb; art. 9.6 Wet IB |
| ALG-014 | Stuk met andere titel ('herziening', 'OWR', brief) richt zich binnen de termijn tegen de aanslag | Kwalificeren naar inhoud, dus als bezwaar. Toets 6:5 en zo nodig herstel (6:6) | art. 6:5/6:6 Awb |
| ALG-015 | Stuk naar het verkeerde bestuursorgaan | Doorzenden; ontvangstdatum telt | art. 6:15 Awb |
| ALG-020 | Bezwaar loopt, nog geen uitspraak | `BEZWAAR_IN_BEHANDELING`. Een OWR wordt in het bezwaar betrokken | art. 7:11 Awb |
| ALG-021 | Beroep / hoger beroep / cassatie loopt | `BEROEP_IN_BEHANDELING`. Een OWR loopt via de procedure (niet zelfstandig) | art. 26–28 AWR |
| ALG-022 | Onherroepelijk = einde bezwaartermijn zonder bezwaar, of einde beroepstermijn na uitspraak op bezwaar, of einde van de laatste rechtsmiddeltermijn | berekend; handmatig te corrigeren **met verplichte motivering** | Awb/AWR |
| ALG-030 | Aanslag onherroepelijk, verzoek (of OWR) ontvangen ≤ 31-12-(jaar+5) | `AMBTSHALVE_BEOORDELING`. Toets daarna 45aa onderdeel b per jaarblok | art. 9.6 Wet IB; 45aa URIB |
| ALG-031 | Verzoek ontvangen na 31-12-(jaar+5) | `VERMINDERING_FORMEEL_NIET_MOGELIJK`. Termijnoverschrijding is een **afwijzingsgrond, geen niet-ontvankelijkheid**. Geen uitzonderingen | art. 9.6 Wet IB; MvT 36 706 nr. 3 par. 3.2; Hof Amsterdam (box 3, 2016) |
| ALG-032 | Termijn AV eindigt binnen 60 dagen | signaal **URGENT** | — |
| ALG-040 | Kerngegeven ontbreekt (dagtekening, ontvangstdatum, bezwaar ja/nee) | `AANVULLENDE_INFORMATIE_NODIG`. Geen eindconclusie, wel de routes die al vaststaan | opdracht §13 |

### 4.2 Blok 2017–2020 (oorspronkelijk stelsel, Wet rechtsherstel box 3)

| ID | Situatie | Uitkomst |
|---|---|---|
| F17-001 | **A.** Aanslag stond op 24-12-2021 onherroepelijk vast (geen tijdig bezwaar; in de praktijk dagtekening ≤ 11-11-2021) | `VERMINDERING_FORMEEL_NIET_MOGELIJK` op box 3-grond. Geen rechtsherstel, geen tegenbewijs. Massaal bezwaar plus is collectief afgewezen zonder rechtsmiddel. Ook de AV-termijn is verstreken. *Bron: HR 2026:907; HR 2022:720; Stcrt. 2026, 25867; 45aa-b URIB.* Toegangsstatus: `GEEN_TOEGANG_RECHTSHERSTEL` |
| F17-002 | **B.** Aanslag op 24-12-2021 nog niet onherroepelijk (termijn liep nog, of dagtekening ≥ 12-11-2021) of nog niet opgelegd | Valt in de doelgroep van de Wet rechtsherstel. Toegangsstatus: `TOEGANG_RECHTSHERSTEL`. Tegenbewijs alleen als er een tijdig bezwaar of tijdig AV-verzoek ligt (F17-010) |
| F17-003 | **C.** Bezwaarprocedure liep op 24-12-2021 | als B; procedurestatus volgens ALG-020 |
| F17-004 | **D.** Beroepsprocedure liep op 24-12-2021 | als B; procedurestatus volgens ALG-021 |
| F17-005 | **E.** Massaal bezwaar (bezwaar vóór 15-07-2018, collectieve uitspraak 4-2-2022) | als B; forfaitaire spaarvariant automatisch toegepast. Of het bezwaar binnen het massaal bezwaar viel, is een feitvraag |
| F17-010 | **F.** OWR of verzoek ontvangen in 2026 | Alleen bruikbaar als motivering van een **al tijdig ingediend** bezwaar of AV-verzoek (uiterlijk 31-12-(jaar+5), dus allemaal vóór 2026). Geen eerder tijdig stuk → `VERMINDERING_FORMEEL_NIET_MOGELIJK` (ALG-031). Wel eerder tijdig stuk → `AMBTSHALVE_BEOORDELING` of `BEZWAAR_IN_BEHANDELING` + signaal: motiveringstermijn 12 weken, voor 2017–2020 **geen** generaal uitstel |
| F17-011 | Bezwaar te laat, beroep op 6:11 | `JURIDISCHE_CONTROLE_VEREIST`. Bij verschoonbaarheid was de aanslag niet onherroepelijk, dus als B |

### 4.3 Blok 2021–2022 (Wet rechtsherstel box 3 + tegenbewijs)

| ID | Situatie | Uitkomst |
|---|---|---|
| F21-001 | Aanslag nog niet definitief | `AANSLAGREGELING`. OWR na uitnodiging (signaal: 12 weken, 26 met adviseur; secundaire bron) |
| F21-002 | Definitief, bezwaartermijn loopt | `BEZWAAR_MOGELIJK`. Een OWR binnen de termijn kwalificeren naar inhoud (ALG-014) |
| F21-003 | Bezwaar loopt | `BEZWAAR_IN_BEHANDELING` |
| F21-004/005 | Onherroepelijk vóór of na 6-6-2024 | **Geen verschil.** Beide via ALG-030. *Bron: MvT 36 706 nr. 3 par. 3.2.* Bezwaar was niet nodig (FAQ) |
| F21-006 | AV-verzoek/OWR binnen de termijn | `AMBTSHALVE_BEOORDELING` + `MATERIELE_BEOORDELING_MOGELIJK`. 45aa-b blokkeert niet: de wetgever en de Belastingdienst bieden rechtsherstel aan alle belastingplichtigen voor 2021+. *De juiste juridische constructie (MvT par. 3.5.4) staat op `BRON_NIET_GEVERIFIEERD`; dit wordt als aanname in het rapport getoond* |
| F21-007 | Buiten de termijn | `VERMINDERING_FORMEEL_NIET_MOGELIJK` (ALG-031) |
| F21-008 | OWR zonder eerder bezwaar | Kwalificeren: binnen de bezwaartermijn → bezwaar; daarna → AV-verzoek |
| F21-009 | Alleen 2021: aanslag al vóór 24-12-2021 onherroepelijk (zeer uitzonderlijk) | `JURIDISCHE_CONTROLE_VEREIST` (dan geldt F17-001-logica mogelijk ook voor 2021) |

### 4.4 Blok 2023–2025 (Overbruggingswet + art. 5.25 e.v. Wet IB)

| ID | Situatie | Uitkomst |
|---|---|---|
| F23-001 | Nog geen definitieve aanslag | `AANSLAGREGELING`. 2023–2024: OWR-formulier. **2025: geen apart formulier, werkelijk rendement in de aangifte** (5.25 lid 8) |
| F23-002..004 | Bezwaartermijn loopt / bezwaar loopt / beroep loopt | ALG-020/021 |
| F23-005 | Onherroepelijk, verzoek/OWR binnen de termijn | `AMBTSHALVE_BEOORDELING` + `MATERIELE_BEOORDELING_MOGELIJK` |
| F23-006 | OWR na onherroepelijkheid | geen bijzondere regel gevonden → ALG-030. Geen bijzondere regel gevonden is iets anders dan 'die bestaat niet', dus toon het als aanname |
| F23-007 | Belastingrente | signaal: alleen recht als de OWR vóór de dagtekening van de definitieve aanslag is ontvangen (secundair, `BRON_NIET_GEVERIFIEERD`) |

### 4.5 Blok 2026

| ID | Situatie | Uitkomst |
|---|---|---|
| F26-001 | Vóór 1-1-2027 bestaat geen definitieve aanslag 2026 | `AANSLAGREGELING`. Alleen een voorlopige aanslag (ALG-002) |
| F26-002 | Tegenbewijs | via de aangifte IB 2026 (in 2027); `BRON_NIET_GEVERIFIEERD` |
| F26-003 | Na de definitieve aanslag | dezelfde regels als blok 2023–2025, termijn 31-12-2031 |

### 4.6 OWR-beoordeling (vier afzonderlijke vragen)

| Vraag | Beoordeling |
|---|---|
| A. Mag een OWR worden ingediend? | 2017–2020: alleen bij een tijdig bezwaar of tijdig AV-verzoek en een aanslag die niet onherroepelijk was op 24-12-2021. 2021–2024: ja (formulier). 2025–2026: via de aangifte. Na de aanslag via bezwaar of AV |
| B. In welke procedure valt de OWR? | Aanslagregeling / bezwaar / beroep / AV-verzoek / geen (afgeleid uit de procedurestatus) |
| C. Kan de aanslag op basis daarvan worden verminderd? | Alleen als B een open procedure oplevert **en** de materiële toets lager uitkomt. Formeel: ja / nee / onzeker |
| D. Aanvullende formele voorwaarden | Formulier verplicht (5.25 lid 6), stukken binnen zes weken (lid 7), motiveringstermijn 12 weken, generaal uitstel (alleen 2021+ met adviseur, tot 1-10-2026), partners afzonderlijk |

### 4.7 Documentsoort en ontvangst (december 2026)

De vragenlijst begint na de dossiergegevens met **Documentsoort** en daarna de ontvangst: ontvangstdatum, kanaal, verzenddatum (alleen bij post of overig kanaal), aantoonbaarheid van de verzenddatum, eerder elders ingediend en aanvulling op een eerdere procedure. De oude vraag 'Wat is (nu) ontvangen?' is vervallen; oude dossiers met `stuk` worden omgezet.

Tijdigheid ten opzichte van een termijneinde (`tijdigheid` in `kern/feiten.js`): ontvangen binnen de termijn is tijdig. Daarna alleen bij verzending per post, verzonden vóór het einde en uiterlijk een week later ontvangen (art. 6:9 lid 2 Awb). Bij digitale of persoonlijke ontvangst wordt geen verzenddatum gevraagd.

| Documentsoort | Ontvangstdatum relevant voor | Regel |
|---|---|---|
| Bezwaarschrift | Zeswekentermijn en termijnoverschrijding. Het document is zelf het bezwaar en loopt via ALG-011 tot en met ALG-013 | ALG-011/012/013, DOC-013/014 |
| Pro-formabezwaar | Tijdigheid van het bezwaar; daarna hersteltermijn voor de gronden | DOC-015 |
| Verzoek ambtshalve vermindering | Vijfjaarstermijn | ALG-030/031 |
| OWR | Bestaande procedure en termijn | bestaande regels, ALG-055 |
| Aangifte / gewijzigde aangifte | Na de definitieve aanslag: kwalificatie als bezwaar of ambtshalve verzoek (art. 9.6 lid 4 Wet IB) | DOC-061, ALG-014 |
| Verzoek herziening voorlopige aanslag | Redelijke beslistermijn, uiterlijk acht weken na ontvangst (art. 4:13 Awb; art. 9.5 Wet IB kent geen termijn voor het verzoek zelf); na een definitieve aanslag kwalificatie | DOC-060, DOC-061 |
| Aanvullende motivering | Gestelde hersteltermijn (art. 6:6 Awb) | DOC-020/021 |
| Aanvullende bewijsstukken | Gestelde reactietermijn | DOC-020/021 |
| Ingebrekestelling | Beslistermijn verstreken? Eerste dwangsomdag = ontvangst + 14 dagen (art. 4:17 lid 3 Awb); indicatieve beslistermijn bezwaar volgens art. 7:10 Awb; bij massaal bezwaar geen dwangsomberekening (art. 25c lid 4 AWR) | DOC-030/031/032 |
| Intrekking | Stand van de procedure op de ontvangstdatum; ontvangstdatum = datum van intrekking | DOC-050 |
| Beroepschrift | Beroepstermijn en doorzending naar de rechtbank (art. 6:15 Awb) | DOC-040 |
| Algemene brief | Kwalificatie naar inhoud | ALG-014 |
| Overig | Geen automatische toets: juridische controle | DOC-080 |

Eerder elders ingediend: bij een bezwaar- of beroepschrift telt de ontvangst bij de onbevoegde instantie (art. 6:15 Awb, DOC-011); bij andere soorten alleen een signaal (DOC-012). Een niet aantoonbare verzenddatum of verzending via een overig kanaal leidt tot `JURIDISCHE_CONTROLE_VEREIST` (DOC-013, DOC-014).

**Uitzonderingen en voorlopig termijnoordeel.** De zevendagenregel (art. 6:9 lid 2 Awb) wordt alleen automatisch toegepast op bezwaar- en beroepschriften. Bij een door de inspecteur gestelde termijn leidt een eerdere verzenddatum tot 'verzenddatum onderzoeken' (DOC-016). Een document dat na de vijfjaarsgrens binnenkomt, wordt niet uitsluitend op de ontvangstdatum afgewezen als het een (mogelijke) aanvulling is, vóór de grens is verzonden of eerder elders is ingediend: dan volgt `JURIDISCHE_CONTROLE_VEREIST` (DOC-100) in plaats van ALG-031. Op de achtergrond berekent de tool één voorlopig termijnoordeel (`termijnoordeel` in `kern/feiten.js`), compact getoond onder de ontvangstdatum en in het dossieroverzicht: binnen grens, buiten grens (uitzonderingen onderzoeken), eerdere indiening / verzenddatum / doorzendplicht onderzoeken, ontvangstdatum onbekend, onvoldoende gegevens of niet van toepassing, plus urgentie binnen 60 dagen. De volledige termijnberekening (bezwaar, beroep) volgt pas zodra dagtekening en procedurehistorie bekend zijn.

**Wetsvalidatie 7 december 2026.** Letterlijk gelezen in de geconsolideerde teksten van de officiële repository (repository.officiele-overheidspublicaties.nl; Awb versie 10-11-2026, AWR 01-10-2026, Wet IB 2001 21-02-2026, URIB 2001 17-01-2026, Atw 10-10-2010): Awb 4:13, 4:17, 6:6, 6:7, 6:8, 6:9, 6:11, 6:15, 6:21, 7:10, 7:14; AWR 22j, 25c, 25d; Wet IB 9.5, 9.6; URIB 45aa; Atw 1, 3, 4. Correcties:

| Onderwerp | Was | Is nu |
|---|---|---|
| Beslistermijn herzieningsverzoek voorlopige aanslag (ALG-002, DOC-060) | Zes weken na ontvangst (art. 9.5 lid 4) | Lid 4 gaat over het **bezwaar tegen de afwijzing**. Voor het verzoek zelf: redelijke termijn, uiterlijk acht weken (art. 4:13 Awb) |
| Dwangsom (DOC-030) | Beslissen uiterlijk ontvangst + 14, met Atw | Eerste dwangsomdag = ontvangst + 14 (art. 4:17 lid 3), dus beslissen uiterlijk ontvangst + 13; geen Atw. Uitzonderingen lid 5 genoemd |
| Ingebrekestelling vóór einde beslistermijn (DOC-031) | Stellig: geen dwangsom | Juridische controle |
| Massaal bezwaar (nieuw DOC-032) | — | Beslistermijn opgeschort en afdeling 7.2 Awb niet van toepassing (art. 25c lid 4 AWR): geen dwangsomberekening |
| Art. 6:15 Awb (DOC-011) | — | Toegevoegd: 'behoudens kennelijk onredelijk gebruik van procesrecht' (lid 3) |

Bevestigd zonder wijziging: zevendagenregel alleen voor bezwaar- en beroepschriften (6:9 lid 2); 6:11; 6:15 lid 3; Atw niet voor termijnen in jaren of van meer dan twaalf weken (art. 4); vijfjaarstermijn 45aa onderdeel a; 9.6 lid 4 (gegevens op aangiftewijze = verzoek). Interpretatie om te toetsen aan de interne werkinstructie: 'de dag waarop twee weken zijn verstreken na de dag van ontvangst' is gelezen als ontvangst + 14 dagen.

#### Eerder verzoek en eerdere procedure (december 2026, regelset 2026.12-2)

Onderdeel van vraag 2 (ontvangstdatum en termijnsignalering). Een OWR, verzoek om ambtshalve vermindering, aanvulling of brief die **na de reguliere vijfjaarsgrens** is ontvangen, wordt niet alleen op die grens getoetst. Eerst worden de juridische status van een eerder verzoek en de bedoeling van het nieuwe document vastgesteld (`bepaalEerder` in kern/feiten.js, regels in regels/eerdere-procedure.js). Daarmee worden twee kortsluitingen voorkomen:

- eerder tijdig verzoek ⇒ nieuw document automatisch tijdig;
- eerder verzoek afgehandeld ⇒ nieuw document automatisch te laat.

Vragen A–H (alleen getoond als ze relevant zijn, altijd met 'Onbekend'): eerder verzoek; ontvangstdatum daarvan (vergeleken met de grens); status; dagtekening beschikking; latere bekendmaking; bezwaar tegen de beschikking (met uitspraak, gerechtelijke procedure en beroepstermijn); bedoeling van het nieuwe document; uitnodiging om werkelijk rendement door te geven (brief, reactiedatum, uitstel, grondslag). Zonder nieuw document na de grens staat de vraag naar een eerder verzoek op de oude plaats, na aanslag en bezwaar.

| Situatie | Voorlopige conclusie | Regel |
|---|---|---|
| Eerder tijdig verzoek nog in behandeling | Mogelijke aanvulling op bestaand verzoek | EP-001 |
| Afgewezen of gedeeltelijk toegewezen; document betwist beschikking binnen bezwaartermijn | Mogelijk tijdig bezwaar tegen beschikking | EP-010 |
| Idem, na de bezwaartermijn | Postverzending (6:9), verschoonbaarheid (6:11) en indiening elders (6:15) onderzoeken; geen niet-ontvankelijkheid | EP-011 |
| Binnen de bezwaartermijn ontvangen, bedoeling niet 'bezwaar' | Kwalificatie naar inhoud onderzoeken (6:5 / 4:6) | EP-012 |
| Bezwaar tegen beschikking loopt | Mogelijke aanvulling op bestaand bezwaar | EP-020 |
| Gerechtelijke procedure loopt | Samenhang met gerechtelijke procedure onderzoeken | EP-021 |
| Uitspraak op bezwaar, beroepstermijn loopt | Mogelijk beroepschrift; doorzending onderzoeken | EP-022 |
| Procedure definitief afgesloten | Mogelijk nieuw of herhaald verzoek buiten de grens; uitzonderingen onderzoeken | EP-030 |
| Eerder verzoek zelf na de grens | Brengt het document niet binnen de termijn | EP-031 |
| Volledig toegewezen | Onderzoeken welk aanvullend verzoek of geschil bestaat | EP-040 |
| Ingetrokken | Rechtsgevolgen intrekking en nieuwe rechtsingang onderzoeken | EP-041 |
| Onvoldoende informatie | Geen definitief oordeel; aanvullende dossiercontrole | EP-050 |
| Uitnodiging OWR aanwezig | Bijzondere box 3-route onderzoeken — **vaktechnische validatie vereist** | EP-060 |

Termijnberekening bezwaar tegen de beschikking: zes weken (art. 6:7 Awb), aanvang de dag na dagtekening van de beschikking, of na de latere bekendmaking (art. 22j onderdeel a AWR, letterlijk gelezen 07-12-2026), verlengd volgens de Algemene termijnenwet; zevendagenregel bij post (6:9 lid 2); eerdere indiening elders (6:15). Beroepstermijn na uitspraak: art. 6:7 Awb en art. 26c AWR. De vijfjaarstermijn (art. 45aa onderdeel a URIB) blijft hiervan gescheiden.

Algemeen in deze fase: de motor geeft **nooit een definitieve afwijzing of niet-ontvankelijkverklaring**. Elke uitkomst 'vermindering formeel niet mogelijk' of 'niet-ontvankelijk' krijgt de markering *Voorlopig oordeel*. Kanaal 'Onbekend' is toegevoegd (vraag 2.2).

Nog vaktechnisch te valideren: de behandelroute na een uitnodiging (EP-060); de rechtsgevolgen van intrekking van een verzoek voor de termijn (EP-041); of een eerder tijdig verzoek dat nog loopt een na de grens ontvangen aanvulling volledig dekt (EP-001).

### 4.7a Vraag 3 — aanslagstatus en aanslaggegevens (december 2026, regelset 2026.12-3)

Doel: vaststellen welke aanslagen en beschikkingen er voor het jaar zijn, tegen welk besluit het document mogelijk is gericht en welke formele termijnen relevant zijn. **Alleen feiten en voorlopige signaleringen**, geen definitief juridisch oordeel.

**Vraag 3** ("Wat is de huidige aanslagstatus?") heeft zeven opties. De vraag-id blijft `aanslag`. De indeling voor de bestaande regels (`a.aanslag`) is:

| Status | `a.aanslag` | Vervolgvragen |
|---|---|---|
| Nog geen aangifte ingediend | geen (definitief bij een ambtshalve aanslag) | uitgenodigd, ambtshalve aanslag, aangiftetermijn verstreken, uitstel |
| Aangifte ingediend, nog geen aanslag | geen | ontvangstdatum aangifte (niet gevraagd als het document de aangifte zelf is), gewijzigde aangifte, in behandeling |
| Alleen voorlopige aanslag | voorlopig | dagtekening, eerder herzien, herzieningsverzoek, beslist, inmiddels definitief |
| Definitieve aanslag | definitief | dagtekening, bekendmaking (bestaande vragen), eerder bezwaar (bestaande vraag), aanslag verminderd (ja → vervolgvragen 3.6), andere besluiten |
| Navorderingsaanslag | definitief (oorspronkelijke aanslag) | dagtekening oorspronkelijke aanslag, dagtekening, bekendmaking, meerdere, box 3 en bezwaar van de navordering |
| Aanslag reeds verminderd | definitief (oorspronkelijke aanslag) | dagtekening verminderingsbeschikking, aanleiding (7 opties), omvang, geschil, afzonderlijke beschikking |
| Onbekend | onbekend | geen; "Onvoldoende gegevens … Aanvullend dossieronderzoek noodzakelijk." |

De oude waarde `geen` (uit eerdere dossiers) wordt in de logica nog als "geen aanslag" gelezen, maar de vragenlijst vraagt de status opnieuw (`vervallen`). Een eerder verzoek om ambtshalve vermindering wordt niet opnieuw gevraagd: die vraag staat al bij vraag 2 of na aanslag en bezwaar.

**Besluitenregister** (kern/besluiten.js). Ieder besluit is een afzonderlijk object met id, jaar, soort, kenmerk, dagtekening, bekendmaking, ontvangst van een eerder rechtsmiddel, procedurestatus, relatie en voor bezwaar vatbaar (ja/nee/onbekend/nader). Daarbij komen berekend de termijn en uiterste datum. Er zijn twee herkomsten:
- `vraag`: afgeleid uit vraag 2 en 3 (oorspronkelijke aanslag, voorlopige aanslag, navordering, vermindering, beschikking op een eerder verzoek, uitspraak op bezwaar). Wijzigen gaat via de vragen.
- `register`: met 'Besluit toevoegen' (`feiten.besluiten`); te wijzigen en te verwijderen.

Een geregistreerd besluit van een ander jaar, met onmogelijke datums of met een dubbele registratie wordt gesignaleerd (AS-080) en telt niet mee.

**Termijn per besluit.** Bezwaartermijn: zes weken vanaf de dag na dagtekening of latere bekendmaking (art. 22j AWR, art. 6:7 Awb), verlengd met de Algemene termijnenwet. Beroepstermijn na een uitspraak op bezwaar: art. 26c AWR. Een termijn wordt alleen toegepast als het besluit voor bezwaar vatbaar is (standaard per soort, overschrijfbaar). Een voorlopige aanslag krijgt geen bezwaartermijn (herzieningsroute, art. 9.5 Wet IB). Een verminderingsbeschikking en een rechtsherstelbeschikking zijn standaard "nader te beoordelen" en krijgen dan geen termijn. De tijdigheid van het document gebruikt dezelfde functie als vraag 2 (`tijdigheid`: zevendagenregel, kanaal, indiening elders).

**Signalering per besluit** (kleur en code):

| Kleur | Code | Betekenis |
|---|---|---|
| groen | BINNEN, BINNEN_POST, LOOPT, BINNEN_ANDER_BESLUIT | binnen de reguliere termijn (bij post: indien terpostbezorging en verzenddatum vaststaan) |
| oranje | VERSTREKEN | termijn verstreken; tijdigheid/verschoonbaarheid; binnen de vijfjaarsgrens: ambtshalve route; daarna: eerdere procedures en uitzonderingen |
| geel | GEGEVENS, NADER, LOPEND, VOOR_DAGTEKENING | gegevens ontbreken, vatbaarheid nader te beoordelen, lopend bezwaar/beroep, document vóór de dagtekening |
| grijs | NIET_VATBAAR, VERSTREKEN_ANDER_BESLUIT, VERSTREKEN_GEEN_DOCUMENT, ONVERENIGBAAR | niet van toepassing of onbekend |

**Tegen welk besluit?** Bij twee of meer relevante besluiten en een document dat zich tegen een besluit kan richten (bezwaarschrift, OWR, verzoek, brief) volgt de vraag `doelBesluit`. Opties: ieder besluit, meerdere besluiten, geen specifiek besluit, onduidelijk. Na de vijfjaarsgrens telt de beschikking op een eerder verzoek niet mee, omdat vraag 2.G (bedoeling) dat al vaststelt. Kiest de behandelaar een ander besluit dan de oorspronkelijke aanslag, dan wordt het document niet als bezwaar tegen die aanslag gelezen (AS-045, `sluitUit` van de regels over de oorspronkelijke aanslag). Een keuze voor een verwijderd besluit vervalt bij het opschonen.

**Regels** (regels/aanslagstatus.js):

| Regel | Situatie | Voorlopige signalering | Markering |
|---|---|---|---|
| AS-001 | Geen aangifte, geen aanslag | Behandeling binnen aangifte- of aanslagregeling onderzoeken | — |
| AS-002 | Geen aangifte, wel ambtshalve aanslag | Als definitieve aanslag geregistreerd; bezwaarroute onderzoeken | — |
| AS-010 | Aangifte, geen aanslag | Mogelijke verwerking binnen aanslagregeling | — |
| AS-020 | Alleen voorlopige aanslag | Herzieningsroute onderzoeken; geen bezwaarprocedure definitieve aanslag | — |
| AS-021 | Voorlopig, maar inmiddels definitief | Status controleren | juridische controle |
| AS-031 | Besluit: binnen termijn | Mogelijke bezwaarroute (navordering: tegen navorderingsaanslag) | — |
| AS-032 | Besluit: termijn verstreken | Tijdigheid en verschoonbaarheid; ambtshalve route of eerdere procedures | — |
| AS-033 | Besluit: termijn niet vast te stellen | Geen definitieve termijnberekening | vaktechnisch bij nader |
| AS-034 | Lopend bezwaar of beroep | Mogelijke aanvulling op bestaand bezwaar | — |
| AS-040 | Navorderingsaanslag | Termijnen afzonderlijk; geen heropening oorspronkelijke termijn | — |
| AS-041 | Navordering zonder box 3 | Reikwijdte bezwaar onderzoeken | juridische controle, vaktechnisch |
| AS-042 | Meerdere navorderingen | Iedere aanslag afzonderlijk registreren | ontbrekend zolang niet geregistreerd |
| AS-045 | Document tegen ander besluit | Route via afzonderlijk besluit | voorlopig |
| AS-050 | Aanslag verminderd | Grondslag en rechtsmiddelen onderzoeken; geen heropening | voorlopig (+ vaktechnisch bij rechtsherstel/tegenbewijs) |
| AS-051 | Volledig toegewezen verzoek, later OWR | Bijzondere box 3-route en bedoeling onderzoeken | voorlopig, vaktechnisch |
| AS-060 | Status onbekend | Aanvullend dossieronderzoek | aanvullende informatie, voorlopig |
| AS-070 | Meerdere besluiten | Vaststellen tegen welk besluit; bij onduidelijk/meerdere/geen: nadere kwalificatie | juridische controle, voorlopig |
| AS-080 | Onverenigbare of dubbele besluitgegevens | Signaal; telt niet mee | — |

**Gevalideerd aan de wettekst (07-12-2026).** Gelezen in de geconsolideerde teksten uit de repository officiële overheidspublicaties: AWR per 01-10-2026, Awb per 10-11-2026, Wet IB 2001 per 21-02-2026, Wet rechtsherstel box 3 per 19-07-2025 en het Besluit rechtsherstel box 3 (versie 01-07-2022).
- **Verminderingsbeschikking.** Art. 9.6 lid 5 Wet IB geeft alleen een voor bezwaar vatbare beschikking als een verzoek geheel of gedeeltelijk wordt afgewezen. Daaruit volgt:
  - gedeeltelijk toegewezen: bezwaar, zes weken;
  - volledig toegewezen of zonder verzoek: geen voor bezwaar vatbare beschikking;
  - vermindering bij uitspraak op bezwaar: beroep (art. 26 en 26c AWR).
  Een uitdrukkelijk antwoord van de behandelaar gaat voor.
- **Box 3-rechtsherstel.** De Wet rechtsherstel box 3 bevat geen eigen bezwaar- of termijnbepalingen. Volgens het Besluit rechtsherstel box 3 (doelgroep 1 en 2) is het besluit tot vermindering of tot het niet bieden van rechtsherstel niet voor bezwaar vatbaar; de route is een verzoek om ambtshalve vermindering, met bezwaar tegen de afwijzing daarvan.
- **Afwijzing van een herzieningsverzoek** (nieuwe besluitsoort). Art. 9.5 lid 2 Wet IB: bezwaar kan tot en met de dagtekening van de aanslag waarmee de voorlopige aanslag wordt verrekend. Dus geen zeswekentermijn, en de Algemene termijnenwet is niet toegepast. Art. 9.5 lid 3 bevestigt dat een voorlopige aanslag niet voor bezwaar vatbaar is.
- **Art. 22j AWR** (aanslagbiljet, ook een navorderingsaanslag) en **art. 26 lid 1 AWR** (beroep alleen tegen een aanslag of een voor bezwaar vatbare beschikking) bevestigen de afzonderlijke termijnen per aanslag en beschikking.

**Nog vaktechnisch te valideren:**
- reikwijdte van een bezwaar tegen een navorderingsaanslag zonder box 3-correctie (AS-041; volgt niet uit de wettekst, maar uit jurisprudentie);
- route na een volledig toegewezen verzoek gevolgd door een OWR (AS-051; uitvoeringsbeleid);
- vermindering na tegenbewijs en na uitvoering van een rechterlijke uitspraak (blijft "nader te beoordelen");
- of het Besluit rechtsherstel box 3 na 01-07-2022 is gewijzigd of aangevuld.

### 4.7b Snelle route, stap 1 — gunstige uitzonderingen alleen vragen als dat nodig is (december 2026, testfase)

**Doel.** Minder vragen zonder verlies van zorgvuldigheid. Drie vragen gaan over een *gunstige* uitzondering: ze kunnen een stuk alleen tijdiger maken, nooit te laat:

| Vraag | Uitzondering | Sleutel |
|---|---|---|
| Kanaal (met verzenddatum) | Terpostbezorging, art. 6:9 lid 2 Awb | `kanaal` |
| Eerder elders ingediend (met datum) | Doorzending, art. 6:15 Awb | `elders` |
| Later bekendgemaakt (met datum) | Latere aanvang termijn, art. 22j AWR | `bekendmaking` |

**Werking (ui/vragen.js).**
- Een vraag met `uitstelbaar` houdt de vragenlijst niet op. Ze staat als grijze regel in de lijst ("wordt alleen gevraagd als de uitkomst ervan afhangt").
- Zijn alle andere verplichte vragen beantwoord, dan wordt de vraag alsnog gesteld, tenzij `a.snelleRoute[sleutel]` vaststelt dat het antwoord de uitkomst niet kan wijzigen. In dat geval is ze *overgeslagen*: "Niet nodig voor de uitkomst", met de reden en een knop "Toch invullen".
- Een vraag met `naUitzonderingen` (nu: bijzondere omstandigheden, art. 6:11 Awb) komt pas nadat de uitgestelde vragen zijn afgehandeld. Zo wordt verschoonbaarheid nooit gevraagd voordat de gunstige uitzonderingen zijn vastgesteld.
- "Alle vragen tonen" zet de snelle route uit. Dit is een schermkeuze, geen feit, en wordt teruggezet bij een nieuw dossier.
- Een beantwoorde vraag wordt nooit overgeslagen.
- Het rapport (onderdeel 11) vermeldt elke overgeslagen vraag met de reden.

**Beslisregel (kern/feiten.js, `bepaalSnelleRoute`).** De regel is bewust ruim afgebakend: bij twijfel wordt de vraag gesteld.

Nooit overslaan bij:
- geen document of geen ontvangstdatum;
- een document na de reguliere vijfjaarsgrens;
- een eerdere procedure (`eerder.context`);
- meer dan één meetellend besluit;
- een document gericht tegen een ander besluit.

Wel overslaan bij:
- **Tijdig bezwaar.** Een bezwaarschrift, of een stuk dat naar inhoud bezwaar is, tegen de definitieve aanslag, ontvangen tussen dagtekening en einde bezwaartermijn (dus niet voorbarig en niet via de postregel) → kanaal en, alleen bij een bezwaarschrift, elders. Latere bekendmaking alleen als het kerstarrest geen rol speelt (jaar ≥ 2022 of dagtekening na 24-12-2021); een latere bekendmaking verschuift ook de stand op 24-12-2021.
- **Tijdig beroepschrift** (ontvangen binnen de beroepstermijn) → kanaal en elders.
- **Tijdige aanvulling** binnen de gestelde termijn → kanaal.

Uitdrukkelijk niet overgeslagen:
- Elders bij een ander stuk dan bezwaar of beroep. DOC-012 signaleert dat.
- Kanaal bij een verzoek om ambtshalve vermindering na de bezwaartermijn. Verzending per post vóór het einde van die termijn kan het stuk dan alsnog tot een tijdig bezwaar maken (art. 6:9 lid 2 Awb). Dit kwam uit de gevoeligheidstoets.

**Bewijs (tests/formele-beoordeling.js).** Een gevoeligheidstoets vult voor iedere overgeslagen vraag alle soorten antwoorden in en eist dat de uitkomst gelijk blijft. Onder "uitkomst" valt: assen, markeringen, definitief, toegepaste regels, termijnoordeel, route eerdere procedure, besluitsignalen, bezwaar tijdig/ontvankelijk/voorbarig, onherroepelijkheid, stand kerstarrest en vijfjaarstoets. DOC-011 (informatieve stap) telt niet mee.

**Bekende randgevallen (buiten de toets gelaten, voor vaktechnische validatie).**
1. *Eerder elders ingediend vóór de dagtekening.* De tool neemt de eerdere datum als indieningsdatum en leest het stuk dan als voorbarig (art. 6:10 Awb). Overslaan geeft hier de gunstiger uitkomst. Vraag: dient art. 6:15 lid 3 Awb alleen de tijdigheid (dan is overslaan juist), of moet de vraag in dit geval toch worden gesteld?
2. *"Ja, datum onbekend"* bij elders of bekendmaking geeft een markering "aanvullende informatie nodig", ook als het stuk al op de eigen ontvangstdatum tijdig is. Dat is voorzichtigheid van de bestaande logica, geen gevolg van het overslaan. Mogelijke verbetering: het ontbreken van die datum alleen melden als het stuk anders te laat is.

**Nog vaktechnisch te valideren (eigen redenering, niet aan wettekst of bron getoetst).**
3. *Redenteksten op het scherm en in het rapport* (`SNELLE_REDEN` in ui/vragen.js), met name "een latere bekendmaking verlengt de termijn alleen". Dit is een lezing van art. 22j AWR in samenhang met art. 6:10 Awb; niet afzonderlijk geverifieerd.
4. *Kerstarrest-voorwaarde.* De aanname dat een latere bekendmaking de stand op 24-12-2021 kan wijzigen, en daarom alleen wordt overgeslagen bij jaar ≥ 2022 of dagtekening na 24-12-2021, is eigen redenering (voorzichtig gekozen), niet vaktechnisch gevalideerd.
5. *Verzenddatum na de ontvangstdatum* is in de toets als onmogelijke invoer buiten beschouwing gelaten. Eigen oordeel; de tool zelf valideert dit niet als fout.

Stap 2 (een algemene gevoeligheidstoets als functie van de tool zelf) is nog niet gebouwd.

### 4.8 Verwachte uitkomst testcasussen

| # | Casus | Verwachte uitkomst |
|---|---|---|
| 1 | 2018, aanslag 2019, geen bezwaar, OWR 2026 | `VERMINDERING_FORMEEL_NIET_MOGELIJK` (F17-001 + ALG-031). Materiële berekening blijft wel mogelijk, ter informatie |
| 2 | 2020, aanslag nov 2021, tijdig bezwaar, OWR 2026 | Doelgroep rechtsherstel (F17-003). `AANVULLENDE_INFORMATIE_NODIG`: is het bezwaar afgehandeld? Bij een lopend bezwaar: `BEZWAAR_IN_BEHANDELING` + OWR betrekken |
| 3 | 2021, aanslag mrt 2023, geen bezwaar, OWR nov 2026 | `AMBTSHALVE_BEOORDELING` + `MATERIELE_BEOORDELING_MOGELIJK`. **URGENT**: termijn eindigt 31-12-2026 |
| 4 | 2022, aanslag sep 2023, geen bezwaar, OWR nov 2026 | `AMBTSHALVE_BEOORDELING` + `MATERIELE_BEOORDELING_MOGELIJK` |
| 5 | 2022, aanslag sep 2024 | Gelijk aan 4. Het rapport legt uit waarom 6-6-2024 niet relevant is |
| 6 | 2023, aanslag okt 2025, tijdig bezwaar, OWR tijdens bezwaar | `BEZWAAR_IN_BEHANDELING` + `MATERIELE_BEOORDELING_MOGELIJK` |
| 7 | 2025, aanslag okt 2026, bezwaar na 8 weken, bijzondere omstandigheden | `JURIDISCHE_CONTROLE_VEREIST` (6:11). Vangnet: anders `AMBTSHALVE_BEOORDELING` (termijn tot 2030) |
| 8 | 2025, nog geen definitieve aanslag, OWR | `AANSLAGREGELING`. Signaal: voor 2025 geen formulier, maar via de aangifte |
| 9 | 2022, dagtekening onbekend, OWR | `AANVULLENDE_INFORMATIE_NODIG`. Wel vast te stellen: de AV-route staat sowieso open tot 31-12-2027 |
| 10 | 'Verzoek om herziening' tegen recente aanslag | Kwalificeren als bezwaar (ALG-014) → `BEZWAAR_IN_BEHANDELING` |
| 11 | 2025, alleen voorlopige aanslag | `AANSLAGREGELING` + `JURIDISCHE_CONTROLE_VEREIST` (ALG-002) |
| 12 | Curaçao, definitieve aanslag, OWR | Formele route gelijk aan binnenlands (Awb/AWR). `JURIDISCHE_CONTROLE_VEREIST`: kwalificatie buitenlandse belastingplicht en BRK. Volgens de FAQ hetzelfde formulier |

Daarnaast grensgevallen: dagtekening 11-11-2021 tegenover 12-11-2021, een termijn die op zaterdag of op een feestdag eindigt, postverzending binnen de termijn met ontvangst op dag +7 en +8, schrikkeljaren, en een verzoek op 31-12 tegenover 1-1.

---

## 5. Uitkomstmodel

Een beoordeling levert **vijf assen** op, niet één status:

| As | Mogelijke waarden |
|---|---|
| Procedurestatus | AANSLAGREGELING, BEZWAAR_MOGELIJK, BEZWAAR_IN_BEHANDELING, BEROEP_IN_BEHANDELING, AMBTSHALVE_BEOORDELING, GEEN_OPEN_PROCEDURE |
| Ontvankelijkheid | ja / nee / onzeker / n.v.t. |
| Inhoudelijke behandeling | MATERIELE_BEOORDELING_MOGELIJK / niet / onzeker |
| Vermindering formeel | mogelijk / VERMINDERING_FORMEEL_NIET_MOGELIJK / onzeker |
| Markeringen (meerdere) | RECHTSHERSTEL_ONDERZOEK, AANVULLENDE_INFORMATIE_NODIG, JURIDISCHE_CONTROLE_VEREIST, URGENT |

Feiten zijn driewaardig plus n.v.t.: `true` / `false` / `unknown` / `not_applicable`. Elke uitkomst heeft als herkomst *ingevoerd feit*, *verklaring belastingplichtige*, *berekend*, *juridische conclusie* of *aanname*.

---

## 6. Architectuur (fase 3)

### 6.1 Mappenstructuur (per jaar een eigen submap)

```
formele-beoordeling-nieuw/          ← testfase; na akkoord wordt dit formele-beoordeling/
  ONTWERP.md                        ← dit document; wordt de regeldocumentatie
  kern/
    datum.js                        termijnen, Algemene termijnenwet, feestdagen (eigen code, getest)
    feiten.js                       dossiermodel, true/false/unknown/n.v.t., validatie
    motor.js                        regelmotor: past regels toe, signaleert conflicten, audittrail
    uitkomsten.js                   de vijf assen en hun labels
  bronnen/
    bronnen.js                      centrale bronnenlijst: id, titel, URL, status, laatst_gecontroleerd
  regels/
    algemeen.js                     ALG-regels (bezwaar, beroep, AV, kwalificatie, OWR)
    blok-2017-2020.js               F17-regels
    blok-2021-2022.js               F21-regels
    blok-2023-2025.js               F23-regels
    blok-2026.js                    F26-regels
  2017/jaar.js … 2026/jaar.js       per jaar: parameters (AV-einddatum, toepasselijke wet,
                                    OWR-route, formulier ja/nee, jaar-specifieke regels en signalen)
  ui/
    vragen.js                       dynamische vragenlijst (vraagdefinities + zichtbaarheidsregels)
    weergave.js                     dossierkop, beslispad, samenvatting
    rapport.js                      afdrukbaar beoordelingsrapport
formele-beoordeling.html            ← losse testpagina (zoals snelcontrole.html)
tests/formele-beoordeling.html + .js
```

De jaarmappen zijn bewust dun: wat per blok gelijk is, staat in `regels/blok-…`. Een jaarmap bevat alleen wat dat jaar uniek maakt. Een latere wetswijziging voor bijvoorbeeld 2024 raakt dan alleen `2024/jaar.js`. Voor 2027 en later komt er gewoon een map bij.

Gewone scripts met `defer`, geen modules en geen buildstap. Zo blijft alles werken door `index.html` rechtstreeks te openen (file://), net als nu.

### 6.2 Regelmotor

- Elke regel is een object met de velden uit de opdracht (`rule_id`, `onderwerp`, jaren, voorwaarden, uitzonderingen, grondslag, uitkomst, motivering, bronverwijzingen, `laatst_gecontroleerd`) plus een functie `geldt(feiten)` die `true` / `false` / `unknown` teruggeeft.
- De motor geeft terug: uitkomst per as, de toegepaste regels, de regels die niet toepasbaar waren (met de reden), de ontbrekende feiten en de **redeneerketen** (opdracht, aanvulling 3).
- Regels zonder geverifieerde bron kunnen geen 'nee' opleveren; de motor zet die om naar `JURIDISCHE_CONTROLE_VEREIST`.
- Conflict: twee regels met tegenstrijdige uitkomst op dezelfde as → markering plus beide regels tonen.
- **Regelversie**: `REGELSET_VERSIE = "2026.11-1"`. Een vastgelegde beoordeling bewaart feiten, versie en uitkomst. Opnieuw openen toont de opgeslagen uitkomst met de melding 'regelset sindsdien gewijzigd' als de versie verschilt. Zo verandert een beoordeling nooit ongemerkt.

### 6.3 Scherm (testpagina)

1. **Dossierkop**: jaar, aanslag, dagtekening, bezwaar, onherroepelijk (berekend of handmatig), OWR, formele status en juridische controlepunten. Elke status heeft een icoon en tekst, niet alleen kleur.
2. **Vragen stap voor stap**: alleen de volgende relevante vraag plus de al beantwoorde vragen (die blijven aan te passen).
3. **Beslispad**: de redeneerketen als lijst met pijlen. Per stap de regel-ID, uitklapbaar naar grondslag en bron.
4. **Samenvatting**: formele conclusie, grondslag, ontbrekende gegevens, vervolgactie, belemmeringen en koppeling met de materiële beoordeling.
5. **Rapport afdrukken**: de twaalf onderdelen uit de opdracht, met de herkomst van elke uitspraak gemarkeerd.

### 6.4 Koppeling met de hoofdtool (na akkoord)

- 2017–2020: de nieuwe module zet hetzelfde `data-relief-access-status` en hetzelfde event als nu. Vertaling: F17-001 → `GEEN_TOEGANG_RECHTSHERSTEL`, F17-002..005 → `TOEGANG_RECHTSHERSTEL`, overige gevallen → `NADER_ONDERZOEK`. **De snelle keuze blijft voorgaan**, zoals nu.
- Alle jaren: daarnaast `data-formele-status` en het event `box3:formele-beoordeling` met de vijf assen, zodat het verslag de formele conclusie kan tonen.
- De rekenmodules veranderen niet.

---

## 7. Risico's

| Risico | Beheersing |
|---|---|
| Letterlijke wettekst 9.6 / 45aa / art. 1 WRB3 niet zelf gelezen | Bronstatus zichtbaar in de tool. Geen afwijzing op ongeverifieerde regels. Jij controleert de tekst (§3.1) |
| Termijn 2021 loopt op 31-12-2026 af | URGENT-signaal. Het rapport noemt de datum expliciet |
| Feestdagen en Algemene termijnenwet fout berekend | Eigen feestdagentabel 2017–2032 met tests. De gebruiker kan elke berekende datum overschrijven, met motivering |
| Juridische nuance die ik over het hoofd zie | Elke regel heeft een bron. Bij twijfel volgt `JURIDISCHE_CONTROLE_VEREIST` in plaats van een conclusie |
| Bestaande hoofdtool beschadigen | Bouw volledig los. Integratie pas na akkoord, op een aparte branch (`formele-beoordeling-v2`) |
| Ontwikkelingen na november 2026 | `laatst_gecontroleerd` per bron. De regelversie maakt wijzigingen zichtbaar |

---

## 8. Implementatieplan

1. `kern/datum.js` + `kern/feiten.js` + tests (termijnen en grensgevallen eerst)
2. `bronnen/` + `regels/algemeen.js` + motor + tests casus 9, 10 en 7
3. Blokregels en de tien jaarmappen + tests casus 1–8, 11 en 12
4. Testpagina: vragenlijst, dossierkop en beslispad
5. Rapport
6. **Jij test** → aanpassingen
7. Na jouw akkoord: koppelen in `index.html`, de oude bestanden vervangen, de map hernoemen naar `formele-beoordeling/`, README bijwerken, regressietest van de berekeningen

---

## 9. Gebouwde bestanden

| Bestand | Inhoud |
|---|---|
| `kern/datum.js` | Termijnen, Algemene termijnenwet, feestdagen, Pasen |
| `kern/feiten.js` | Dossiermodel; afgeleide gegevens (bezwaartermijn, tijdigheid, onherroepelijkheid, stand 24-12-2021, vijfjaarstermijn); invoercontrole |
| `kern/motor.js` | Regelmotor: jaarfilter, volgorde, uitzonderingen (`sluitUit`), conflicten, bronbewaking, regelsetversie |
| `kern/owr.js` | OWR-beoordeling, vragen A–D |
| `kern/uitkomsten.js` | Uitkomstcategorieën, labels en iconen |
| `bronnen/bronnen.js` | Centrale bronnenlijst met verificatiestatus |
| `regels/algemeen.js` | ALG-regels |
| `regels/document.js` | DOC-regels per documentsoort (§4.7) |
| `regels/eerdere-procedure.js` | EP-regels: eerder verzoek en eerdere procedure (§4.7) |
| `kern/besluiten.js` | Besluiten per jaar, termijn en signalering per besluit (§4.7a) |
| `regels/aanslagstatus.js` | AS-regels: vraag 3, aanslagstatus en aanslaggegevens (§4.7a) |
| `ui/besluiten.js` | Informatiepaneel aanslaggegevens en besluitenregister (§4.7a) |
| `regels/blok-*.js` | F17-, F21-, F23- en F26-regels plus vraag A van de OWR per blok |
| `2017/jaar.js` … `2026/jaar.js` | Jaarparameters en eventuele jaarspecifieke regels |
| `ui/vragen.js` | Vraagdefinities en zichtbaarheid (stap voor stap) |
| `ui/weergave.js`, `ui/rapport.js`, `ui/formeel.css` | Scherm, rapport en opmaak |
| `tests/formele-beoordeling-casussen.js` | Testcasussen (intern, alleen voor de geautomatiseerde tests) |

Een regel toevoegen: voeg een object toe aan het juiste `regels/`-bestand (of aan `regels` in een `jaar.js`) met de velden uit de opdracht, `als`, `dan` en `volgorde`, verhoog `REGELSET_VERSIE` in `kern/motor.js` en voeg een testcasus toe.
