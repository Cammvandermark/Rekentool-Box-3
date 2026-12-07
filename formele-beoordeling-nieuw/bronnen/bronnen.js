"use strict";

// Centrale bronnenlijst. Elke beslisregel verwijst naar bronnen uit deze lijst.
//
// status:
//   GEVERIFIEERD            primaire tekst gelezen bij het opstellen van de regelset
//   INHOUD_BEVESTIGD        letterlijke tekst niet gelezen, maar de inhoud is
//                           bevestigd door een andere, wél gelezen primaire bron
//   BRON_NIET_GEVERIFIEERD  inhoud uit secundaire bronnen of gangbare kennis
//
// Een regel die tot 'vermindering formeel niet mogelijk' leidt, moet steunen op
// ten minste één bron met status GEVERIFIEERD of INHOUD_BEVESTIGD; anders zet de
// motor de uitkomst om in 'onzeker' + JURIDISCHE_CONTROLE_VEREIST.
//
// laatst_gecontroleerd: werk dit bij na eigen controle van de bron.

(function (FB) {
  const GEVERIFIEERD = "GEVERIFIEERD";
  const INHOUD_BEVESTIGD = "INHOUD_BEVESTIGD";
  const NIET_GEVERIFIEERD = "BRON_NIET_GEVERIFIEERD";

  const G = "2026-11-23"; // datum van de letterlijke verificatie
  const AWB = "https://wetten.overheid.nl/BWBR0005537/";
  const AWR = "https://wetten.overheid.nl/BWBR0002320/";
  const WIB = "https://wetten.overheid.nl/BWBR0011353/";
  const RS = "https://uitspraken.rechtspraak.nl/details?id=";

  const lijst = [
    // Algemene wet bestuursrecht — letterlijk gelezen op wetten.overheid.nl (actuele tekst)
    { id: "awb-4:6", titel: "Art. 4:6 Awb — herhaalde aanvraag: nieuw gebleken feiten of veranderde omstandigheden vermelden; anders afwijzing onder verwijzing naar eerdere beschikking", soort: "wet", url: AWB, status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "awb-3:41", titel: "Art. 3:41 lid 1 Awb — de bekendmaking van besluiten die tot een of meer belanghebbenden zijn gericht, geschiedt door toezending of uitreiking aan hen", soort: "wet", url: AWB, status: GEVERIFIEERD, laatst_gecontroleerd: "2026-12-07", noot: "Gelezen in de geconsolideerde tekst per 10-11-2026." },
    { id: "awb-6:5", titel: "Art. 6:5 Awb — bezwaarschrift ondertekend; naam en adres, dagtekening, omschrijving besluit, gronden", soort: "wet", url: AWB, status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "awb-6:6", titel: "Art. 6:6 Awb — niet-ontvankelijk bij verzuim, mits gelegenheid tot herstel", soort: "wet", url: AWB, status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "awb-6:7", titel: "Art. 6:7 Awb — termijn voor bezwaar- of beroepschrift bedraagt zes weken", soort: "wet", url: AWB, status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "awb-6:8", titel: "Art. 6:8 lid 1 Awb — de termijn vangt aan met ingang van de dag na die waarop het besluit op de voorgeschreven wijze is bekendgemaakt (voor belastingzaken gaan art. 22j en 26c AWR voor)", soort: "wet", url: AWB, status: GEVERIFIEERD, laatst_gecontroleerd: "2026-12-07", noot: "Gelezen in de geconsolideerde tekst per 10-11-2026." },
    { id: "awb-6:9", titel: "Art. 6:9 Awb — tijdig als vóór einde termijn ontvangen; per post: vóór einde ter post bezorgd en uiterlijk een week na afloop ontvangen", soort: "wet", url: AWB, status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "awb-6:10", titel: "Art. 6:10 Awb — prematuur bezwaar: geen niet-ontvankelijkheid als het besluit al tot stand was gekomen of de indiener dat redelijkerwijs kon menen", soort: "wet", url: AWB, status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "awb-6:11", titel: "Art. 6:11 Awb — geen niet-ontvankelijkheid als redelijkerwijs niet kan worden geoordeeld dat de indiener in verzuim is geweest", soort: "wet", url: AWB, status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "awb-6:15", titel: "Art. 6:15 Awb — doorzenden; tijdstip van indiening bij het onbevoegde orgaan is bepalend", soort: "wet", url: AWB, status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "awb-7:11", titel: "Art. 7:11 Awb — heroverweging bij ontvankelijk bezwaar", soort: "wet", url: AWB, status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "awb-4:13", titel: "Art. 4:13 Awb — beschikking binnen de wettelijke termijn of anders binnen een redelijke termijn; die is in ieder geval verstreken na acht weken na ontvangst van de aanvraag (lid 2)", soort: "wet", url: AWB, status: GEVERIFIEERD, laatst_gecontroleerd: "2026-12-07" },
    { id: "awb-4:17", titel: "Art. 4:17 Awb — dwangsom bij niet tijdig beslissen; eerste dag: de dag waarop twee weken zijn verstreken na de dag waarop de beslistermijn is verstreken én de schriftelijke ingebrekestelling is ontvangen (lid 3); geen dwangsom o.a. bij onredelijk late ingebrekestelling (lid 5)", soort: "wet", url: AWB, status: GEVERIFIEERD, laatst_gecontroleerd: "2026-12-07" },
    { id: "awb-6:21", titel: "Art. 6:21 Awb — bezwaar of beroep kan schriftelijk worden ingetrokken; tijdens het horen ook mondeling", soort: "wet", url: AWB, status: GEVERIFIEERD, laatst_gecontroleerd: "2026-12-07" },
    { id: "awb-7:10", titel: "Art. 7:10 Awb — beslistermijn bezwaar zes weken (twaalf bij adviescommissie) vanaf de dag na het einde van de bezwaartermijn; opschorting bij herstel verzuim (lid 2); verdaging ten hoogste zes weken (lid 3)", soort: "wet", url: AWB, status: GEVERIFIEERD, laatst_gecontroleerd: "2026-12-07" },
    { id: "awb-7:14", titel: "Art. 7:14 Awb — paragraaf 4.1.3.2 (dwangsom bij niet tijdig beslissen) is van toepassing op beslissingen op bezwaar", soort: "wet", url: AWB, status: GEVERIFIEERD, laatst_gecontroleerd: "2026-12-07" },
    { id: "atw", titel: "Algemene termijnenwet, art. 1, 3 en 4 — verlenging bij zaterdag, zondag of feestdag; Goede Vrijdag gelijkgesteld (art. 3 lid 2); niet voor termijnen van meer dan twaalf weken of in jaren (art. 4)", soort: "wet", url: "https://wetten.overheid.nl/BWBR0002448/", status: GEVERIFIEERD, laatst_gecontroleerd: G },

    // Algemene wet inzake rijksbelastingen — letterlijk gelezen
    { id: "awr-11", titel: "Art. 11 lid 3 en 4 AWR — aanslagtermijn drie jaar na het einde van het tijdvak, verlengd met de duur van uitstel voor de aangifte", soort: "wet", url: AWR, status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "awr-16", titel: "Art. 16 AWR — navordering bij een nieuw feit (of kwade trouw) en in de gevallen van lid 2; bevoegdheid vervalt vijf jaar na het ontstaan van de belastingschuld, verlengd met uitstel voor de aangifte (lid 3); twaalf jaar bij buitenlandse bestanddelen (lid 4)", soort: "wet", url: AWR, status: GEVERIFIEERD, laatst_gecontroleerd: "2026-12-07", noot: "Gelezen in de geconsolideerde tekst per 01-10-2026 (repository officiële overheidspublicaties)." },
    { id: "awr-22j", titel: "Art. 22j onderdeel a AWR — bezwaartermijn begint de dag na dagtekening van het aanslagbiljet of van het afschrift van een voor bezwaar vatbare beschikking, tenzij de dagtekening vóór de bekendmaking ligt", soort: "wet", url: AWR, status: GEVERIFIEERD, laatst_gecontroleerd: "2026-12-07" },
    { id: "awr-26c", titel: "Art. 26c AWR — beroepstermijn begint de dag na dagtekening van de uitspraak op bezwaar, tenzij de dagtekening vóór de bekendmaking ligt", soort: "wet", url: AWR, status: GEVERIFIEERD, laatst_gecontroleerd: "2026-12-07" },
    { id: "awr-25c", titel: "Art. 25c AWR — massaal bezwaar: beslistermijn opgeschort tot de collectieve uitspraak; afdeling 7.2 Awb niet van toepassing (lid 4)", soort: "wet", url: AWR, status: GEVERIFIEERD, laatst_gecontroleerd: "2026-12-07" },
    { id: "awr-26-28", titel: "Art. 26, 26a en 28 AWR — beroep tegen aanslag of voor bezwaar vatbare beschikking; beroep in cassatie", soort: "wet", url: AWR, status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "awr-30fe", titel: "Art. 30fe AWR — geen rentevergoeding bij vermindering na bezwaar, beroep of ambtshalve vermindering", soort: "wet", url: AWR, status: GEVERIFIEERD, laatst_gecontroleerd: G },

    // Wet IB 2001, URIB 2001 en Wet rechtsherstel box 3 — letterlijk gelezen
    { id: "wib-9.5", titel: "Art. 9.5 Wet IB 2001 — voorlopige aanslag op verzoek herzien (lid 1); afwijzing bij voor bezwaar vatbare beschikking, bezwaartermijn tot de dagtekening van de verrekenende aanslag (lid 2); voorlopige aanslag niet voor bezwaar vatbaar (lid 3); op dat bezwaar binnen zes weken na ontvangst beslissen (lid 4)", soort: "wet", url: WIB, status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "wib-9.6", titel: "Art. 9.6 Wet IB 2001 — ambtshalve vermindering uitsluitend op de voet van dit artikel en in bij ministeriële regeling aangewezen gevallen (lid 1–2); te hoge aanslag verminderd bij verzoek binnen de termijn van art. 6:7 Awb (lid 3); gegevens op aangiftewijze na de aanslag = verzoek (lid 4); afwijzing bij voor bezwaar vatbare beschikking (lid 5)", soort: "wet", url: WIB, status: GEVERIFIEERD, laatst_gecontroleerd: G, noot: "De vijfjaarstermijn staat niet in dit artikel, maar in art. 45aa onderdeel a URIB 2001." },
    { id: "wib-9.7", titel: "Art. 9.7 Wet IB 2001 — massaal bezwaar ook voor verzoeken om ambtshalve vermindering; collectieve beslissing is geen voor bezwaar vatbare beschikking", soort: "wet", url: WIB, status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "urib-45aa", titel: "Art. 45aa URIB 2001 — ambtshalve vermindering, tenzij (a) vijf jaren verlopen na het einde van het kalenderjaar, (b) nieuwe jurisprudentie na onherroepelijkheid, (c) nieuw beleid, (d) faciliteit te laat ingeroepen, (e) samenloop", soort: "wet", url: "https://wetten.overheid.nl/BWBR0012031/", status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "wib-5.25", titel: "Art. 5.25 Wet IB 2001 — tegenbewijsregeling (vanaf 2023); formulier verplicht (lid 6), stukken binnen zes weken (lid 7), niet bij uitvraag via de aangifte (lid 8)", soort: "wet", url: WIB, status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "besluit-rh-box3", titel: "Besluit rechtsherstel box 3 (Stcrt. 2022, 17629) — doelgroep 1 en 2: het besluit tot vermindering of tot het niet bieden van rechtsherstel is niet voor bezwaar vatbaar; bij onvrede een verzoek om ambtshalve vermindering (afwijzing: bezwaar en beroep). Doelgroep 3: bezwaar binnen zes weken tegen de aanslag", soort: "besluit", url: "https://wetten.overheid.nl/BWBR0046829/2022-07-01", status: GEVERIFIEERD, laatst_gecontroleerd: "2026-12-07", noot: "Beleidsbesluit, versie 01-07-2022 (laatste in de repository). Nagaan of later beleid dit heeft gewijzigd." },
    { id: "wrb3-1", titel: "Art. 1 lid 2 en 3 Wet rechtsherstel box 3 — aanslagen 2017–2020 die op 24-12-2021 nog niet onherroepelijk vaststonden of nog niet waren vastgesteld; aanslagen 2021 en 2022", soort: "wet", url: "https://wetten.overheid.nl/BWBR0047699/", status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "wrb3-6a", titel: "Art. 6a Wet rechtsherstel box 3 — tegenbewijs 2017–2022; formulier verplicht (lid 4), stukken binnen zes weken (lid 5)", soort: "wet", url: "https://wetten.overheid.nl/BWBR0047699/", status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "stb-2025-195", titel: "Wet tegenbewijsregeling box 3, Stb. 2025, 195 (in werking 19-07-2025, Stb. 2025, 196)", soort: "wet", url: "https://zoek.officielebekendmakingen.nl/stb-2025-195.html", status: GEVERIFIEERD },

    // Parlementaire stukken
    { id: "mvt-36706-3.2", titel: "MvT Wet tegenbewijsregeling, Kamerstukken 36 706, nr. 3, par. 3.2 — 'Een nieuwe opsplitsing in doelgroepen belastingplichtigen per 24 december 2021 en per 6 juni 2024 is dan ook niet aan de orde'; vijfjaarstermijn zonder uitzonderingen", soort: "parlementair", url: "https://zoek.officielebekendmakingen.nl/kst-36706-3.html", status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "mvt-36706-3.5.4", titel: "MvT Wet tegenbewijsregeling, par. 3.2 — 'Om gebruik te maken van de tegenbewijsregeling moet dus tijdig, binnen de vijfjaarstermijn, een verzoek tot ambtshalve vermindering zijn ingediend'; met het arrest van 6 juni 2024 is 'geen ander juridisch oordeel gegeven dan met het Kerstarrest'", soort: "parlementair", url: "https://zoek.officielebekendmakingen.nl/kst-36706-3.html", status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "ah-tk-1726", titel: "Aanhangsel Handelingen II 2025/26, nr. 1726 (23-04-2026) — belastingrente alleen als de OWR is ingediend vóór de vaststelling van de definitieve aanslag (art. 30fe AWR)", soort: "parlementair", url: "https://zoek.officielebekendmakingen.nl/ah-tk-20252026-1726.html", status: GEVERIFIEERD, laatst_gecontroleerd: G },

    // Rechtspraak — letterlijk gelezen via open data van rechtspraak.nl
    { id: "hr-2021-1963", titel: "HR 24-12-2021, ECLI:NL:HR:2021:1963 (Kerstarrest)", soort: "rechtspraak", url: RS + "ECLI:NL:HR:2021:1963", status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "hr-2022-720", titel: "HR 20-05-2022, ECLI:NL:HR:2022:720 — Kerstarrest is nieuwe jurisprudentie (art. 45aa, aanhef en letter b, URIB); de minister heeft niet anders bepaald", soort: "rechtspraak", url: RS + "ECLI:NL:HR:2022:720", status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "hr-2024-704-705", titel: "HR 6-6-2024, ECLI:NL:HR:2024:704 (22/04676) en 705 (23/00653) (werkelijk rendement)", soort: "rechtspraak", url: RS + "ECLI:NL:HR:2024:705", status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "hr-2026-907", titel: "HR 25-06-2026, ECLI:NL:HR:2026:907 — niet-bezwaarmakers 2017–2020: beroep in cassatie ongegrond, aanslagen worden niet alsnog verminderd", soort: "rechtspraak", url: RS + "ECLI:NL:HR:2026:907", status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "rb-zwb-2025", titel: "Rb. Zeeland-West-Brabant 14-07-2025, ECLI:NL:RBZWB:2025:4557 — exceptieve toetsing art. 45aa URIB; rechtszekerheid prevaleert; beroepen ongegrond", soort: "rechtspraak", url: RS + "ECLI:NL:RBZWB:2025:4557", status: GEVERIFIEERD, laatst_gecontroleerd: G },

    // Besluiten en uitvoering
    { id: "stcrt-2026-25867", titel: "Stcrt. 2026, 25867 — collectieve afwijzing massaal bezwaar plus (17-07-2026); geen bezwaar of beroep mogelijk", soort: "besluit", url: "https://zoek.officielebekendmakingen.nl/stcrt-2026-25867.html", status: GEVERIFIEERD },
    { id: "massaal-bezwaar-2022", titel: "Stcrt. 2022, 4198 — collectieve uitspraak 4-2-2022: tijdige bezwaren tegen aanslagen 2017–2020, ingediend tot en met 3 februari 2022 en nog zonder uitspraak, gegrond; geen beroep", soort: "besluit", url: "https://zoek.officielebekendmakingen.nl/stcrt-2022-4198.html", status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "bd-faq-owr", titel: "Belastingdienst — veelgestelde vragen opgaaf werkelijk rendement (o.a. uiterste datum staat in de brief; definitieve aanslag binnen 24 weken na de brief, 40 bij een belastingconsulent)", soort: "uitvoering", url: "https://www.belastingdienst.nl/wps/wcm/connect/nl/box-3/content/veelgestelde-vragen-opgaaf-werkelijk-rendement", status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "bd-massaal-bezwaar-plus", titel: "Belastingdienst — massaal bezwaar plus: niet-bezwaarmakers 2017–2020 geen rechtsherstel; 'voor de jaren 2021 tot en met 2024 altijd het formulier Opgaaf werkelijk rendement invullen'", soort: "uitvoering", url: "https://www.belastingdienst.nl/wps/wcm/connect/nl/box-3/content/massaal-bezwaar-plus", status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "owr-termijnen-secundair", titel: "Motiveringsbrief 12 weken; generaal uitstel tot 1-10-2026 (alleen 2021+, alleen met adviseur)", soort: "secundair", url: "https://www.taxlive.nl/nl/dossiers/dossier-box-3/dossier-box-3-tegenbewijsregeling-box-3/", status: NIET_GEVERIFIEERD, noot: "Niet gevonden op belastingdienst.nl; alleen in vakliteratuur." },
    { id: "belastingrente-owr", titel: "Belastingrente bij de OWR: alleen als het formulier is ingediend vóór de vaststelling van de definitieve aanslag (art. 30fe AWR; Aanhangsel Handelingen II 2025/26, nr. 1726)", soort: "parlementair", url: "https://zoek.officielebekendmakingen.nl/ah-tk-20252026-1726.html", status: GEVERIFIEERD, laatst_gecontroleerd: G },
    { id: "brk", titel: "Belastingregeling voor het Koninkrijk (BRK) — verhouding Nederland/Curaçao", soort: "verdrag", url: "https://wetten.overheid.nl/", status: NIET_GEVERIFIEERD, noot: "Niet onderzocht; alleen als controlepunt opgenomen." },
  ];

  const opId = new Map(lijst.map((bron) => [bron.id, { ...bron, laatst_gecontroleerd: bron.laatst_gecontroleerd || "2026-11-21" }]));

  function bron(id) {
    const gevonden = opId.get(id);
    if (!gevonden) throw new Error(`Onbekende bron: ${id}`);
    return gevonden;
  }

  function isDragend(id) {
    const status = bron(id).status;
    return status === GEVERIFIEERD || status === INHOUD_BEVESTIGD;
  }

  FB.bronnen = { lijst: [...opId.values()], bron, isDragend, GEVERIFIEERD, INHOUD_BEVESTIGD, NIET_GEVERIFIEERD };
})(window.FB = window.FB || {});
