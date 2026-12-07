"use strict";

// Testcasussen uit de opdracht (§14) plus grensgevallen. Gebruikt door de
// geautomatiseerde tests (tests/formele-beoordeling.js). Intern;
// niet zichtbaar in de tool. De beoordelingsdatum ligt vast, zodat de
// uitkomst reproduceerbaar is.
//
// `verwacht` bevat alleen wat de test controleert; markeringen in `verwacht.markeringen`
// moeten aanwezig zijn, die in `verwacht.nietMarkeringen` afwezig.

(function (FB) {
  const PEIL = "2026-11-21";
  const basis = { peildatum: PEIL, belastingplicht: "binnenlands" };

  FB.testcasussen = [
    {
      id: "casus-1",
      titel: "Casus 1 — 2018, geen bezwaar, onherroepelijk vóór Kerstarrest, OWR 2026",
      feiten: { ...basis, jaar: "2018", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2019-06-14", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "owr", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", stukOntvangst: "2026-11-10", eerderVerzoek: "nee", uitnodiging: "nee" },
      verwacht: { procedure: "AMBTSHALVE_BEOORDELING", vermindering: "VERMINDERING_FORMEEL_NIET_MOGELIJK", inhoudelijk: "ALLEEN_INFORMATIEF", toegang: "GEEN_TOEGANG_RECHTSHERSTEL", owrA: "nee", regels: ["F17-001", "ALG-031"], markeringen: ["VOORLOPIG_OORDEEL"], definitief: false },
    },
    {
      id: "casus-2",
      titel: "Casus 2 — 2020, aanslag nov 2021, tijdig bezwaar, stand bezwaar onbekend",
      feiten: { ...basis, jaar: "2020", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2021-11-05", uitreikingLater: "nee", bezwaar: "ja", bezwaarOntvangst: "2021-12-01", massaalBezwaar: "nee", bezwaarAfloop: "?", documentsoort: "owr", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", stukOntvangst: "2026-11-02", eerderVerzoek: "nee", uitnodiging: "nee" },
      verwacht: { procedure: "ONBEKEND", toegang: "TOEGANG_RECHTSHERSTEL", markeringen: ["AANVULLENDE_INFORMATIE_NODIG"], regels: ["F17-002"], definitief: false },
    },
    {
      id: "casus-2b",
      titel: "Casus 2b — als casus 2, bezwaar loopt nog",
      feiten: { ...basis, jaar: "2020", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2021-11-05", uitreikingLater: "nee", bezwaar: "ja", bezwaarOntvangst: "2021-12-01", massaalBezwaar: "nee", bezwaarAfloop: "loopt", documentsoort: "owr", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", stukOntvangst: "2026-11-02" },
      verwacht: { procedure: "BEZWAAR_IN_BEHANDELING", vermindering: "MOGELIJK", toegang: "TOEGANG_RECHTSHERSTEL", owrA: "ja", definitief: true },
    },
    {
      id: "casus-3",
      titel: "Casus 3 — 2021, aanslag maart 2023, geen bezwaar, OWR november 2026",
      feiten: { ...basis, jaar: "2021", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2023-03-10", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "owr", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", stukOntvangst: "2026-11-15", eerderVerzoek: "nee" },
      verwacht: { procedure: "AMBTSHALVE_BEOORDELING", vermindering: "MOGELIJK", inhoudelijk: "MATERIELE_BEOORDELING_MOGELIJK", markeringen: ["URGENT"], owrA: "ja", regels: ["ALG-030", "F21-002"], definitief: true },
    },
    {
      id: "casus-4",
      titel: "Casus 4 — 2022, aanslag september 2023, geen bezwaar, OWR november 2026",
      feiten: { ...basis, jaar: "2022", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2023-09-15", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "owr", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", stukOntvangst: "2026-11-19", eerderVerzoek: "nee" },
      verwacht: { procedure: "AMBTSHALVE_BEOORDELING", vermindering: "MOGELIJK", inhoudelijk: "MATERIELE_BEOORDELING_MOGELIJK", nietMarkeringen: ["URGENT"], regels: ["ALG-030", "F21-002", "F21-003"], definitief: true },
    },
    {
      id: "casus-5",
      titel: "Casus 5 — 2022, aanslag september 2024 (na 6 juni 2024), geen bezwaar, OWR november 2026",
      feiten: { ...basis, jaar: "2022", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2024-09-13", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "owr", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", stukOntvangst: "2026-11-19", eerderVerzoek: "nee" },
      verwacht: { procedure: "AMBTSHALVE_BEOORDELING", vermindering: "MOGELIJK", inhoudelijk: "MATERIELE_BEOORDELING_MOGELIJK", regels: ["ALG-030", "F21-002"], gelijkAan: "casus-4", definitief: true },
    },
    {
      id: "casus-6",
      titel: "Casus 6 — 2023, aanslag oktober 2025, tijdig bezwaar, OWR tijdens bezwaar",
      feiten: { ...basis, jaar: "2023", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2025-10-10", uitreikingLater: "nee", bezwaar: "ja", bezwaarOntvangst: "2025-11-14", bezwaarAfloop: "loopt", documentsoort: "owr", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", stukOntvangst: "2026-03-02" },
      verwacht: { procedure: "BEZWAAR_IN_BEHANDELING", ontvankelijkheid: "JA", vermindering: "MOGELIJK", owrA: "ja", regels: ["ALG-011", "ALG-020"], definitief: true },
    },
    {
      id: "casus-7",
      titel: "Casus 7 — 2025, bezwaar na acht weken, beroep op bijzondere omstandigheden",
      feiten: { ...basis, jaar: "2025", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2026-09-18", uitreikingLater: "nee", bezwaar: "ja", bezwaarOntvangst: "2026-11-13", bezwaarPerPost: "nee", bijzondereOmstandigheden: "ja", verschoonbaarOordeel: "?", documentsoort: "geen", eerderVerzoek: "nee" },
      verwacht: { procedure: "ONZEKER", ontvankelijkheid: "ONZEKER", vermindering: "MOGELIJK", markeringen: ["JURIDISCHE_CONTROLE_VEREIST"], regels: ["ALG-012"], definitief: false },
    },
    {
      id: "casus-8",
      titel: "Casus 8 — 2025, nog geen definitieve aanslag, OWR ingediend",
      feiten: { ...basis, jaar: "2025", aanslag: "aangifte", aangifteOntvangst: "2026-04-15", gewijzigdeAangifte: "nee", aangifteInBehandeling: "ja", documentsoort: "owr", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", stukOntvangst: "2026-06-01" },
      verwacht: { procedure: "AANSLAGREGELING", vermindering: "MOGELIJK", regels: ["ALG-001", "F23-002"], definitief: true },
    },
    {
      id: "casus-9",
      titel: "Casus 9 — 2022, onvolledig dossier: dagtekening onbekend",
      alleenMotor: true, // de vragenlijst laat een onbekende dagtekening niet meer toe; de motor moet er wel tegen kunnen
      feiten: { ...basis, jaar: "2022", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "?", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "owr", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", stukOntvangst: "2026-11-01", eerderVerzoek: "nee" },
      verwacht: { procedure: "ONBEKEND", vermindering: "ONZEKER", markeringen: ["AANVULLENDE_INFORMATIE_NODIG"], definitief: false },
    },
    {
      id: "casus-10",
      titel: "Casus 10 — brief 'Verzoek om herziening' tegen recente aanslag",
      feiten: { ...basis, jaar: "2025", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2026-10-30", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "algemene-brief", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", stukOntvangst: "2026-11-18", stukStrekking: "ja" },
      verwacht: { procedure: "BEZWAAR_IN_BEHANDELING", ontvankelijkheid: "JA", vermindering: "MOGELIJK", regels: ["ALG-014"], nietRegels: ["ALG-022"], definitief: true },
    },
    {
      id: "casus-11",
      titel: "Casus 11 — 2025, alleen voorlopige aanslag, verzoek om vermindering",
      feiten: { ...basis, jaar: "2025", aanslag: "voorlopig", voorlopigDagtekening: "2025-02-14", voorlopigHerzien: "nee", herzieningVerzocht: "nee", alsnogDefinitief: "nee", andereBesluiten: "nee", documentsoort: "ambtshalve-vermindering", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", stukOntvangst: "2026-11-01" },
      verwacht: { procedure: "AANSLAGREGELING", nietMarkeringen: ["JURIDISCHE_CONTROLE_VEREIST"], regels: ["ALG-002"], definitief: true },
    },
    {
      id: "casus-12",
      titel: "Casus 12 — buitenlandse belastingplicht (Curaçao), definitieve aanslag 2024, OWR",
      feiten: { ...basis, jaar: "2024", belastingplicht: "buitenlands", woonland: "Curaçao", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2025-11-14", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "owr", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", stukOntvangst: "2026-11-10", eerderVerzoek: "nee" },
      verwacht: { procedure: "AMBTSHALVE_BEOORDELING", vermindering: "MOGELIJK", markeringen: ["JURIDISCHE_CONTROLE_VEREIST"], regels: ["ALG-050", "ALG-030"], bezwaarEinde: "2025-12-29", definitief: false },
    },

    // ── Grensgevallen ──
    {
      id: "grens-kerst-11",
      titel: "Grens — 2019, dagtekening 11-11-2021, geen bezwaar: onherroepelijk op 24-12-2021",
      feiten: { ...basis, jaar: "2019", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2021-11-11", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "geen", eerderVerzoek: "nee" },
      verwacht: { toegang: "GEEN_TOEGANG_RECHTSHERSTEL", bezwaarEinde: "2021-12-23", kerst: "ja" },
    },
    {
      id: "grens-kerst-12",
      titel: "Grens — 2019, dagtekening 12-11-2021, geen bezwaar: termijn liep op 24-12-2021 nog",
      feiten: { ...basis, jaar: "2019", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2021-11-12", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "geen", eerderVerzoek: "nee" },
      verwacht: { toegang: "TOEGANG_RECHTSHERSTEL", bezwaarEinde: "2021-12-24", kerst: "nee", vermindering: "VERMINDERING_FORMEEL_NIET_MOGELIJK", regels: ["F17-005"] },
    },
    {
      id: "grens-2020-tijdig-verzoek",
      titel: "Grens — 2020, niet onherroepelijk op 24-12-2021, tijdig verzoek in 2025, OWR 2026",
      feiten: { ...basis, jaar: "2020", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2021-11-26", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "owr", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", stukOntvangst: "2026-09-01", eerderVerzoek: "ja", eerderVerzoekDatum: "2025-12-15", eerderVerzoekStatus: "behandeling", nieuwDoel: "aanvullen-verzoek", uitnodiging: "nee" },
      verwacht: { procedure: "AMBTSHALVE_BEOORDELING", vermindering: "MOGELIJK", toegang: "TOEGANG_RECHTSHERSTEL", owrA: "ja" },
    },
    {
      id: "grens-post-7",
      titel: "Grens — per post verzonden op laatste dag, ontvangen dag +7: tijdig",
      feiten: { ...basis, jaar: "2024", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2026-08-14", uitreikingLater: "nee", bezwaar: "ja", bezwaarOntvangst: "2026-10-02", bezwaarPerPost: "ja", bezwaarVerzonden: "2026-09-25", bezwaarAfloop: "loopt", documentsoort: "geen" },
      verwacht: { procedure: "BEZWAAR_IN_BEHANDELING", bezwaarEinde: "2026-09-25", bezwaarTijdig: true },
    },
    {
      id: "grens-post-8",
      titel: "Grens — per post verzonden op laatste dag, ontvangen dag +8: te laat",
      feiten: { ...basis, jaar: "2024", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2026-08-14", uitreikingLater: "nee", bezwaar: "ja", bezwaarOntvangst: "2026-10-03", bezwaarPerPost: "ja", bezwaarVerzonden: "2026-09-25", bijzondereOmstandigheden: "nee", documentsoort: "geen", eerderVerzoek: "nee" },
      verwacht: { bezwaarTijdig: false, procedure: "AMBTSHALVE_BEOORDELING", vermindering: "MOGELIJK", regels: ["ALG-013", "ALG-030"] },
    },
    {
      id: "grens-av-31-12",
      titel: "Grens — 2021, verzoek op 31-12-2026: tijdig",
      feiten: { ...basis, peildatum: "2027-01-05", jaar: "2021", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2023-03-10", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "ambtshalve-vermindering", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", stukOntvangst: "2026-12-31", eerderVerzoek: "nee" },
      verwacht: { procedure: "AMBTSHALVE_BEOORDELING", vermindering: "MOGELIJK" },
    },
    {
      id: "grens-av-1-1",
      titel: "Grens — 2021, verzoek op 04-01-2027: te laat",
      feiten: { ...basis, peildatum: "2027-01-05", jaar: "2021", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2023-03-10", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "ambtshalve-vermindering", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", stukOntvangst: "2027-01-04", eerderVerzoek: "nee", uitnodiging: "nee" },
      verwacht: { procedure: "AMBTSHALVE_BEOORDELING", vermindering: "VERMINDERING_FORMEEL_NIET_MOGELIJK", regels: ["ALG-031"] },
    },
    {
      id: "grens-av-atw",
      titel: "Grens — 2017, verzoek op maandag 02-01-2023: te laat (31-12-2022 was een zaterdag, maar de Algemene termijnenwet geldt niet voor termijnen in jaren)",
      feiten: { ...basis, peildatum: "2023-01-10", jaar: "2017", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2018-05-04", uitreikingLater: "nee", bezwaar: "ja", bezwaarOntvangst: "2018-05-20", massaalBezwaar: "ja", bezwaarAfloop: "uitspraak", uitspraakDatum: "2022-02-04", beroep: "nee", documentsoort: "ambtshalve-vermindering", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", stukOntvangst: "2023-01-02", eerderVerzoek: "nee", uitnodiging: "nee" },
      verwacht: { procedure: "AMBTSHALVE_BEOORDELING", vermindering: "VERMINDERING_FORMEEL_NIET_MOGELIJK", nietMarkeringen: ["JURIDISCHE_CONTROLE_VEREIST"], regels: ["ALG-031", "F17-004"], toegang: "TOEGANG_RECHTSHERSTEL" },
    },
    {
      id: "grens-correctie-zonder-motivering",
      titel: "Grens — handmatige onherroepelijkheid zonder motivering wordt genegeerd",
      feiten: { ...basis, jaar: "2022", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2023-09-15", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "owr", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", stukOntvangst: "2026-11-19", eerderVerzoek: "nee", onherroepelijkCorrectie: "2023-12-01" },
      verwacht: { markeringen: ["AANVULLENDE_INFORMATIE_NODIG"], fout: "onherroepelijkMotivering", vermindering: "ONZEKER" },
    },

    // ── Ontvangen document (december 2026) ──
    {
      id: "doc-bezwaar-digitaal-tijdig",
      titel: "Document — bezwaarschrift digitaal binnen de termijn",
      feiten: { ...basis, jaar: "2024", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2026-08-14", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "bezwaarschrift", stukOntvangst: "2026-09-20", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee" },
      verwacht: { procedure: "BEZWAAR_IN_BEHANDELING", ontvankelijkheid: "JA", vermindering: "MOGELIJK", bezwaarTijdig: true, regels: ["DOC-001", "ALG-011", "ALG-020"], nietRegels: ["ALG-014"], definitief: true },
    },
    {
      id: "doc-bezwaar-digitaal-te-laat",
      titel: "Document — bezwaarschrift digitaal na de termijn: geen poststempelvraag, wel ambtshalve route",
      feiten: { ...basis, jaar: "2024", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2026-08-14", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "bezwaarschrift", stukOntvangst: "2026-09-28", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", bijzondereOmstandigheden: "nee", eerderVerzoek: "nee" },
      verwacht: { procedure: "AMBTSHALVE_BEOORDELING", vermindering: "MOGELIJK", bezwaarTijdig: false, regels: ["ALG-013", "ALG-030"], definitief: true },
    },
    {
      id: "doc-bezwaar-post-tijdig",
      titel: "Document — bezwaarschrift per post, ontvangen na de termijn, tijdig verzonden (aantoonbaar)",
      feiten: { ...basis, jaar: "2024", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2026-08-14", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "bezwaarschrift", stukOntvangst: "2026-10-02", kanaal: "post", verzendStatus: "datum", verzendDatum: "2026-09-25", verzendAantoonbaar: "ja", eldersIngediend: "nee", aanvulling: "nee" },
      verwacht: { procedure: "BEZWAAR_IN_BEHANDELING", bezwaarTijdig: true, regels: ["ALG-011"], nietRegels: ["DOC-013"], definitief: true },
    },
    {
      id: "doc-bezwaar-post-niet-aantoonbaar",
      titel: "Document — als hiervoor, verzenddatum niet aantoonbaar",
      feiten: { ...basis, jaar: "2024", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2026-08-14", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "bezwaarschrift", stukOntvangst: "2026-10-02", kanaal: "post", verzendStatus: "datum", verzendDatum: "2026-09-25", verzendAantoonbaar: "nee", eldersIngediend: "nee", aanvulling: "nee" },
      verwacht: { bezwaarTijdig: true, markeringen: ["JURIDISCHE_CONTROLE_VEREIST"], regels: ["DOC-013"], definitief: false },
    },
    {
      id: "doc-bezwaar-elders",
      titel: "Document — bezwaarschrift eerst bij een andere instantie ontvangen (art. 6:15 Awb)",
      feiten: { ...basis, jaar: "2024", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2026-08-14", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "bezwaarschrift", stukOntvangst: "2026-10-05", kanaal: "digitaal", eldersIngediend: "ja", eldersDatum: "2026-09-22", aanvulling: "nee" },
      verwacht: { procedure: "BEZWAAR_IN_BEHANDELING", bezwaarTijdig: true, regels: ["DOC-011", "ALG-011"], definitief: true },
    },
    {
      id: "doc-pro-forma",
      titel: "Document — pro-formabezwaar binnen de termijn",
      feiten: { ...basis, jaar: "2024", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2026-08-14", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "pro-forma-bezwaar", stukOntvangst: "2026-09-24", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee" },
      verwacht: { procedure: "BEZWAAR_IN_BEHANDELING", bezwaarTijdig: true, regels: ["DOC-015", "ALG-011"], definitief: true },
    },
    {
      id: "doc-motivering-te-laat",
      titel: "Document — aanvullende motivering na de hersteltermijn",
      feiten: { ...basis, jaar: "2024", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2026-08-14", uitreikingLater: "nee", bezwaar: "ja", bezwaarOntvangst: "2026-09-10", bezwaarAfloop: "loopt", documentsoort: "aanvullende-motivering", stukOntvangst: "2026-11-10", kanaal: "digitaal", eldersIngediend: "nee", gesteldeTermijn: "2026-11-01" },
      verwacht: { procedure: "BEZWAAR_IN_BEHANDELING", markeringen: ["JURIDISCHE_CONTROLE_VEREIST"], regels: ["DOC-021"], nietRegels: ["DOC-020"] },
    },
    {
      id: "doc-bewijsstukken-tijdig",
      titel: "Document — aanvullende bewijsstukken binnen de reactietermijn",
      feiten: { ...basis, jaar: "2024", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2026-08-14", uitreikingLater: "nee", bezwaar: "ja", bezwaarOntvangst: "2026-09-10", bezwaarAfloop: "loopt", documentsoort: "aanvullende-bewijsstukken", stukOntvangst: "2026-11-10", kanaal: "digitaal", eldersIngediend: "nee", gesteldeTermijn: "2026-11-15" },
      verwacht: { procedure: "BEZWAAR_IN_BEHANDELING", regels: ["DOC-020"], nietMarkeringen: ["JURIDISCHE_CONTROLE_VEREIST"], definitief: true },
    },
    {
      id: "doc-ingebrekestelling",
      titel: "Document — ingebrekestelling na het verstrijken van de beslistermijn",
      feiten: { ...basis, jaar: "2024", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2026-08-14", uitreikingLater: "nee", bezwaar: "ja", bezwaarOntvangst: "2026-09-10", bezwaarAfloop: "loopt", documentsoort: "ingebrekestelling", stukOntvangst: "2026-11-20", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "ja", beslistermijnVerstreken: "ja" },
      verwacht: { procedure: "BEZWAAR_IN_BEHANDELING", markeringen: ["URGENT"], regels: ["DOC-030", "DOC-090"] },
    },
    {
      id: "doc-beroepschrift",
      titel: "Document — beroepschrift bij de Belastingdienst binnen de beroepstermijn",
      feiten: { ...basis, jaar: "2023", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2025-10-10", uitreikingLater: "nee", bezwaar: "ja", bezwaarOntvangst: "2025-11-14", bezwaarAfloop: "uitspraak", uitspraakDatum: "2026-10-16", beroep: "nee", documentsoort: "beroepschrift", stukOntvangst: "2026-11-20", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee" },
      verwacht: { procedure: "BEROEP_MOGELIJK", regels: ["DOC-040"], nietMarkeringen: ["JURIDISCHE_CONTROLE_VEREIST"] },
    },
    {
      id: "doc-gewijzigde-aangifte",
      titel: "Document — gewijzigde aangifte na de bezwaartermijn: verzoek om ambtshalve vermindering",
      feiten: { ...basis, jaar: "2022", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2023-09-15", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "gewijzigde-aangifte", stukOntvangst: "2026-11-19", kanaal: "post", verzendStatus: "nvt", eldersIngediend: "nee", aanvulling: "nee", stukStrekking: "ja", eerderVerzoek: "nee" },
      verwacht: { procedure: "AMBTSHALVE_BEOORDELING", vermindering: "MOGELIJK", regels: ["DOC-061", "ALG-030"], definitief: true },
    },
    {
      id: "doc-overig",
      titel: "Document — overig: handmatige beoordeling",
      feiten: { ...basis, jaar: "2022", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2023-09-15", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "overig", stukOntvangst: "2026-11-19", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", eerderVerzoek: "nee" },
      verwacht: { markeringen: ["JURIDISCHE_CONTROLE_VEREIST"], regels: ["DOC-080"] },
    },
  ];
})(window.FB = window.FB || {});
