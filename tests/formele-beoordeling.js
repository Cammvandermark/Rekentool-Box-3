"use strict";

// Geautomatiseerde tests van de formele beoordeling. Draait in de browser
// (tests/formele-beoordeling.html) en op de opdrachtregel met JavaScriptCore
// (zie tests/formele-beoordeling-jsc.sh).

(function () {
  const FB = window.FB;
  const D = FB.datum;
  const resultaten = [];

  function test(naam, fn) {
    try {
      const fouten = [];
      fn((label, actueel, verwacht) => {
        if (JSON.stringify(actueel) !== JSON.stringify(verwacht)) fouten.push(`${label}: verwacht ${JSON.stringify(verwacht)}, kreeg ${JSON.stringify(actueel)}`);
      });
      resultaten.push({ naam, fouten });
    } catch (fout) {
      resultaten.push({ naam, fouten: [`Uitzondering: ${fout.message}`] });
    }
  }

  // ── Datums en termijnen ─────────────────────────────────────────────────
  test("Paaszondag", (eq) => {
    eq("2021", D.paaszondag(2021), "2021-04-04");
    eq("2024", D.paaszondag(2024), "2024-03-31");
    eq("2025", D.paaszondag(2025), "2025-04-20");
    eq("2026", D.paaszondag(2026), "2026-04-05");
  });

  test("Feestdagen Algemene termijnenwet", (eq) => {
    const f2026 = D.feestdagen(2026);
    eq("Hemelvaart 2026", f2026.get("2026-05-14"), "Hemelvaartsdag");
    eq("Tweede Pinksterdag 2026", f2026.get("2026-05-25"), "Tweede Pinksterdag");
    eq("Koningsdag 2025 (27 april is zondag)", D.feestdagen(2025).get("2025-04-26"), "Koningsdag");
    eq("Tweede Paasdag 2024", D.feestdagen(2024).get("2024-04-01"), "Tweede Paasdag");
    eq("Goede Vrijdag 2026 (art. 3 lid 2 Atw)", f2026.get("2026-04-03"), "Goede Vrijdag");
  });

  test("Bezwaartermijn zes weken", (eq) => {
    eq("dagtekening 11-11-2021", D.zesWekenNa("2021-11-11").einde, "2021-12-23");
    eq("dagtekening 12-11-2021", D.zesWekenNa("2021-11-12").einde, "2021-12-24");
    eq("eindigt op Tweede Kerstdag → maandag", D.zesWekenNa("2025-11-14").einde, "2025-12-29");
    eq("verschoven", D.zesWekenNa("2025-11-14").verschoven, true);
    eq("eindigt op zaterdag → maandag", D.zesWekenNa("2026-01-03").einde, "2026-02-16");
    eq("eindigt op Hemelvaart → vrijdag", D.zesWekenNa("2026-04-02").einde, "2026-05-15");
    eq("eindigt op Goede Vrijdag → dinsdag na Pasen", D.zesWekenNa("2026-02-20").einde, "2026-04-07");
  });

  test("Algemene termijnenwet 31 december", (eq) => {
    eq("31-12-2022 (zaterdag): functie verschuift", D.algemeneTermijnenwet("2022-12-31").einde, "2023-01-02");
    eq("31-12-2026 (donderdag)", D.algemeneTermijnenwet("2026-12-31").einde, "2026-12-31");
    eq("31-12-2027 (vrijdag)", D.algemeneTermijnenwet("2027-12-31").einde, "2027-12-31");
  });

  test("Datumvalidatie", (eq) => {
    eq("29-02-2024 geldig", D.isDatum("2024-02-29"), true);
    eq("29-02-2025 ongeldig", D.isDatum("2025-02-29"), false);
    eq("verschil schrikkeljaar", D.verschilDagen("2024-02-28", "2024-03-01"), 2);
  });

  // ── Regelbibliotheek ───────────────────────────────────────────────────
  test("Alle jaren 2017–2026 geregistreerd", (eq) => {
    eq("jaren", FB.motor.jaren.map((j) => j.jaar).sort(), [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]);
  });

  test("Elke regel heeft bron, motivering en unieke ID", (eq) => {
    const ids = FB.motor.regels.map((r) => r.rule_id);
    eq("uniek", new Set(ids).size, ids.length);
    for (const regel of FB.motor.regels) {
      if (!regel.motivering) eq(`${regel.rule_id} motivering`, "leeg", "gevuld");
      if (!regel.bronverwijzingen.length && !["ALG-004", "ALG-024", "ALG-040", "DOC-001"].includes(regel.rule_id)) eq(`${regel.rule_id} bronnen`, 0, ">0");
    }
  });

  // ── Testcasussen ───────────────────────────────────────────────────────
  const uitkomstPerCasus = new Map();
  for (const casus of FB.testcasussen) {
    test(casus.titel, (eq) => {
      const r = FB.motor.beoordeel(casus.feiten);
      uitkomstPerCasus.set(casus.id, r);
      const v = casus.verwacht;
      for (const as of ["procedure", "ontvankelijkheid", "inhoudelijk", "vermindering", "toegang"]) {
        if (v[as] !== undefined) eq(as, r.assen[as], v[as]);
      }
      for (const m of v.markeringen || []) eq(`markering ${m}`, r.markeringen.includes(m), true);
      for (const m of v.nietMarkeringen || []) eq(`geen markering ${m}`, r.markeringen.includes(m), false);
      const toegepast = r.toegepast.map((t) => t.regel.rule_id);
      for (const id of v.regels || []) eq(`regel ${id} toegepast`, toegepast.includes(id), true);
      for (const id of v.nietRegels || []) eq(`regel ${id} niet toegepast`, toegepast.includes(id), false);
      if (v.definitief !== undefined) eq("eindconclusie", r.definitief, v.definitief);
      if (v.owrA !== undefined) eq("OWR vraag A", r.owr?.A.antwoord, v.owrA);
      if (v.bezwaarEinde) eq("einde bezwaartermijn", r.afgeleid.bezwaarTermijn?.einde, v.bezwaarEinde);
      if (v.kerst) eq("stand 24-12-2021", r.afgeleid.kerst, v.kerst);
      if (v.bezwaarTijdig !== undefined) eq("bezwaar tijdig", r.afgeleid.bezwaar.tijdig, v.bezwaarTijdig);
      if (v.fout) eq(`invoerfout ${v.fout}`, r.fouten.some((f) => f.id === v.fout), true);
      eq("geen conflicten", r.conflicten.length, 0);
      if (v.gelijkAan) {
        const ander = uitkomstPerCasus.get(v.gelijkAan);
        eq(`assen gelijk aan ${v.gelijkAan}`, r.assen, ander?.assen);
      }
    });
  }

  // ── Onvolledige informatie ─────────────────────────────────────────────
  test("Ontbrekende informatie leidt nooit tot afwijzing", (eq) => {
    const leeg = FB.motor.beoordeel({ jaar: "2018", peildatum: "2026-11-21" });
    eq("geen afwijzing", leeg.assen.vermindering === "VERMINDERING_FORMEEL_NIET_MOGELIJK", false);
    eq("aanvullende informatie", leeg.markeringen.includes("AANVULLENDE_INFORMATIE_NODIG"), true);
    const bezwaarOnbekend = FB.motor.beoordeel({ jaar: "2018", peildatum: "2026-11-21", aanslag: "definitief", dagtekening: "2019-06-14", uitreikingLater: "nee", bezwaar: "?", stuk: "owr", stukOntvangst: "2026-11-10" });
    eq("bezwaar onbekend: geen afwijzing", bezwaarOnbekend.assen.vermindering === "VERMINDERING_FORMEEL_NIET_MOGELIJK", false);
    eq("bezwaar onbekend: toegang nader onderzoek", bezwaarOnbekend.assen.toegang, "NADER_ONDERZOEK");
  });

  test("Geen jaar: geen conclusie", (eq) => {
    const r = FB.motor.beoordeel({ peildatum: "2026-11-21" });
    eq("procedure", r.assen.procedure, "ONBEKEND");
    eq("definitief", r.definitief, false);
  });

  test("Handmatige onherroepelijkheid met motivering", (eq) => {
    const r = FB.motor.beoordeel({ jaar: "2020", peildatum: "2026-11-21", aanslag: "definitief", dagtekening: "2021-11-20", uitreikingLater: "nee", bezwaar: "nee", stuk: "geen", eerderVerzoek: "nee", onherroepelijkCorrectie: "2021-12-01", onherroepelijkMotivering: "Bezwaar ingetrokken en verklaring van afstand" });
    eq("bron", r.afgeleid.onherroepelijk.bron, "handmatig");
    eq("stand op 24-12-2021", r.afgeleid.kerst, "ja");
    eq("toegang", r.assen.toegang, "GEEN_TOEGANG_RECHTSHERSTEL");
    eq("pad noemt correctie", r.pad.some((stap) => stap.regel === "ALG-024"), true);
  });

  test("Reproduceerbaar: zelfde invoer, zelfde uitkomst", (eq) => {
    const casus = FB.testcasussen[0];
    const eerste = FB.motor.beoordeel(casus.feiten);
    const tweede = FB.motor.beoordeel(casus.feiten);
    eq("assen", eerste.assen, tweede.assen);
    eq("pad", eerste.pad, tweede.pad);
    eq("regelsetversie vastgelegd", typeof eerste.regelsetVersie, "string");
  });

  // ── Vragenlijst ────────────────────────────────────────────────────────
  test("Vragenlijst stap voor stap", (eq) => {
    const leeg = FB.vragen.zichtbareVragen({}, FB.feiten.afleiden({}));
    eq("eerste vraag", leeg.volgende.id, "jaar");
    const f = { jaar: "2022", belastingplicht: "binnenlands", documentsoort: "geen", aanslag: "definitief" };
    const stap = FB.vragen.zichtbareVragen(f, FB.feiten.afleiden(f));
    eq("na aanslag: dagtekening", stap.volgende.id, "dagtekening");
    eq("bezwaarvraag nog niet getoond", stap.lijst.some((item) => item.vraag.id === "bezwaar"), false);
  });

  test("Documentsoort is de eerste vraag na de dossiergegevens", (eq) => {
    const f = { jaar: "2024", belastingplicht: "binnenlands" };
    eq("volgende", FB.vragen.zichtbareVragen(f, FB.feiten.afleiden(f)).volgende.id, "documentsoort");
    const geen = { ...f, documentsoort: "geen" };
    eq("bij geen document: geen ontvangstvragen", FB.vragen.zichtbareVragen(geen, FB.feiten.afleiden(geen)).volgende.id, "aanslag");
  });

  test("Ontvangstvragen dynamisch per kanaal", (eq) => {
    const basis = { jaar: "2024", belastingplicht: "binnenlands", documentsoort: "bezwaarschrift", stukOntvangst: "2026-10-02" };
    const zicht = (f) => FB.vragen.zichtbareVragen(f, FB.feiten.afleiden(f));
    const ids = (f) => zicht(f).lijst.map((item) => item.vraag.id);
    eq("na ontvangstdatum: kanaal", zicht(basis).volgende.id, "kanaal");
    const digitaal = { ...basis, kanaal: "digitaal" };
    eq("digitaal: geen verzenddatum", ids(digitaal).includes("verzendStatus"), false);
    eq("digitaal: volgende is elders ingediend", zicht(digitaal).volgende.id, "eldersIngediend");
    const post = { ...basis, kanaal: "post" };
    eq("post: verzenddatum gevraagd", zicht(post).volgende.id, "verzendStatus");
    const postDatum = { ...post, verzendStatus: "datum" };
    eq("datum gekozen: kalender", zicht(postDatum).volgende.id, "verzendDatum");
    const postMetDatum = { ...postDatum, verzendDatum: "2026-09-25" };
    eq("daarna: aantoonbaar", zicht(postMetDatum).volgende.id, "verzendAantoonbaar");
    const onbekend = { ...post, verzendStatus: "?" };
    eq("onbekend: geen kalender", ids(onbekend).includes("verzendDatum"), false);
    const terugNaarDigitaal = FB.vragen.opschonen({ ...postMetDatum, verzendAantoonbaar: "ja", kanaal: "digitaal" });
    eq("kanaal digitaal: verzenddatum gewist", terugNaarDigitaal.verzendDatum, undefined);
    eq("kanaal digitaal: aantoonbaar gewist", terugNaarDigitaal.verzendAantoonbaar, undefined);
    const elders = { ...digitaal, eldersIngediend: "ja" };
    eq("bezwaarschrift elders: datum gevraagd", zicht(elders).volgende.id, "eldersDatum");
    const owrElders = { ...elders, documentsoort: "owr" };
    eq("OWR elders: geen datum (art. 6:15 geldt niet)", ids(owrElders).includes("eldersDatum"), false);
    const aanvulling = { ...basis, documentsoort: "aanvullende-motivering", kanaal: "digitaal", eldersIngediend: "nee" };
    eq("aanvullende motivering: vraag 'aanvulling' vervalt", ids(aanvulling).includes("aanvulling"), false);
  });

  test("Termijnen per documentsoort", (eq) => {
    const herziening = FB.motor.beoordeel({ peildatum: "2026-11-21", jaar: "2025", aanslag: "voorlopig", documentsoort: "herziening-voorlopige-aanslag", stukOntvangst: "2026-11-02", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee" });
    eq("herziening: redelijke termijn uiterlijk acht weken (art. 4:13 Awb)", herziening.afgeleid.herziening.redelijkUiterlijk, "2026-12-28");
    const ingebreke = FB.motor.beoordeel({ peildatum: "2026-11-21", jaar: "2024", aanslag: "definitief", dagtekening: "2026-08-14", uitreikingLater: "nee", bezwaar: "ja", bezwaarOntvangst: "2026-09-10", bezwaarAfloop: "loopt", documentsoort: "ingebrekestelling", stukOntvangst: "2026-11-20", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "ja", beslistermijnVerstreken: "ja" });
    eq("ingebrekestelling: eerste dwangsomdag (art. 4:17 lid 3 Awb)", ingebreke.afgeleid.ingebreke.eersteDwangsomdag, "2026-12-04");
    eq("ingebrekestelling: uiterlijk beslissen", ingebreke.afgeleid.ingebreke.beslisUiterlijk, "2026-12-03");
    eq("indicatieve beslistermijn bezwaar (art. 7:10 Awb)", ingebreke.afgeleid.beslistermijnBezwaar, "2026-11-06");
    const massaal = FB.motor.beoordeel({ peildatum: "2022-01-10", jaar: "2018", aanslag: "definitief", dagtekening: "2019-06-14", uitreikingLater: "nee", bezwaar: "ja", bezwaarOntvangst: "2019-07-01", massaalBezwaar: "ja", bezwaarAfloop: "loopt", documentsoort: "ingebrekestelling", stukOntvangst: "2022-01-05", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "ja", beslistermijnVerstreken: "ja" });
    const ids = massaal.toegepast.map((t) => t.regel.rule_id);
    eq("massaal bezwaar: geen dwangsomberekening", ids.includes("DOC-030"), false);
    eq("massaal bezwaar: juridische controle", ids.includes("DOC-032"), true);
    const legacy = FB.feiten.afleiden({ jaar: "2022", stuk: "owr", stukOntvangst: "2026-11-01" });
    eq("oud dossier met 'stuk' blijft werken", legacy.documentsoort, "owr");
  });

  test("Zevendagenregel: voorbeeld en reikwijdte", (eq) => {
    // Voorbeeld: uiterste bezwaardatum 21-04-2026, verzonden 20-04-2026, ontvangen 24-04-2026 → tijdig.
    const bezwaar = FB.motor.beoordeel({ peildatum: "2026-05-01", jaar: "2025", aanslag: "definitief", dagtekening: "2026-03-10", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "bezwaarschrift", stukOntvangst: "2026-04-24", kanaal: "post", verzendStatus: "datum", verzendDatum: "2026-04-20", verzendAantoonbaar: "ja", eldersIngediend: "nee", aanvulling: "nee" });
    eq("einde bezwaartermijn", bezwaar.afgeleid.bezwaarTermijn.einde, "2026-04-21");
    eq("tijdig via post", bezwaar.afgeleid.bezwaar.tijdigViaPost, true);
    // Niet automatisch op een door de inspecteur gestelde termijn.
    const motivering = FB.motor.beoordeel({ peildatum: "2026-11-21", jaar: "2024", aanslag: "definitief", dagtekening: "2026-08-14", uitreikingLater: "nee", bezwaar: "ja", bezwaarOntvangst: "2026-09-10", bezwaarAfloop: "loopt", documentsoort: "aanvullende-motivering", stukOntvangst: "2026-11-04", kanaal: "post", verzendStatus: "datum", verzendDatum: "2026-10-30", verzendAantoonbaar: "ja", eldersIngediend: "nee", gesteldeTermijn: "2026-11-01" });
    eq("gestelde termijn: niet tijdig via post", motivering.afgeleid.gesteld.tijdig, false);
    eq("verzenddatum onderzoeken", motivering.toegepast.some((t) => t.regel.rule_id === "DOC-016"), true);
  });

  test("Vijfjaarsgrens: voorlopig termijnoordeel en uitzonderingen", (eq) => {
    const basis = { peildatum: "2027-01-05", jaar: "2021", aanslag: "definitief", dagtekening: "2023-03-10", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "owr", stukOntvangst: "2027-01-04", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", eerderVerzoek: "nee" };
    const code = (f) => FB.feiten.afleiden(f).termijnoordeel.code;
    const regels = (f) => FB.motor.beoordeel(f).toegepast.map((t) => t.regel.rule_id);
    eq("buiten grens zonder aanwijzing", code(basis), "BUITEN_GRENS");
    eq("buiten grens: afwijzing", regels(basis).includes("ALG-031"), true);
    const aanvulling = { ...basis, aanvulling: "ja" };
    eq("aanvulling: eerdere indiening onderzoeken", code(aanvulling), "EERDERE_INDIENING");
    eq("aanvulling: geen afwijzing", regels(aanvulling).includes("ALG-031"), false);
    eq("aanvulling: onderzoeksregel", regels(aanvulling).includes("DOC-100"), true);
    eq("aanvulling: vermindering onzeker", FB.motor.beoordeel(aanvulling).assen.vermindering, "ONZEKER");
    const post = { ...basis, kanaal: "post", verzendStatus: "datum", verzendDatum: "2026-12-30", verzendAantoonbaar: "ja" };
    eq("verzonden vóór de grens: verzenddatum onderzoeken", code(post), "VERZENDDATUM");
    eq("verzonden vóór de grens: geen afwijzing", regels(post).includes("ALG-031"), false);
    const elders = { ...basis, eldersIngediend: "ja" };
    eq("elders ingediend: doorzendplicht onderzoeken", code(elders), "DOORZENDING");
    const binnen = { ...basis, peildatum: "2026-11-21", stukOntvangst: "2026-11-15" };
    eq("binnen grens", code(binnen), "BINNEN_GRENS");
    eq("urgentie: dagen tot de grens", FB.feiten.afleiden(binnen).termijnoordeel.urgent, 40);
    eq("ontvangstdatum onbekend", code({ ...basis, stukOntvangst: "?" }), "ONTVANGST_ONBEKEND");
    eq("geen jaar", code({ ...basis, jaar: undefined }), "ONVOLDOENDE_GEGEVENS");
    eq("ingebrekestelling: n.v.t.", code({ ...basis, documentsoort: "ingebrekestelling" }), "NVT");
    // Voorbeeld: 2020, eerder verzoek 15-12-2025, OWR 10-09-2026.
    const eerder = FB.testcasussen.find((c) => c.feiten.eerderVerzoekDatum === "2025-12-15");
    eq("eerder verzoek: eerdere indiening onderzoeken", FB.feiten.afleiden(eerder.feiten).termijnoordeel.code, "EERDERE_INDIENING");
  });

  // ── Eerder verzoek en eerdere procedure (T01–T12, belastingjaar 2020) ──────────
  // Fictief dossier: definitieve aanslag 2020, geen bezwaar, onherroepelijk; reguliere
  // vijfjaarsgrens 31-12-2025. Gesimuleerde beoordelingsdatum 07-12-2026.
  const T = { peildatum: "2026-12-07", jaar: "2020", belastingplicht: "binnenlands", aanslag: "definitief", dagtekening: "2021-11-26", uitreikingLater: "nee", bezwaar: "nee", documentsoort: "owr", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", eerderVerzoek: "ja", eerderVerzoekDatum: "2025-12-15", uitnodiging: "nee" };
  const afgewezen = { ...T, eerderVerzoekStatus: "afgewezen", beschikkingDagtekening: "2026-02-10", beschikkingLater: "nee" };
  const ep = (f) => {
    const r = FB.motor.beoordeel(f);
    return { r, a: r.afgeleid, route: r.afgeleid.eerder.route, regels: r.toegepast.map((t) => t.regel.rule_id), code: r.afgeleid.termijnoordeel.code };
  };
  const geenAfwijzing = (eq, label, x) => {
    eq(`${label}: geen ALG-031`, x.regels.includes("ALG-031"), false);
    eq(`${label}: geen definitieve uitkomst`, x.r.definitief, false);
  };

  test("T01 — eerder tijdig verzoek nog in behandeling: mogelijke aanvulling", (eq) => {
    const x = ep({ ...T, eerderVerzoekStatus: "behandeling", nieuwDoel: "aanvullen-verzoek", stukOntvangst: "2026-09-10" });
    eq("route", x.route, "AANVULLING_VERZOEK");
    eq("regel EP-001", x.regels.includes("EP-001"), true);
    eq("termijn via eerder verzoek", x.a.av.tijdig, true);
    eq("termijnoordeel", x.code, "EERDERE_INDIENING");
    eq("voorlopig", x.r.markeringen.includes("VOORLOPIG_OORDEEL"), true);
    eq("niet definitief", x.r.definitief, false);
  });

  test("T02 — afgewezen 10-02-2026, OWR 05-03-2026 betwist beschikking: mogelijk tijdig bezwaar", (eq) => {
    const x = ep({ ...afgewezen, beschikkingBezwaar: "nee", nieuwDoel: "beschikking", stukOntvangst: "2026-03-05" });
    eq("einde bezwaartermijn", x.a.eerder.beschikking.termijn.einde, "2026-03-24");
    eq("route", x.route, "BEZWAAR_TIJDIG");
    eq("regel EP-010", x.regels.includes("EP-010"), true);
    eq("procedure", x.r.assen.procedure, "BEZWAAR_BESCHIKKING");
    eq("termijnoordeel", x.code, "EERDERE_PROCEDURE");
    geenAfwijzing(eq, "T02", x);
  });

  test("T03 — OWR op de laatste dag (24-03-2026): mogelijk tijdig bezwaar", (eq) => {
    const x = ep({ ...afgewezen, beschikkingBezwaar: "nee", nieuwDoel: "beschikking", stukOntvangst: "2026-03-24" });
    eq("route", x.route, "BEZWAAR_TIJDIG");
    eq("laatste dag", x.a.eerder.bezwaarTijdigheid.laatsteDag, true);
    eq("stap noemt laatste dag", x.r.pad.some((p) => p.regel === "EP-010" && p.tekst.includes("laatste dag")), true);
  });

  test("T04 — OWR 25-03-2026: termijnoverschrijding, uitzonderingen onderzoeken", (eq) => {
    const x = ep({ ...afgewezen, beschikkingBezwaar: "nee", nieuwDoel: "beschikking", stukOntvangst: "2026-03-25" });
    eq("route", x.route, "BEZWAAR_TE_LAAT");
    eq("regel EP-011", x.regels.includes("EP-011"), true);
    eq("ontvankelijkheid niet vastgesteld", x.r.assen.ontvankelijkheid, "ONZEKER");
    eq("geen niet-ontvankelijkheid", x.r.assen.ontvankelijkheid === "NEE", false);
    eq("juridische controle", x.r.markeringen.includes("JURIDISCHE_CONTROLE_VEREIST"), true);
    eq("stap noemt 6:9, 6:11 en 6:15", ["6:9", "6:11", "6:15"].every((art) => x.r.pad.find((p) => p.regel === "EP-011").tekst.includes(art)), true);
    geenAfwijzing(eq, "T04", x);
  });

  test("T05 — bezwaar tegen beschikking loopt: mogelijke aanvulling op bezwaar", (eq) => {
    const x = ep({ ...afgewezen, beschikkingBezwaar: "loopt", nieuwDoel: "aanvullen-bezwaar", stukOntvangst: "2026-09-01" });
    eq("route", x.route, "AANVULLING_BEZWAAR");
    eq("regel EP-020", x.regels.includes("EP-020"), true);
    eq("procedure", x.r.assen.procedure, "BEZWAAR_BESCHIKKING");
    geenAfwijzing(eq, "T05", x);
  });

  test("T06 — procedure definitief afgesloten, nieuw verzoek: mogelijk herhaald verzoek buiten grens", (eq) => {
    const x = ep({ ...afgewezen, documentsoort: "ambtshalve-vermindering", beschikkingBezwaar: "nee", nieuwDoel: "opnieuw", stukOntvangst: "2026-09-01" });
    eq("procedure afgesloten", x.a.eerder.afgesloten, true);
    eq("route", x.route, "HERHAALD_VERZOEK");
    eq("regel EP-030", x.regels.includes("EP-030"), true);
    eq("termijnoverschrijding gesignaleerd", x.code, "BUITEN_GRENS");
    eq("voorlopig, niet definitief", x.r.definitief, false);
    eq("markering voorlopig", x.r.markeringen.includes("VOORLOPIG_OORDEEL"), true);
  });

  test("T07 — eerder verzoek volledig toegewezen: aanvullende bedoeling onderzoeken", (eq) => {
    const x = ep({ ...T, eerderVerzoekStatus: "toegewezen", nieuwDoel: "anders", stukOntvangst: "2026-09-01" });
    eq("route", x.route, "ONDERZOEK_TOEGEWEZEN");
    eq("regel EP-040", x.regels.includes("EP-040"), true);
    geenAfwijzing(eq, "T07", x);
  });

  test("T08 — eerder verzoek ingetrokken: gevolgen intrekking en nieuwe rechtsingang onderzoeken", (eq) => {
    const x = ep({ ...T, eerderVerzoekStatus: "ingetrokken", nieuwDoel: "anders", stukOntvangst: "2026-09-01" });
    eq("route", x.route, "ONDERZOEK_INGETROKKEN");
    eq("regel EP-041", x.regels.includes("EP-041"), true);
    geenAfwijzing(eq, "T08", x);
  });

  test("T09 — eerder verzoek en status onbekend: onvoldoende gegevens", (eq) => {
    const x = ep({ ...T, eerderVerzoek: "?", eerderVerzoekDatum: undefined, nieuwDoel: "?", stukOntvangst: "2026-09-01" });
    eq("route", x.route, "ONVOLDOENDE");
    eq("regel EP-050", x.regels.includes("EP-050"), true);
    eq("aanvullende informatie", x.r.markeringen.includes("AANVULLENDE_INFORMATIE_NODIG"), true);
    eq("ontbreekt: eerder verzoek", x.r.ontbreekt.some((o) => o.id === "eerderVerzoek"), true);
    geenAfwijzing(eq, "T09", x);
  });

  test("T10 — geen eerder verzoek: grens verstreken, uitzonderingen onderzoeken (voorlopig)", (eq) => {
    const x = ep({ ...T, eerderVerzoek: "nee", eerderVerzoekDatum: undefined, stukOntvangst: "2026-09-01" });
    eq("geen route", x.route, null);
    eq("termijnoordeel", x.code, "BUITEN_GRENS");
    eq("label", FB.uitkomsten.TERMIJN[x.code].label, "Ontvangstdatum buiten reguliere vijfjaarsgrens; uitzonderingen onderzoeken");
    eq("ALG-031 voorlopig", x.regels.includes("ALG-031"), true);
    eq("niet definitief", x.r.definitief, false);
    eq("markering voorlopig", x.r.markeringen.includes("VOORLOPIG_OORDEEL"), true);
  });

  test("T11 — afgewezen, OWR na latere uitnodiging: bijzondere route onderzoeken", (eq) => {
    const x = ep({ ...afgewezen, beschikkingBezwaar: "nee", nieuwDoel: "uitnodiging", uitnodiging: "ja", uitnodigingDatum: "2026-06-15", uitnodigingUiterste: "2026-08-31", uitnodigingUitstel: "nee", stukOntvangst: "2026-08-20" });
    eq("route", x.route, "UITNODIGING");
    eq("regel EP-060", x.regels.includes("EP-060"), true);
    eq("binnen reactiedatum brief", x.a.eerder.uitnodiging.binnen, true);
    eq("vaktechnische validatie", x.r.markeringen.includes("VAKTECHNISCHE_VALIDATIE"), true);
    eq("termijnoordeel", x.code, "UITNODIGING");
    geenAfwijzing(eq, "T11", x);
  });

  test("T12 — gedeeltelijk toegewezen 10-02-2026, OWR 05-03-2026 betwist beschikking: mogelijk tijdig bezwaar", (eq) => {
    const x = ep({ ...afgewezen, eerderVerzoekStatus: "deels", beschikkingBezwaar: "nee", nieuwDoel: "beschikking", stukOntvangst: "2026-03-05" });
    eq("route", x.route, "BEZWAAR_TIJDIG");
    eq("regel EP-010", x.regels.includes("EP-010"), true);
    geenAfwijzing(eq, "T12", x);
  });

  test("Termijncontrole beschikking: bekendmaking, post, Atw, doorzending", (eq) => {
    const basis = { ...afgewezen, beschikkingBezwaar: "nee", nieuwDoel: "beschikking" };
    const later = ep({ ...basis, beschikkingLater: "ja", beschikkingBekendmaking: "2026-02-17", stukOntvangst: "2026-03-25" });
    eq("latere bekendmaking: einde 31-03-2026", later.a.eerder.beschikking.termijn.einde, "2026-03-31");
    eq("latere bekendmaking: tijdig", later.route, "BEZWAAR_TIJDIG");
    const post = ep({ ...basis, kanaal: "post", verzendStatus: "datum", verzendDatum: "2026-03-23", verzendAantoonbaar: "ja", stukOntvangst: "2026-03-27" });
    eq("per post vóór einde verzonden: tijdig", post.route, "BEZWAAR_TIJDIG");
    eq("zevendagenregel toegepast", post.a.eerder.bezwaarTijdigheid.viaPost, true);
    const digitaal = ep({ ...basis, stukOntvangst: "2026-03-27" });
    eq("digitaal na einde: te laat", digitaal.route, "BEZWAAR_TE_LAAT");
    const atw = ep({ ...basis, beschikkingDagtekening: "2026-02-14", stukOntvangst: "2026-03-30" });
    eq("Atw: einde op zaterdag verschoven naar maandag", atw.a.eerder.beschikking.termijn.einde, "2026-03-30");
    eq("Atw: tijdig", atw.route, "BEZWAAR_TIJDIG");
    const elders = ep({ ...basis, eldersIngediend: "ja", eldersDatum: "2026-03-20", stukOntvangst: "2026-03-27" });
    eq("eerder elders ingediend (6:15): tijdig", elders.route, "BEZWAAR_TIJDIG");
    const onbekendePost = ep({ ...basis, kanaal: "post", verzendStatus: "?", stukOntvangst: "2026-03-27" });
    eq("verzenddatum onbekend: onvoldoende, geen oordeel", onbekendePost.route, "ONVOLDOENDE");
    const onbekendeBekendmaking = ep({ ...basis, beschikkingLater: "?", stukOntvangst: "2026-03-05" });
    eq("bekendmaking onbekend: aanname vastgelegd", onbekendeBekendmaking.r.aannames.some((x) => x.tekst.includes("beschikking op de dagtekening")), true);
    const binnenAnders = ep({ ...basis, nieuwDoel: "opnieuw", stukOntvangst: "2026-03-05" });
    eq("binnen termijn, doel 'opnieuw': kwalificatie onderzoeken", binnenAnders.route, "MOGELIJK_BEZWAAR");
  });

  test("Uitspraak op bezwaar tegen beschikking: gerechtelijke procedure en beroepstermijn", (eq) => {
    const basis = { ...afgewezen, beschikkingBezwaar: "uitspraak", beschikkingUitspraak: "2026-07-20", nieuwDoel: "anders" };
    eq("beroep loopt", ep({ ...basis, beschikkingBeroep: "loopt", stukOntvangst: "2026-09-01" }).route, "GERECHTELIJK");
    const termijn = ep({ ...basis, beschikkingBeroep: "nee", stukOntvangst: "2026-08-25" });
    eq("einde beroepstermijn", termijn.a.eerder.beroepTermijn.einde, "2026-08-31");
    eq("binnen beroepstermijn", termijn.route, "BEROEP_MOGELIJK");
    eq("na beroepstermijn: afgesloten", ep({ ...basis, beschikkingBeroep: "nee", stukOntvangst: "2026-09-10" }).route, "HERHAALD_VERZOEK");
    eq("procedure afgerond", ep({ ...basis, beschikkingBeroep: "afgerond", stukOntvangst: "2026-09-10" }).route, "HERHAALD_VERZOEK");
    eq("beroep onbekend", ep({ ...basis, beschikkingBeroep: "?", stukOntvangst: "2026-09-10" }).route, "ONVOLDOENDE");
  });

  test("E04 (P0) — eerdere indiening onbekend leidt niet tot afwijzing", (eq) => {
    const owr = ep({ peildatum: "2026-12-07", jaar: "2018", belastingplicht: "binnenlands", documentsoort: "owr", stukOntvangst: "2026-12-07", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", aanslag: "definitief", dagtekening: "2019-06-14", uitreikingLater: "nee", bezwaar: "nee", eerderVerzoek: "?", nieuwDoel: "?", uitnodiging: "nee" });
    eq("route onvoldoende", owr.route, "ONVOLDOENDE");
    eq("geen afwijzing", owr.r.assen.vermindering === "VERMINDERING_FORMEEL_NIET_MOGELIJK" && owr.regels.includes("ALG-031"), false);
    eq("aanvullende informatie", owr.r.markeringen.includes("AANVULLENDE_INFORMATIE_NODIG"), true);
    // Zonder nieuw document: 'onbekend' is geen 'geen verzoek'.
    const geen = ep({ peildatum: "2026-12-07", jaar: "2019", belastingplicht: "binnenlands", documentsoort: "geen", aanslag: "definitief", dagtekening: "2020-06-14", uitreikingLater: "nee", bezwaar: "nee", eerderVerzoek: "?" });
    eq("geen document: geen 'geen open procedure'", geen.regels.includes("ALG-032"), false);
    eq("geen document: niet definitief", geen.r.definitief, false);
  });

  test("Geen definitieve afwijzing of niet-ontvankelijkverklaring in deze fase", (eq) => {
    for (const casus of FB.testcasussen) {
      const r = FB.motor.beoordeel(casus.feiten);
      if (r.assen.vermindering === "VERMINDERING_FORMEEL_NIET_MOGELIJK" || r.assen.ontvankelijkheid === "NEE") eq(`${casus.id}: niet definitief`, r.definitief, false);
    }
  });

  test("Vragen eerder verzoek: plaats, volgorde, Onbekend en opschonen", (eq) => {
    const zicht = (f) => FB.vragen.zichtbareVragen(f, FB.feiten.afleiden(f));
    const naGrens = { jaar: "2020", belastingplicht: "binnenlands", documentsoort: "owr", stukOntvangst: "2026-09-01", kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee" };
    eq("na de grens: direct na vraag 2.5", zicht(naGrens).volgende.id, "eerderVerzoek");
    eq("groep", zicht(naGrens).volgende.groep, "Eerder verzoek en procedure");
    eq("ja: datum", zicht({ ...naGrens, eerderVerzoek: "ja" }).volgende.id, "eerderVerzoekDatum");
    eq("nee: uitnodiging", zicht({ ...naGrens, eerderVerzoek: "nee" }).volgende.id, "uitnodiging");
    const status = { ...naGrens, eerderVerzoek: "ja", eerderVerzoekDatum: "2025-12-15", eerderVerzoekStatus: "afgewezen" };
    eq("afgewezen: dagtekening beschikking", zicht(status).volgende.id, "beschikkingDagtekening");
    eq("in behandeling: geen beschikkingsvragen", zicht({ ...status, eerderVerzoekStatus: "behandeling" }).volgende.id, "nieuwDoel");
    const binnen = { ...naGrens, stukOntvangst: "2025-11-01" };
    eq("binnen de grens: geen vraag eerder verzoek in vraag 2", zicht(binnen).volgende.id, "aanslag");
    // Elke keuzevraag in dit blok kent 'Onbekend'; elke datumvraag een Onbekend-knop.
    for (const vraag of FB.vragen.VRAGEN.filter((v) => /^(eerderVerzoek|beschikking|nieuwDoel|uitnodiging)/.test(v.id) && !v.optioneel)) {
      if (vraag.type === "keuze") eq(`${vraag.id}: optie Onbekend`, vraag.opties.some((o) => o.waarde === "?"), true);
      if (vraag.type === "datum") eq(`${vraag.id}: Onbekend toegestaan`, Boolean(vraag.geenOnbekend), false);
    }
    // Verborgen antwoorden vervallen en beïnvloeden de uitkomst niet.
    const gewijzigd = FB.vragen.opschonen({ ...afgewezen, beschikkingBezwaar: "nee", nieuwDoel: "beschikking", stukOntvangst: "2026-03-05", eerderVerzoekStatus: "behandeling" });
    eq("status gewijzigd: dagtekening beschikking vervallen", gewijzigd.beschikkingDagtekening, undefined);
    eq("status gewijzigd: bezwaar beschikking vervallen", gewijzigd.beschikkingBezwaar, undefined);
    const terug = FB.vragen.opschonen({ ...T, eerderVerzoekStatus: "behandeling", nieuwDoel: "aanvullen-verzoek", stukOntvangst: "2025-11-01" });
    eq("datum binnen de grens: bedoeling vervallen", terug.nieuwDoel, undefined);
    eq("datum binnen de grens: uitnodiging vervallen", terug.uitnodiging, undefined);
    // Zonder nieuw document staat de vraag op de oude plaats, na aanslag en bezwaar.
    const geenDoc = { jaar: "2022", belastingplicht: "binnenlands", documentsoort: "geen", aanslag: "definitief", dagtekening: "2023-09-15", uitreikingLater: "nee", bezwaar: "nee" };
    const lijst = zicht(geenDoc).lijst.map((item) => item.vraag.id);
    eq("geen document: eerder verzoek na de bezwaarvraag", lijst.indexOf("eerderVerzoek") > lijst.indexOf("bezwaar"), true);
  });

  test("Verborgen antwoorden tellen niet mee", (eq) => {
    const f = { jaar: "2022", aanslag: "geen", dagtekening: "2023-09-15", bezwaar: "ja" };
    const schoon = FB.vragen.opschonen(f);
    eq("dagtekening verwijderd", schoon.dagtekening, undefined);
    eq("bezwaar verwijderd", schoon.bezwaar, undefined);
    eq("aanslag behouden", schoon.aanslag, "geen");
  });

  test("Testcasussen doorlopen de vragenlijst volledig", (eq) => {
    for (const casus of FB.testcasussen.filter((item) => !item.alleenMotor)) {
      const schoon = FB.vragen.opschonen(casus.feiten);
      const stap = FB.vragen.zichtbareVragen(schoon, FB.feiten.afleiden(schoon));
      if (!stap.compleet) eq(`${casus.id}: open vraag`, stap.volgende.id, null);
    }
  });

  // ── Rapportage ────────────────────────────────────────────────────────
  const geslaagd = resultaten.filter((r) => !r.fouten.length).length;
  const samenvatting = `${geslaagd} van ${resultaten.length} tests geslaagd`;
  if (typeof document !== "undefined" && document.body) {
    const uitvoer = document.getElementById("uitvoer");
    uitvoer.innerHTML = `<p class="${geslaagd === resultaten.length ? "ok" : "fout"}"><strong>${samenvatting}</strong></p>`
      + resultaten.map((r) => `<div class="${r.fouten.length ? "fout" : "ok"}">${r.fouten.length ? "✕" : "✓"} ${r.naam}${r.fouten.map((f) => `<div class="detail">${f}</div>`).join("")}</div>`).join("");
  } else if (typeof print === "function") {
    for (const r of resultaten) {
      print(`${r.fouten.length ? "✕" : "✓"} ${r.naam}`);
      for (const f of r.fouten) print(`    ${f}`);
    }
    print(samenvatting);
  }
  window.FB_TESTRESULTAAT = { geslaagd, totaal: resultaten.length };
})();
