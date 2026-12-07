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
    const geenDoc = { jaar: "2022", belastingplicht: "binnenlands", documentsoort: "geen", aanslag: "definitief", aanslagVerminderd: "nee", andereBesluiten: "nee", dagtekening: "2023-09-15", uitreikingLater: "nee", bezwaar: "nee" };
    const lijst = zicht(geenDoc).lijst.map((item) => item.vraag.id);
    eq("geen document: eerder verzoek na de bezwaarvraag", lijst.indexOf("eerderVerzoek") > lijst.indexOf("bezwaar"), true);
  });

  test("Verborgen antwoorden tellen niet mee", (eq) => {
    const f = { jaar: "2022", aanslag: "aangifte", dagtekening: "2023-09-15", bezwaar: "ja" };
    const schoon = FB.vragen.opschonen(f);
    eq("dagtekening verwijderd", schoon.dagtekening, undefined);
    eq("bezwaar verwijderd", schoon.bezwaar, undefined);
    eq("aanslag behouden", schoon.aanslag, "aangifte");
  });

  test("Testcasussen doorlopen de vragenlijst volledig", (eq) => {
    for (const casus of FB.testcasussen.filter((item) => !item.alleenMotor)) {
      const schoon = FB.vragen.opschonen(casus.feiten);
      const stap = FB.vragen.zichtbareVragen(schoon, FB.feiten.afleiden(schoon));
      if (!stap.compleet) eq(`${casus.id}: open vraag`, stap.volgende.id, null);
    }
  });

  // ── Vraag 3: aanslagstatus en aanslaggegevens (A01–A24) ─────────────────────
  // Fictieve dossiers, belastingjaar 2021 (vijfjaarsgrens 31-12-2026), gesimuleerde
  // beoordelingsdatum 07-12-2026. Bekendmaking op de dagtekening, tenzij anders vermeld.
  const P3 = { peildatum: "2026-12-07", jaar: "2021", belastingplicht: "binnenlands" };
  const DEF = { ...P3, aanslag: "definitief", dagtekening: "2026-10-15", uitreikingLater: "nee", bezwaar: "nee", aanslagVerminderd: "nee", andereBesluiten: "nee" };
  const DOC = (soort, ontvangst, extra = {}) => ({ documentsoort: soort, stukOntvangst: ontvangst, kanaal: "digitaal", eldersIngediend: "nee", aanvulling: "nee", ...extra });
  const BZW = (ontvangst, extra = {}) => ({ ...DEF, ...DOC("bezwaarschrift", ontvangst), ...extra });
  const as3 = (f) => {
    const r = FB.motor.beoordeel(f);
    const a = r.afgeleid;
    return { r, a, regels: r.toegepast.map((t) => t.regel.rule_id), b: (id) => a.besluiten.find((x) => x.id === id), pad: (id) => r.pad.find((p) => p.regel === id)?.tekst || "" };
  };
  const zicht3 = (f) => FB.vragen.zichtbareVragen(f, FB.feiten.afleiden(f));
  const ids3 = (f) => zicht3(f).lijst.map((item) => item.vraag.id);
  const AFWIJZING = { id: "r1", jaar: 2021, soort: "afwijzing-av", kenmerk: "AV-0001 (fictief)", dagtekening: "2026-11-02", bekendmaking: "", eerderRechtsmiddel: "", procedurestatus: "geen", relatie: "aanslag", bezwaarVatbaar: "" };
  const alleA = [];
  const a3 = (label, f) => {
    const x = as3(f);
    alleA.push({ label, x });
    return x;
  };

  test("A01 — geen aangifte en geen aanslag: aangifte- of aanslagroute onderzoeken", (eq) => {
    const x = a3("A01", { ...P3, aanslag: "geen-aangifte", aangifteUitgenodigd: "ja", ambtshalveAanslag: "nee", aangiftetermijnVerstreken: "nee", aangifteUitstel: "nee", ...DOC("owr", "2026-11-02") });
    eq("regel AS-001", x.regels.includes("AS-001"), true);
    eq("signalering", x.pad("AS-001").includes("binnen de aangifte- of aanslagregeling"), true);
    eq("procedure", x.r.assen.procedure, "AANSLAGREGELING");
    eq("geen besluiten", x.a.besluiten.length, 0);
  });

  test("A02 — aangifte ingediend, geen aanslag: mogelijke verwerking binnen aanslagregeling", (eq) => {
    const x = a3("A02", { ...P3, aanslag: "aangifte", aangifteOntvangst: "2022-04-20", gewijzigdeAangifte: "nee", aangifteInBehandeling: "ja", ...DOC("owr", "2026-11-02") });
    eq("regel AS-010", x.regels.includes("AS-010"), true);
    eq("signalering", x.pad("AS-010").includes("binnen de lopende aanslagregeling"), true);
    eq("aangiftedatum in de stap", x.pad("AS-010").includes("20-04-2022"), true);
    // Is het document zelf de aangifte, dan wordt de ontvangstdatum niet opnieuw gevraagd.
    eq("geen dubbele vraag", ids3({ ...P3, ...DOC("aangifte", "2022-04-20"), aanslag: "aangifte" }).includes("aangifteOntvangst"), false);
  });

  test("A03 — alleen voorlopige aanslag: herzieningsroute onderzoeken", (eq) => {
    const x = a3("A03", { ...P3, aanslag: "voorlopig", voorlopigDagtekening: "2022-02-10", voorlopigHerzien: "nee", herzieningVerzocht: "nee", alsnogDefinitief: "nee", andereBesluiten: "nee", ...DOC("bezwaarschrift", "2026-11-02") });
    eq("regel AS-020", x.regels.includes("AS-020"), true);
    eq("signalering", x.pad("AS-020").includes("herzieningsroute"), true);
    eq("geen bezwaartermijn definitieve aanslag", x.a.bezwaarTermijn, null);
    eq("voorlopige aanslag niet voor bezwaar vatbaar", x.b("voorlopig").signaal.code, "NIET_VATBAAR");
    eq("geen termijn", x.b("voorlopig").termijn, null);
  });

  test("A04 — aanslag 15-10-2026, bezwaar 20-11-2026: binnen reguliere bezwaartermijn", (eq) => {
    const x = a3("A04", BZW("2026-11-20"));
    const t = x.b("aanslag").termijn;
    eq("aanvang", t.aanvang, "2026-10-16");
    eq("uiterste bezwaardatum", t.einde, "2026-11-26");
    eq("gelijk aan bestaande termijnberekening", t.einde, x.a.bezwaarTermijn.einde);
    eq("signalering", x.b("aanslag").signaal.code, "BINNEN");
    eq("kleur", x.b("aanslag").signaal.kleur, "groen");
    eq("regel AS-031", x.regels.includes("AS-031"), true);
  });

  test("A05 — bezwaar ontvangen 26-11-2026: binnen reguliere bezwaartermijn (laatste dag)", (eq) => {
    const x = a3("A05", BZW("2026-11-26"));
    eq("signalering", x.b("aanslag").signaal.code, "BINNEN");
    eq("laatste dag", x.b("aanslag").signaal.tekst.includes("laatste dag"), true);
  });

  test("A06 — bezwaar ontvangen 27-11-2026: reguliere termijn verstreken; uitzonderingen onderzoeken", (eq) => {
    const x = a3("A06", BZW("2026-11-27"));
    const s = x.b("aanslag").signaal;
    eq("signalering", s.code, "VERSTREKEN");
    eq("kleur", s.kleur, "oranje");
    eq("verschoonbaarheid onderzoeken", s.tekst.includes("tijdigheid en verschoonbaarheid onderzoeken"), true);
    eq("binnen vijfjaarsgrens: ambtshalve route", s.tekst.includes("mogelijke ambtshalve route"), true);
    eq("geen niet-ontvankelijkverklaring", x.r.assen.ontvankelijkheid === "NEE" && x.r.definitief, false);
  });

  test("A07 — aanslag 15-10-2026, bekendgemaakt 20-10-2026: uiterste bezwaardatum 01-12-2026", (eq) => {
    const x = a3("A07", { ...DEF, uitreikingLater: "ja", uitreikingDatum: "2026-10-20" });
    eq("aanvang", x.b("aanslag").termijn.aanvang, "2026-10-21");
    eq("uiterste datum", x.b("aanslag").termijn.einde, "2026-12-01");
    eq("vanaf bekendmaking", x.b("aanslag").termijn.startBron, "bekendmaking");
  });

  test("A08 — ter post 26-11-2026, ontvangen 03-12-2026: tijdig indien toepasselijkheid en verzenddatum vaststaan", (eq) => {
    const x = a3("A08", BZW("2026-12-03", { kanaal: "post", verzendStatus: "datum", verzendDatum: "2026-11-26", verzendAantoonbaar: "ja" }));
    const s = x.b("aanslag").signaal;
    eq("signalering", s.code, "BINNEN_POST");
    eq("voorwaardelijk", s.tekst.includes("indien terpostbezorging en verzenddatum vaststaan"), true);
    eq("feiten noemen verzenddatum", s.feiten.some((item) => item.includes("26-11-2026")), true);
  });

  test("A09 — ter post 26-11-2026, ontvangen 04-12-2026: buiten zevendagenregel; uitzonderingen onderzoeken", (eq) => {
    const x = a3("A09", BZW("2026-12-04", { kanaal: "post", verzendStatus: "datum", verzendDatum: "2026-11-26", verzendAantoonbaar: "ja" }));
    eq("signalering", x.b("aanslag").signaal.code, "VERSTREKEN");
    eq("regel AS-032", x.regels.includes("AS-032"), true);
  });

  test("A10 — definitieve aanslag met onbekende dagtekening: geen definitieve termijnberekening", (eq) => {
    const x = a3("A10", BZW("2026-11-20", { dagtekening: "?" }));
    eq("termijn niet berekend", x.b("aanslag").termijn.ontbreekt, "dagtekening");
    eq("signalering", x.b("aanslag").signaal.tekst, "Dagtekening onbekend: geen definitieve termijnberekening");
    eq("regel AS-033", x.regels.includes("AS-033"), true);
    eq("niet definitief", x.r.definitief, false);
    eq("dagtekening kent Onbekend", Boolean(FB.vragen.VRAGEN.find((v) => v.id === "dagtekening").geenOnbekend), false);
  });

  const NAV = { ...P3, aanslag: "navordering", dagtekening: "2023-03-10", uitreikingLater: "nee", bezwaar: "nee", navDagtekening: "2026-10-15", navLater: "nee", navMeerdere: "nee", navBox3: "ja", navBezwaar: "nee", andereBesluiten: "nee" };

  test("A11 — oorspronkelijke aanslag buiten, navorderingsaanslag binnen eigen termijn: afzonderlijke signaleringen", (eq) => {
    const x = a3("A11", { ...NAV, ...DOC("bezwaarschrift", "2026-11-20"), doelBesluit: "b:navordering" });
    eq("termijn oorspronkelijke aanslag", x.b("aanslag").termijn.einde, "2023-04-21");
    eq("termijn navorderingsaanslag", x.b("navordering").termijn.einde, "2026-11-26");
    eq("oorspronkelijke aanslag: verstreken, niet heropend", x.b("aanslag").signaal.code, "VERSTREKEN_ANDER_BESLUIT");
    eq("oorspronkelijke aanslag: grijs", x.b("aanslag").signaal.kleur, "grijs");
    eq("navordering: binnen", x.b("navordering").signaal.code, "BINNEN");
    eq("bezwaarroute navordering", x.b("navordering").signaal.tekst.includes("bezwaarroute tegen de navorderingsaanslag"), true);
    eq("document geen bezwaar tegen oorspronkelijke aanslag", x.a.bezwaar.viaDocument, false);
    eq("regel AS-045", x.regels.includes("AS-045"), true);
    eq("procedure", x.r.assen.procedure, "BESLUIT_ROUTE");
    eq("geen heropening", x.pad("AS-040").includes("opent niet automatisch opnieuw de bezwaartermijn"), true);
    eq("geen conflicten", x.r.conflicten.length, 0);
    eq("vraag doelBesluit getoond", ids3({ ...NAV, ...DOC("bezwaarschrift", "2026-11-20") }).includes("doelBesluit"), true);
  });

  test("A12 — navorderingsaanslag zonder box 3-correctie: reikwijdte bezwaar onderzoeken", (eq) => {
    const x = a3("A12", { ...NAV, navBox3: "nee", ...DOC("bezwaarschrift", "2026-11-20"), doelBesluit: "b:navordering" });
    eq("regel AS-041", x.regels.includes("AS-041"), true);
    eq("vaktechnische validatie", x.r.markeringen.includes("VAKTECHNISCHE_VALIDATIE"), true);
    eq("signalering", x.pad("AS-041").includes("reikwijdte van het mogelijke bezwaar"), true);
  });

  test("A13 — aanslag eerder verminderd: geen automatische heropening oorspronkelijke bezwaartermijn", (eq) => {
    const VERM = { ...P3, aanslag: "verminderd", dagtekening: "2023-03-10", uitreikingLater: "nee", bezwaar: "nee", verminderingDagtekening: "2026-10-15", verminderingAanleiding: "ambtshalve", verminderingOmvang: "gedeeltelijk", verminderingGeschil: "nee", verminderingBeschikking: "ja", andereBesluiten: "nee" };
    const x = a3("A13", { ...VERM, ...DOC("bezwaarschrift", "2026-11-20"), doelBesluit: "b:aanslag" });
    eq("termijn oorspronkelijke aanslag ongewijzigd", x.b("aanslag").termijn.einde, "2023-04-21");
    eq("oorspronkelijke aanslag: verstreken", x.b("aanslag").signaal.code, "VERSTREKEN");
    eq("verminderingsbeschikking eigen termijn", x.b("vermindering").termijn.einde, "2026-11-26");
    eq("regel AS-050", x.regels.includes("AS-050"), true);
    eq("tekst", x.pad("AS-050").includes("opent niet automatisch een nieuwe bezwaartermijn tegen de oorspronkelijke aanslag"), true);
    eq("voorlopig", x.r.markeringen.includes("VOORLOPIG_OORDEEL"), true);
    // Vatbaarheid onbekend: geen termijn toepassen zonder grondslag.
    const onbekend = as3({ ...VERM, verminderingAanleiding: "rechter", verminderingBeschikking: "?" });
    eq("vatbaarheid nader: geen termijn", onbekend.b("vermindering").termijn, null);
    eq("vatbaarheid nader: signalering", onbekend.b("vermindering").signaal.code, "NADER");
  });

  test("A14 — eerder ambtshalve verzoek afgewezen: afzonderlijke bezwaartermijn tegen afwijzende beschikking", (eq) => {
    const x = a3("A14", { ...BZW("2026-12-04"), besluiten: [AFWIJZING], doelBesluit: "b:r1" });
    eq("termijn afwijzende beschikking", x.b("r1").termijn.einde, "2026-12-14");
    eq("termijn aanslag apart", x.b("aanslag").termijn.einde, "2026-11-26");
    eq("beschikking: binnen", x.b("r1").signaal.code, "BINNEN");
    eq("aanslag: verstreken, niet heropend", x.b("aanslag").signaal.code, "VERSTREKEN_ANDER_BESLUIT");
    eq("grondslag 9.6 lid 5", x.b("r1").signaal.grondslag.includes("Art. 9.6 lid 5 Wet IB 2001"), true);
    eq("document gericht tegen beschikking", x.a.doel.besluit.id, "r1");
  });

  test("A15 — meerdere navorderingsaanslagen: iedere aanslag afzonderlijk registreren", (eq) => {
    const zonder = a3("A15a", { ...NAV, navMeerdere: "ja" });
    eq("regel AS-042", zonder.regels.includes("AS-042"), true);
    eq("registratie ontbreekt", zonder.r.ontbreekt.some((item) => item.id === "besluiten"), true);
    const nav2 = { id: "n2", jaar: 2021, soort: "navordering", kenmerk: "NAV-2 (fictief)", dagtekening: "2026-09-01", procedurestatus: "geen", relatie: "aanslag" };
    const met = a3("A15b", { ...NAV, navMeerdere: "ja", besluiten: [nav2] });
    eq("geen ontbrekende registratie", met.r.ontbreekt.some((item) => item.id === "besluiten"), false);
    eq("twee navorderingsaanslagen", met.a.besluiten.filter((b) => b.soort === "navordering").length, 2);
    eq("eigen termijn tweede navordering", met.b("n2").termijn.einde, "2026-10-13");
    eq("eigen termijn eerste navordering", met.b("navordering").termijn.einde, "2026-11-26");
  });

  test("A16 — lopend bezwaar tegen definitieve aanslag: mogelijke aanvulling op bestaand bezwaar", (eq) => {
    const x = a3("A16", { ...DEF, bezwaar: "ja", bezwaarOntvangst: "2026-11-01", bezwaarAfloop: "loopt", ...DOC("algemene-brief", "2026-12-01") });
    eq("signalering", x.b("aanslag").signaal.code, "LOPEND");
    eq("tekst", x.b("aanslag").signaal.tekst, "Bezwaar loopt: mogelijke aanvulling op bestaand bezwaar");
    eq("regel AS-034", x.regels.includes("AS-034"), true);
    eq("procedure", x.r.assen.procedure, "BEZWAAR_IN_BEHANDELING");
  });

  test("A17 — aanslagstatus onbekend: dossieronderzoek noodzakelijk", (eq) => {
    const x = a3("A17", { ...P3, aanslag: "?", ...DOC("owr", "2026-11-02") });
    eq("regel AS-060", x.regels.includes("AS-060"), true);
    eq("tekst", x.pad("AS-060"), "Onvoldoende gegevens om de toepasselijke formele behandelroute en termijnen vast te stellen. Aanvullend dossieronderzoek noodzakelijk.");
    eq("aanvullende informatie", x.r.markeringen.includes("AANVULLENDE_INFORMATIE_NODIG"), true);
    eq("niet definitief", x.r.definitief, false);
    eq("Onbekend is een antwoord", zicht3({ ...P3, aanslag: "?", documentsoort: "geen" }).lijst.find((item) => item.vraag.id === "aanslag").beantwoord, true);
  });

  test("A18 — dagtekening wijzigen: alle afhankelijke termijnen opnieuw berekend", (eq) => {
    const voor = as3(BZW("2026-11-20"));
    const na = a3("A18", BZW("2026-11-20", { dagtekening: "2026-10-01" }));
    eq("vooraf", voor.b("aanslag").termijn.einde, "2026-11-26");
    eq("daarna", na.b("aanslag").termijn.einde, "2026-11-12");
    eq("bestaande termijn ook", na.a.bezwaarTermijn.einde, "2026-11-12");
    eq("signalering opnieuw", na.b("aanslag").signaal.code, "VERSTREKEN");
    eq("bezwaar opnieuw beoordeeld", na.a.bezwaar.tijdig, false);
  });

  test("A19 — geregistreerd besluit verwijderen: bijbehorende signaleringen verdwijnen", (eq) => {
    const met = { ...BZW("2026-12-04"), besluiten: [AFWIJZING], doelBesluit: "b:r1" };
    const zonder = FB.vragen.opschonen({ ...met, besluiten: [] });
    eq("verwijzing naar verwijderd besluit vervalt", zonder.doelBesluit, undefined);
    const x = a3("A19", zonder);
    eq("besluit weg", x.b("r1"), undefined);
    eq("geen route via dat besluit", x.regels.includes("AS-045"), false);
    eq("geen signalering meer over dat besluit", x.r.pad.some((p) => p.tekst.includes("afwijzing ambtshalve verzoek")), false);
  });

  test("A20 — belastingjaar wijzigen: jaargegevens herladen, onverenigbare besluitgegevens gesignaleerd", (eq) => {
    const f = FB.vragen.opschonen({ ...BZW("2026-12-04"), besluiten: [AFWIJZING], doelBesluit: "b:r1", jaar: "2022" });
    const x = a3("A20", f);
    eq("jaargegevens 2022", x.r.config.jaar, 2022);
    eq("vijfjaarsgrens herberekend", x.a.av.einde, "2027-12-31");
    eq("besluit onverenigbaar", x.b("r1").onverenigbaar.length > 0, true);
    eq("telt niet mee", x.b("r1").telt, false);
    eq("signaal", x.r.signalen.some((s) => s.regel === "AS-080" && s.tekst.includes("belastingjaar 2021")), true);
    eq("doelvraag vervalt", f.doelBesluit, undefined);
  });

  test("A21 — status van definitief naar voorlopig: irrelevante gegevens tellen niet meer mee", (eq) => {
    const ruw = { ...BZW("2026-11-20"), aanslag: "voorlopig", voorlopigDagtekening: "2022-02-10", voorlopigHerzien: "nee", herzieningVerzocht: "nee", alsnogDefinitief: "nee" };
    const schoon = FB.vragen.opschonen(ruw);
    eq("dagtekening definitieve aanslag vervallen", schoon.dagtekening, undefined);
    eq("bezwaarvraag vervallen", schoon.bezwaar, undefined);
    eq("vermindering-vraag vervallen", schoon.aanslagVerminderd, undefined);
    const x = a3("A21", ruw);
    eq("ook ongeschoond: geen bezwaartermijn", x.a.bezwaarTermijn, null);
    eq("geen besluit definitieve aanslag", x.b("aanslag"), undefined);
    eq("uitkomst gelijk met en zonder opschonen", FB.motor.beoordeel(schoon).assen, x.r.assen);
  });

  test("A22 — meerdere besluiten, document tegen onbekend besluit: nadere juridische kwalificatie", (eq) => {
    const x = a3("A22", { ...BZW("2026-12-04"), besluiten: [AFWIJZING], doelBesluit: "?" });
    eq("regel AS-070", x.regels.includes("AS-070"), true);
    eq("tekst", x.pad("AS-070").includes("Nadere juridische kwalificatie noodzakelijk"), true);
    eq("juridische controle", x.r.markeringen.includes("JURIDISCHE_CONTROLE_VEREIST"), true);
    eq("ontbreekt", x.r.ontbreekt.some((item) => item.id === "doelBesluit"), true);
    eq("per besluit een signalering", x.a.besluiten.filter((b) => b.telt).map((b) => b.signaal.code), ["VERSTREKEN", "BINNEN"]);
    eq("optie Onduidelijk", FB.vragen.optiesVan(FB.vragen.VRAGEN.find((v) => v.id === "doelBesluit"), {}, { besluiten: [] }).some((o) => o.waarde === "?" && o.label === "Onduidelijk"), true);
  });

  test("A23 — geen aangifte, wel ambtshalve vastgestelde definitieve aanslag: bezwaarroute onderzoeken", (eq) => {
    const f = { ...P3, aanslag: "geen-aangifte", aangifteUitgenodigd: "ja", ambtshalveAanslag: "ja", dagtekening: "2026-10-15", uitreikingLater: "nee", bezwaar: "nee", andereBesluiten: "nee", ...DOC("bezwaarschrift", "2026-11-20") };
    const x = a3("A23", f);
    eq("als definitieve aanslag geregistreerd", x.a.definitief, true);
    eq("label", x.b("aanslag").label, "Ambtshalve vastgestelde definitieve aanslag");
    eq("termijn", x.b("aanslag").termijn.einde, "2026-11-26");
    eq("signalering", x.b("aanslag").signaal.code, "BINNEN");
    eq("regel AS-002", x.regels.includes("AS-002"), true);
    eq("aangiftetermijnvragen niet meer gesteld", ids3(f).includes("aangiftetermijnVerstreken"), false);
    eq("dagtekeningvraag gesteld", ids3(f).includes("dagtekening"), true);
  });

  test("A24 — volledig toegewezen ambtshalve verzoek, later OWR: bijzondere box 3-route onderzoeken", (eq) => {
    const x = a3("A24", { ...T, eerderVerzoekStatus: "toegewezen", nieuwDoel: "anders", stukOntvangst: "2026-09-01" });
    eq("regel AS-051", x.regels.includes("AS-051"), true);
    eq("vaktechnische validatie", x.r.markeringen.includes("VAKTECHNISCHE_VALIDATIE"), true);
    eq("tekst", x.pad("AS-051").includes("bijzondere box 3-route en de bedoeling van het document"), true);
    const verm = a3("A24b", { ...P3, aanslag: "verminderd", dagtekening: "2023-03-10", uitreikingLater: "nee", bezwaar: "nee", verminderingDagtekening: "2025-06-02", verminderingAanleiding: "ambtshalve", verminderingOmvang: "volledig", verminderingGeschil: "nee", verminderingBeschikking: "ja", ...DOC("owr", "2026-11-02") });
    eq("ook via vraag 3 (vermindering)", verm.regels.includes("AS-051"), true);
  });

  // ── Vaktechnische validatie aan de wettekst (07-12-2026) ─────────────────────
  test("Validatie — verminderingsbeschikking: rechtsmiddel volgt uit de aanleiding (art. 9.6 lid 5 Wet IB, art. 26/26c AWR)", (eq) => {
    const V = { ...P3, aanslag: "verminderd", dagtekening: "2023-03-10", uitreikingLater: "nee", bezwaar: "nee", verminderingDagtekening: "2026-10-15", verminderingGeschil: "nee", verminderingBeschikking: "?", andereBesluiten: "nee" };
    const deels = as3({ ...V, verminderingAanleiding: "ambtshalve", verminderingOmvang: "gedeeltelijk" });
    eq("gedeeltelijk toegewezen: voor bezwaar vatbaar", deels.b("vermindering").vatbaar, "ja");
    eq("gedeeltelijk: zes weken", deels.b("vermindering").termijn.einde, "2026-11-26");
    const volledig = as3({ ...V, verminderingAanleiding: "ambtshalve", verminderingOmvang: "volledig" });
    eq("volledig toegewezen: niet voor bezwaar vatbaar", volledig.b("vermindering").signaal.code, "NIET_VATBAAR");
    eq("volledig: reden", volledig.b("vermindering").signaal.tekst.includes("art. 9.6 lid 5"), true);
    const uitspraak = as3({ ...V, verminderingAanleiding: "uitspraak-bezwaar", verminderingOmvang: "gedeeltelijk" });
    eq("uitspraak op bezwaar: beroepstermijn", uitspraak.b("vermindering").termijn.soort, "beroep");
    eq("uitspraak: art. 26c AWR", uitspraak.b("vermindering").termijn.grondslag, "art. 26c AWR en art. 6:7 Awb");
    const expliciet = as3({ ...V, verminderingAanleiding: "ambtshalve", verminderingOmvang: "volledig", verminderingBeschikking: "ja" });
    eq("uitdrukkelijk antwoord gaat voor", expliciet.b("vermindering").vatbaar, "ja");
  });

  test("Validatie — box 3-rechtsherstel: niet voor bezwaar vatbaar, verzoek om ambtshalve vermindering (Besluit rechtsherstel box 3)", (eq) => {
    const x = as3({ ...DEF, besluiten: [{ id: "rh", jaar: 2021, soort: "rechtsherstel", dagtekening: "2026-10-01", procedurestatus: "geen" }] });
    eq("geen termijn", x.b("rh").termijn, null);
    eq("signalering", x.b("rh").signaal.code, "NIET_VATBAAR");
    eq("route", x.b("rh").signaal.tekst.includes("verzoek om ambtshalve vermindering"), true);
    eq("geen vaktechnische markering", x.r.markeringen.includes("VAKTECHNISCHE_VALIDATIE"), false);
    const viaVraag = as3({ ...P3, aanslag: "verminderd", dagtekening: "2023-03-10", uitreikingLater: "nee", bezwaar: "nee", verminderingDagtekening: "2026-10-15", verminderingAanleiding: "rechtsherstel", verminderingOmvang: "geen-verzoek", verminderingGeschil: "nee", verminderingBeschikking: "?", andereBesluiten: "nee" });
    eq("via vraag 3.6", viaVraag.b("vermindering").signaal.code, "NIET_VATBAAR");
  });

  test("Validatie — afwijzing herzieningsverzoek: bezwaar tot de dagtekening van de definitieve aanslag (art. 9.5 lid 2 Wet IB)", (eq) => {
    const besluit = { id: "h1", jaar: 2021, soort: "afwijzing-herziening", dagtekening: "2022-05-02", procedurestatus: "geen" };
    const zonder = as3({ ...P3, aanslag: "voorlopig", voorlopigDagtekening: "2022-02-10", voorlopigHerzien: "nee", herzieningVerzocht: "ja", herzieningBeslist: "ja", alsnogDefinitief: "nee", andereBesluiten: "ja", besluiten: [besluit] });
    eq("zonder definitieve aanslag: termijn loopt", zonder.b("h1").signaal.code, "LOOPT");
    eq("geen zes weken", zonder.b("h1").termijn.einde, null);
    const met = as3({ ...BZW("2026-10-10"), besluiten: [besluit], doelBesluit: "b:h1" });
    eq("met definitieve aanslag: einde op dagtekening", met.b("h1").termijn.einde, "2026-10-15");
    eq("document vóór die dagtekening: binnen", met.b("h1").signaal.code, "BINNEN");
    const laat = as3({ ...BZW("2026-11-20"), besluiten: [besluit], doelBesluit: "b:h1" });
    eq("document daarna: verstreken", laat.b("h1").signaal.code, "VERSTREKEN");
  });

  test("Validatie — bronnen art. 16 AWR, 3:41 en 6:8 Awb gelezen", (eq) => {
    for (const id of ["awr-16", "awb-3:41", "awb-6:8", "besluit-rh-box3"]) eq(`${id} geverifieerd`, FB.bronnen.bron(id).status, "GEVERIFIEERD");
  });

  test("Vraag 3: geen definitieve negatieve conclusie en geen conflicten in A01–A24", (eq) => {
    for (const { label, x } of alleA) {
      const negatief = x.r.assen.vermindering === "VERMINDERING_FORMEEL_NIET_MOGELIJK" || x.r.assen.ontvankelijkheid === "NEE";
      if (negatief) eq(`${label}: niet definitief`, x.r.definitief, false);
      eq(`${label}: geen conflicten`, x.r.conflicten.length, 0);
      eq(`${label}: geen regelfouten`, x.r.fouten.filter((f) => /kon niet worden toegepast/.test(f.melding)), []);
      for (const b of x.a.besluiten) {
        if (!b.signaal?.regel || !b.signaal.grondslag.length) eq(`${label}: ${b.id} herleidbaar`, false, true);
      }
    }
  });

  test("Vraag 3: keuzes, vervolgvragen per status en Onbekend", (eq) => {
    const vraag = FB.vragen.VRAGEN.find((v) => v.id === "aanslag");
    eq("zeven opties", vraag.opties.map((o) => o.label), ["Nog geen aangifte ingediend", "Aangifte ingediend, nog geen aanslag opgelegd", "Alleen voorlopige aanslag opgelegd", "Definitieve aanslag opgelegd", "Navorderingsaanslag opgelegd", "Aanslag reeds verminderd", "Onbekend"]);
    const basis = { ...P3, documentsoort: "geen" };
    eq("3.1", zicht3({ ...basis, aanslag: "geen-aangifte" }).volgende.id, "aangifteUitgenodigd");
    eq("3.2", zicht3({ ...basis, aanslag: "aangifte" }).volgende.id, "aangifteOntvangst");
    eq("3.3", zicht3({ ...basis, aanslag: "voorlopig" }).volgende.id, "voorlopigDagtekening");
    eq("3.4", zicht3({ ...basis, aanslag: "definitief" }).volgende.id, "dagtekening");
    eq("3.5 oorspronkelijke dagtekening eerst", FB.vragen.tekstVan(FB.vragen.VRAGEN.find((v) => v.id === "dagtekening"), { aanslag: "navordering" }), "Dagtekening van de oorspronkelijke definitieve aanslag");
    eq("3.5 daarna navordering", zicht3({ ...basis, aanslag: "navordering", dagtekening: "2023-03-10", uitreikingLater: "nee" }).volgende.id, "navDagtekening");
    eq("3.6", zicht3({ ...basis, aanslag: "verminderd", dagtekening: "2023-03-10", uitreikingLater: "nee" }).volgende.id, "verminderingDagtekening");
    eq("definitief + verminderd: vervolgvragen 3.6", zicht3({ ...basis, aanslag: "definitief", dagtekening: "2023-03-10", uitreikingLater: "nee", aanslagVerminderd: "ja" }).volgende.id, "verminderingDagtekening");
    eq("bekendmaking pas na 'ja'", ids3({ ...basis, aanslag: "navordering", dagtekening: "2023-03-10", uitreikingLater: "nee", navDagtekening: "2026-10-15", navLater: "nee" }).includes("navBekendmaking"), false);
    eq("doelBesluit niet bij één besluit", ids3(BZW("2026-11-20")).includes("doelBesluit"), false);
    eq("oude waarde 'geen' opnieuw vragen", zicht3({ ...basis, aanslag: "geen" }).volgende.id, "aanslag");
    const ids = ["aanslag", "aangifteUitgenodigd", "ambtshalveAanslag", "aangiftetermijnVerstreken", "aangifteUitstel", "gewijzigdeAangifte", "aangifteInBehandeling", "voorlopigHerzien", "herzieningVerzocht", "herzieningBeslist", "alsnogDefinitief", "uitreikingLater", "navLater", "navMeerdere", "navBox3", "navBezwaar", "aanslagVerminderd", "verminderingAanleiding", "verminderingOmvang", "verminderingGeschil", "verminderingBeschikking", "andereBesluiten"];
    for (const id of ids) eq(`${id}: optie Onbekend`, FB.vragen.VRAGEN.find((v) => v.id === id).opties.some((o) => o.waarde === "?"), true);
    for (const id of ["dagtekening", "uitreikingDatum", "aangifteOntvangst", "voorlopigDagtekening", "navDagtekening", "navBekendmaking", "verminderingDagtekening"]) eq(`${id}: Onbekend toegestaan`, Boolean(FB.vragen.VRAGEN.find((v) => v.id === id).geenOnbekend), false);
  });

  test("Vraag 3: geen tijdzoneverschuiving rond de wintertijd", (eq) => {
    // 25-10-2026 eindigt de zomertijd; de termijn mag geen dag verschuiven.
    eq("dagtekening 15-10-2026", D.zesWekenNa("2026-10-15").einde, "2026-11-26");
    eq("aanvang", D.plusDagen("2026-10-24", 1), "2026-10-25");
    eq("over de omschakeling", D.plusDagen("2026-10-25", 1), "2026-10-26");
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
