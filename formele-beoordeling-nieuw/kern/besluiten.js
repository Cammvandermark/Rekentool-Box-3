"use strict";

// Besluiten per belastingjaar (vraag 3: aanslagstatus en aanslaggegevens).
//
// Een belastingjaar kan meerdere aanslagen en beschikkingen kennen, elk met een
// eigen termijn en eigen rechtsmiddelen. Ieder besluit is daarom een afzonderlijk
// object met dezelfde velden. Er zijn twee herkomsten:
//   'vraag'    : afgeleid uit de antwoorden (vraag 2 en 3); wijzigen via die vragen
//   'register' : handmatig toegevoegd met 'Besluit toevoegen' (feiten.besluiten)
// Besluitgegevens (soort, datums, vatbaarheid) en proceduregegevens (lopend
// bezwaar of beroep) staan als afzonderlijke velden in het object.
//
// Per besluit berekent `bepaal` de rechtsmiddeltermijn en een VOORLOPIGE
// termijnsignalering ten opzichte van het ontvangen document:
//   groen  binnen de reguliere termijn
//   oranje reguliere termijn verstreken; uitzonderingen onderzoeken
//   geel   aanvullende informatie of dossieronderzoek nodig
//   grijs  onbekend of niet van toepassing
// Elke signalering bevat de gebruikte feiten, de grondslag en de regel (AS-...),
// zodat zij herleidbaar is. Geen definitief oordeel.

(function (FB) {
  const D = FB.datum;
  const fmt = D.formatteer;

  // Besluitsoorten. `vatbaar` is de standaard voor 'voor bezwaar vatbaar'; de
  // behandelaar kan die per geregistreerd besluit overschrijven.
  //   termijn 'bezwaar' : zes weken, aanvang art. 22j AWR
  //   termijn 'beroep'  : zes weken, aanvang art. 26c AWR (uitspraak op bezwaar)
  const SOORTEN = [
    { waarde: "voorlopig", label: "Voorlopige aanslag", vatbaar: "nee", grondslag: ["Art. 9.5 Wet IB 2001 (herziening; geen bezwaar tegen de voorlopige aanslag zelf)"] },
    { waarde: "voorlopig-herzien", label: "Herziene voorlopige aanslag", vatbaar: "nee", grondslag: ["Art. 9.5 Wet IB 2001"] },
    { waarde: "definitief", label: "Definitieve aanslag", vatbaar: "ja", termijn: "bezwaar", grondslag: ["Art. 26 AWR", "Art. 22j AWR", "Art. 6:7 Awb", "Algemene termijnenwet"] },
    { waarde: "navordering", label: "Navorderingsaanslag", vatbaar: "ja", termijn: "bezwaar", grondslag: ["Art. 16 AWR", "Art. 26 AWR", "Art. 22j AWR", "Art. 6:7 Awb", "Algemene termijnenwet"] },
    { waarde: "vermindering", label: "Verminderingsbeschikking", vatbaar: "nader", termijn: "bezwaar", vaktechnisch: true, grondslag: ["Art. 9.6 lid 5 Wet IB 2001", "Art. 26 AWR", "Art. 22j AWR", "Art. 6:7 Awb"] },
    // Art. 9.5 lid 2 Wet IB 2001: bezwaartermijn eindigt op de dagtekening van de aanslag waarmee de voorlopige aanslag wordt verrekend.
    { waarde: "afwijzing-herziening", label: "Gehele of gedeeltelijke afwijzing herzieningsverzoek voorlopige aanslag", vatbaar: "ja", termijn: "herziening", grondslag: ["Art. 9.5 lid 2 en 4 Wet IB 2001"] },
    { waarde: "afwijzing-av", label: "Gehele of gedeeltelijke afwijzing ambtshalve verzoek", vatbaar: "ja", termijn: "bezwaar", grondslag: ["Art. 9.6 lid 5 Wet IB 2001", "Art. 22j AWR", "Art. 6:7 Awb", "Algemene termijnenwet"] },
    { waarde: "uitspraak", label: "Uitspraak op bezwaar", vatbaar: "nee", termijn: "beroep", grondslag: ["Art. 26 AWR", "Art. 26c AWR", "Art. 6:7 Awb", "Algemene termijnenwet"] },
    // Besluit rechtsherstel box 3 (Stcrt. 2022, 17629), doelgroep 1 en 2: het besluit tot vermindering of
    // tot het niet bieden van rechtsherstel is niet voor bezwaar vatbaar; wie het er niet mee eens is, kan om
    // ambtshalve vermindering verzoeken (afwijzing daarvan: bezwaar en beroep). De Wet rechtsherstel box 3
    // bevat zelf geen bezwaar- of termijnbepalingen.
    { waarde: "rechtsherstel", label: "Beschikking inzake box 3-rechtsherstel", vatbaar: "nee", termijn: "bezwaar", grondslag: ["Besluit rechtsherstel box 3 (Stcrt. 2022, 17629), doelgroep 1 en 2", "Art. 9.6 lid 5 Wet IB 2001"], nietVatbaarTekst: "Niet voor bezwaar vatbaar (Besluit rechtsherstel box 3, doelgroep 1 en 2); bij onvrede: verzoek om ambtshalve vermindering binnen de vijfjaarstermijn, tegen afwijzing daarvan staat bezwaar open" },
    { waarde: "overig", label: "Overige beschikking", vatbaar: "onbekend", termijn: "bezwaar", grondslag: ["Art. 22j AWR", "Art. 6:7 Awb"] },
  ];
  const SOORT = new Map(SOORTEN.map((soort) => [soort.waarde, soort]));
  const VATBAAR = [
    { waarde: "ja", label: "Ja" }, { waarde: "nee", label: "Nee" },
    { waarde: "onbekend", label: "Onbekend" }, { waarde: "nader", label: "Nader te beoordelen" },
  ];
  const PROCEDURESTATUS = [
    { waarde: "geen", label: "Geen rechtsmiddel ingesteld" },
    { waarde: "bezwaar-loopt", label: "Bezwaar loopt" },
    { waarde: "bezwaar-afgerond", label: "Bezwaar afgerond (uitspraak)" },
    { waarde: "beroep-loopt", label: "Gerechtelijke procedure loopt" },
    { waarde: "afgerond", label: "Procedure afgerond" },
    { waarde: "onbekend", label: "Onbekend" },
  ];
  const KLEUR = {
    groen: { label: "Binnen reguliere termijn", toon: "groen", icoon: "✓" },
    oranje: { label: "Reguliere termijn verstreken, uitzonderingen onderzoeken", toon: "oranje", icoon: "!" },
    geel: { label: "Aanvullende informatie of dossieronderzoek nodig", toon: "geel", icoon: "?" },
    grijs: { label: "Onbekend of niet van toepassing", toon: "grijs", icoon: "–" },
  };
  // Documentsoorten die zich tegen een besluit kunnen richten.
  const RICHTBAAR = ["bezwaar", "owr", "verzoek", "brief"];

  const isDatum = (waarde) => (D.isDatum(waarde) ? waarde : null);
  let teller = 0;
  function nieuwId() {
    teller += 1;
    return `r${Date.now().toString(36)}${teller}`;
  }

  // Geregistreerde besluiten uit de feiten, opgeschoond (onbekende velden vervallen).
  function register(f) {
    const lijst = Array.isArray(f.besluiten) ? f.besluiten : [];
    return lijst
      .filter((item) => item && typeof item === "object" && SOORT.has(item.soort) && item.id)
      .map((item) => ({
        id: String(item.id),
        herkomst: "register",
        jaar: Number(item.jaar) || null,
        soort: item.soort,
        kenmerk: String(item.kenmerk || "").trim(),
        dagtekening: isDatum(item.dagtekening),
        bekendmaking: isDatum(item.bekendmaking),
        eerderRechtsmiddel: isDatum(item.eerderRechtsmiddel),
        procedurestatus: PROCEDURESTATUS.some((p) => p.waarde === item.procedurestatus) ? item.procedurestatus : "onbekend",
        relatie: String(item.relatie || ""),
        vatbaarKeuze: VATBAAR.some((v) => v.waarde === item.bezwaarVatbaar) ? item.bezwaarVatbaar : "",
      }));
  }

  // Besluiten die uit de vragen volgen.
  function uitVragen(f, a) {
    const k = (id) => FB.feiten.keuze(f, id);
    const uit = [];
    const status = a.aanslagStatus;
    const basis = { herkomst: "vraag", jaar: a.jaar, kenmerk: "", eerderRechtsmiddel: null, relatie: "", vatbaarKeuze: "" };
    if (a.definitief) {
      const label = a.ambtshalveAanslag ? "Ambtshalve vastgestelde definitieve aanslag" : ["navordering", "verminderd"].includes(status) ? "Oorspronkelijke definitieve aanslag" : "Definitieve aanslag";
      const b = a.bezwaar;
      const afloop = k("bezwaarAfloop");
      let proc = "geen";
      if (b.gemeld === "onbekend") proc = "onbekend";
      else if (b.gemeld === "ja") proc = { loopt: "bezwaar-loopt", uitspraak: "bezwaar-afgerond", ingetrokken: "afgerond" }[afloop] || "onbekend";
      uit.push({
        ...basis, id: "aanslag", soort: "definitief", label,
        dagtekening: a.dagtekening,
        bekendmaking: a.termijnStartBron === "uitreiking" ? a.termijnStart : null,
        bekendmakingOnbekend: k("uitreikingLater") === "onbekend",
        bekendmakingOntbreekt: k("uitreikingLater") === "ja" && !a.termijnStart,
        eerderRechtsmiddel: b.gemeld === "ja" ? b.ontvangst : null,
        procedurestatus: proc,
      });
      if (b.gemeld === "ja" && afloop === "uitspraak" && D.isDatum(f.uitspraakDatum)) {
        const beroep = k("beroep");
        const stand = k("beroepStatus");
        uit.push({
          ...basis, id: "uitspraak", soort: "uitspraak", label: "Uitspraak op bezwaar tegen de aanslag", relatie: "aanslag",
          dagtekening: f.uitspraakDatum, bekendmaking: null, telt: false,
          procedurestatus: beroep === "nee" ? "geen" : beroep === "ja" ? ({ loopt: "beroep-loopt", afgerond: "afgerond" }[stand] || "onbekend") : "onbekend",
        });
      }
    }
    if (status === "voorlopig") {
      uit.push({ ...basis, id: "voorlopig", soort: "voorlopig", label: "Voorlopige aanslag", dagtekening: isDatum(f.voorlopigDagtekening), bekendmaking: null, procedurestatus: k("herzieningVerzocht") === "ja" ? (k("herzieningBeslist") === "nee" ? "bezwaar-loopt" : "afgerond") : "geen", herziening: true });
    }
    if (status === "navordering") {
      const later = k("navLater");
      const dag = isDatum(f.navDagtekening);
      const bekend = later === "ja" ? isDatum(f.navBekendmaking) : null;
      uit.push({
        ...basis, id: "navordering", soort: "navordering", label: "Navorderingsaanslag", relatie: "aanslag",
        dagtekening: dag, bekendmaking: bekend && dag && bekend > dag ? bekend : null,
        bekendmakingOnbekend: later === "onbekend", bekendmakingOntbreekt: later === "ja" && !bekend,
        procedurestatus: { nee: "geen", loopt: "bezwaar-loopt", afgerond: "bezwaar-afgerond" }[k("navBezwaar")] || "onbekend",
      });
    }
    if (a.verminderingBlok) {
      const v = verminderingAard(k("verminderingBeschikking"), k("verminderingAanleiding"), k("verminderingOmvang"));
      uit.push({
        ...basis, id: "vermindering", soort: v.soort, label: v.label, relatie: "aanslag",
        dagtekening: isDatum(f.verminderingDagtekening), bekendmaking: null,
        procedurestatus: k("verminderingGeschil") === "ja" ? "onbekend" : "geen",
        vatbaarKeuze: v.vatbaar, vatbaarReden: v.reden,
      });
    }
    const e = a.eerder;
    if (e?.beschikking) {
      uit.push({
        ...basis, id: "beschikking-av", soort: "afwijzing-av", label: "Beschikking op eerder verzoek om ambtshalve vermindering",
        dagtekening: e.beschikking.dagtekening, bekendmaking: e.beschikking.startBron === "bekendmaking" ? e.beschikking.start : null,
        eerderRechtsmiddel: null,
        procedurestatus: { nee: "geen", loopt: "bezwaar-loopt", uitspraak: "bezwaar-afgerond" }[e.bezwaar] || "onbekend",
        // Na de vijfjaarsgrens bepaalt vraag 2 (bedoeling document) waartegen het document is gericht.
        telt: !e.context,
      });
    }
    return uit;
  }

  // Aard van de verminderingsbeschikking (vraag 3.6). Een uitdrukkelijk antwoord op
  // 'afzonderlijke voor bezwaar vatbare beschikking' gaat voor; anders volgt de
  // vatbaarheid uit de aanleiding, voor zover de wet die bepaalt:
  //   - uitspraak op bezwaar: geen bezwaar maar beroep (art. 26 en 26c AWR);
  //   - ambtshalve vermindering op verzoek, gedeeltelijk toegewezen: het verzoek is
  //     gedeeltelijk afgewezen, dus voor bezwaar vatbare beschikking (art. 9.6 lid 5 Wet IB);
  //   - volledig toegewezen of zonder verzoek: art. 9.6 lid 5 is niet van toepassing;
  //   - box 3-rechtsherstel: niet voor bezwaar vatbaar (Besluit rechtsherstel box 3);
  //   - tegenbewijs, uitvoering rechterlijke uitspraak, overig: nader te beoordelen.
  function verminderingAard(beschikking, aanleiding, omvang) {
    const label = "Verminderingsbeschikking";
    if (aanleiding === "uitspraak-bezwaar") return { soort: "uitspraak", label: `${label} (uitspraak op bezwaar)`, vatbaar: "", reden: "Vermindering bij uitspraak op bezwaar: daartegen staat beroep open (art. 26 en 26c AWR)" };
    if (beschikking === "ja") return { soort: "vermindering", label, vatbaar: "ja", reden: "Volgens de behandelaar een afzonderlijke voor bezwaar vatbare beschikking" };
    if (beschikking === "nee") return { soort: "vermindering", label, vatbaar: "nee", reden: "Volgens de behandelaar geen voor bezwaar vatbare beschikking" };
    if (aanleiding === "ambtshalve" && omvang === "gedeeltelijk") return { soort: "vermindering", label, vatbaar: "ja", reden: "Verzoek gedeeltelijk afgewezen: voor bezwaar vatbare beschikking (art. 9.6 lid 5 Wet IB 2001)" };
    if (aanleiding === "ambtshalve" && ["volledig", "geen-verzoek"].includes(omvang)) return { soort: "vermindering", label, vatbaar: "nee", reden: omvang === "volledig" ? "Verzoek volledig toegewezen: geen afwijzing, dus geen voor bezwaar vatbare beschikking op grond van art. 9.6 lid 5 Wet IB 2001; een verdergaande wens is een nieuw verzoek" : "Ambtshalve vermindering zonder verzoek: art. 9.6 lid 5 Wet IB 2001 is niet van toepassing; bij onvrede een verzoek om ambtshalve vermindering" };
    if (aanleiding === "rechtsherstel") return { soort: "rechtsherstel", label: `${label} (box 3-rechtsherstel)`, vatbaar: "", reden: "" };
    return { soort: "vermindering", label, vatbaar: "nader", reden: "" };
  }

  // Rechtsmiddeltermijn van één besluit. `context.definitief` is de dagtekening van
  // de definitieve aanslag (voor art. 9.5 lid 2 Wet IB 2001).
  function termijnVan(b, context = {}) {
    const soort = SOORT.get(b.soort);
    if (!soort.termijn) return null;
    if (soort.termijn !== "beroep" && b.vatbaar !== "ja") return null;
    if (!b.dagtekening) return { soort: soort.termijn, ontbreekt: "dagtekening" };
    if (soort.termijn === "herziening") {
      // Geen zeswekentermijn: bezwaar kan tot en met de dagtekening van de aanslag waarmee de
      // voorlopige aanslag wordt verrekend (art. 9.5 lid 2 Wet IB 2001). Geen verlenging door de
      // Algemene termijnenwet toegepast: het einde is een vaste datum, geen termijn in dagen of weken.
      const einde = context.definitief && context.definitief > b.dagtekening ? context.definitief : null;
      return { soort: "herziening", start: b.dagtekening, startBron: "dagtekening", aanvang: D.plusDagen(b.dagtekening, 1), nominaal: einde, einde, open: !einde, verschoven: false, reden: "", grondslag: "art. 9.5 lid 2 Wet IB 2001" };
    }
    if (b.bekendmakingOntbreekt) return { soort: soort.termijn, ontbreekt: "bekendmaking" };
    const start = b.bekendmaking && b.bekendmaking > b.dagtekening ? b.bekendmaking : b.dagtekening;
    const t = D.zesWekenNa(start);
    return {
      soort: soort.termijn,
      start,
      startBron: start === b.dagtekening ? "dagtekening" : "bekendmaking",
      aanvang: D.plusDagen(start, 1),
      nominaal: t.nominaal,
      einde: t.einde,
      verschoven: t.verschoven,
      reden: t.reden,
      grondslag: soort.termijn === "beroep" ? "art. 26c AWR en art. 6:7 Awb" : "art. 22j AWR en art. 6:7 Awb",
    };
  }

  function termijnFeiten(b, t) {
    const feiten = [`Dagtekening ${fmt(b.dagtekening)}`];
    if (b.bekendmaking && b.bekendmaking > b.dagtekening) feiten.push(`Bekendmaking ${fmt(b.bekendmaking)}`);
    else if (b.bekendmakingOnbekend || (b.herkomst === "register" && !b.bekendmaking)) feiten.push("Bekendmaking aangenomen op de dagtekening");
    else feiten.push(`Bekendmaking ${fmt(b.dagtekening)} (op de dagtekening)`);
    if (t?.einde && t.soort === "herziening") {
      feiten.push(`Bezwaar tot en met de dagtekening van de definitieve aanslag, ${fmt(t.einde)} (${t.grondslag}); geen verlenging door de Algemene termijnenwet toegepast`);
    } else if (t?.einde) {
      feiten.push(`Aanvang ${t.soort === "beroep" ? "beroepstermijn" : "bezwaartermijn"} ${fmt(t.aanvang)} (${t.grondslag})`);
      feiten.push(`Uiterste datum ${fmt(t.einde)}${t.verschoven ? ` (verlengd volgens de Algemene termijnenwet: ${t.reden})` : ""}`);
    }
    return feiten;
  }

  // Voorlopige termijnsignalering van één besluit ten opzichte van het document.
  function signaal(f, a, b) {
    const soort = SOORT.get(b.soort);
    const doc = a.document;
    const naam = b.soort === "uitspraak" ? "beroepstermijn" : "bezwaartermijn";
    const uit = (kleur, code, tekst, regel, extra = {}) => ({ kleur, code, label: tekst, tekst, regel, feiten: [], grondslag: soort.grondslag, ...extra });
    if (b.onverenigbaar.length) return uit("grijs", "ONVERENIGBAAR", `Onverenigbare besluitgegevens: ${b.onverenigbaar.join("; ")}`, "AS-080");
    if (b.soort === "voorlopig" || b.soort === "voorlopig-herzien") {
      return uit("grijs", "NIET_VATBAAR", "Niet voor bezwaar vatbaar; mogelijke herzieningsroute onderzoeken (art. 9.5 Wet IB 2001)", "AS-020");
    }
    if (b.vatbaar === "nee" && b.soort !== "uitspraak") {
      const tekst = b.vatbaarReden ? `Niet voor bezwaar vatbaar: ${b.vatbaarReden.charAt(0).toLowerCase()}${b.vatbaarReden.slice(1)}` : soort.nietVatbaarTekst || "Volgens de registratie niet voor bezwaar vatbaar; toepasselijk rechtsmiddel afzonderlijk onderzoeken";
      return uit("grijs", "NIET_VATBAAR", tekst, "AS-033");
    }
    if (b.vatbaar !== "ja" && b.soort !== "uitspraak") {
      return uit("geel", "NADER", `Voor bezwaar vatbaarheid nader beoordelen${soort.vaktechnisch ? " (vaktechnische validatie vereist)" : ""}; geen termijn toegepast`, "AS-033", { vaktechnisch: Boolean(soort.vaktechnisch) });
    }
    const t = b.termijn;
    if (t?.open) {
      // Afwijzing herzieningsverzoek zonder (bekende) definitieve aanslag: de termijn loopt nog.
      const feiten = [`Dagtekening ${fmt(b.dagtekening)}`, "Bezwaar mogelijk tot en met de dagtekening van de aanslag waarmee de voorlopige aanslag wordt verrekend (art. 9.5 lid 2 Wet IB 2001); die is nog niet bekend"];
      return uit("groen", "LOOPT", "Bezwaartermijn loopt tot de dagtekening van de definitieve aanslag (art. 9.5 lid 2 Wet IB 2001)", "AS-031", { feiten });
    }
    if (!t || t.ontbreekt === "dagtekening") return uit("geel", "GEGEVENS", "Dagtekening onbekend: geen definitieve termijnberekening", "AS-033");
    if (t.ontbreekt === "bekendmaking") return uit("geel", "GEGEVENS", "Datum van bekendmaking onbekend: geen definitieve termijnberekening", "AS-033");
    const feiten = termijnFeiten(b, t);
    if (b.procedurestatus === "bezwaar-loopt" && t.soort === "bezwaar") {
      return uit("geel", "LOPEND", doc?.aanwezig ? "Bezwaar loopt: mogelijke aanvulling op bestaand bezwaar" : "Bezwaar loopt", "AS-034", { feiten });
    }
    if (b.procedurestatus === "beroep-loopt") return uit("geel", "LOPEND", "Gerechtelijke procedure loopt: samenhang onderzoeken", "AS-034", { feiten });
    const richtbaar = doc?.aanwezig && RICHTBAAR.includes(a.stuk);
    if (!richtbaar) {
      if (a.peildatum <= t.einde) return uit("groen", "LOOPT", `${naam === "beroepstermijn" ? "Beroepstermijn" : "Bezwaartermijn"} loopt tot en met ${fmt(t.einde)}`, "AS-031", { feiten });
      return uit("grijs", "VERSTREKEN_GEEN_DOCUMENT", `${naam === "beroepstermijn" ? "Beroepstermijn" : "Bezwaartermijn"} verstreken op ${fmt(t.einde)}; geen document ontvangen`, "AS-031", { feiten });
    }
    const indiening = doc.indiening;
    if (!indiening) return uit("geel", "GEGEVENS", "Ontvangstdatum document onbekend: tijdigheid niet vast te stellen", "AS-033", { feiten });
    feiten.push(doc.viaElders ? `Document ingediend op ${fmt(indiening)} bij een andere instantie (art. 6:15 Awb), hier ontvangen op ${fmt(doc.ontvangst)}` : `Document ontvangen op ${fmt(indiening)}`);
    if (doc.verzendDatum) feiten.push(`Verzenddatum document ${fmt(doc.verzendDatum)}${doc.verzendAantoonbaar === "nee" ? " (niet aantoonbaar)" : ""}`);
    if (indiening < b.dagtekening) return uit("geel", "VOOR_DAGTEKENING", "Document ontvangen vóór de dagtekening van dit besluit: niet tegen dit besluit gericht of prematuur (art. 6:10 Awb) onderzoeken", "AS-033", { feiten });
    // Ontbrekende gegevens voor de tijdigheid tellen alleen mee bij het besluit waartegen het document is gericht.
    const gemist = [];
    const tijd = FB.feiten.tijdigheid(f, doc, indiening, t.einde, (id, label) => gemist.push({ id, label }));
    if (b.doelwit) gemist.forEach((item) => a.besluitenOntbreekt.push(item));
    if (tijd.tijdig === true && tijd.viaPost) {
      return uit(tijd.nietAantoonbaar ? "geel" : "groen", "BINNEN_POST", `Na de uiterste datum ontvangen, maar tijdig op grond van de zevendagenregel (art. 6:9 lid 2 Awb), indien terpostbezorging en verzenddatum vaststaan${tijd.nietAantoonbaar ? "; verzenddatum niet aantoonbaar" : ""}`, "AS-031", { feiten });
    }
    if (tijd.tijdig === true && b.anderDoel) {
      return uit("groen", "BINNEN_ANDER_BESLUIT", `Document binnen de reguliere ${naam} van dit besluit ontvangen, maar volgens de behandelaar gericht tegen een ander besluit`, "AS-031", { feiten });
    }
    if (tijd.tijdig === true) {
      const laatste = indiening === t.einde ? " (op de laatste dag)" : "";
      const route = b.soort === "navordering" ? "; mogelijke bezwaarroute tegen de navorderingsaanslag" : b.soort === "uitspraak" ? "; mogelijk beroepschrift (doorzending onderzoeken, art. 6:15 Awb)" : "; mogelijke bezwaarroute";
      return uit("groen", "BINNEN", `Binnen reguliere ${naam}${laatste}${route}`, "AS-031", { feiten });
    }
    if (tijd.tijdig === false && b.anderDoel) {
      // Het document is volgens de behandelaar tegen een ander besluit gericht.
      return uit("grijs", "VERSTREKEN_ANDER_BESLUIT", `Reguliere ${naam} verstreken op ${fmt(t.einde)}; het document is gericht tegen een ander besluit en heropent deze termijn niet`, "AS-032", { feiten });
    }
    if (tijd.tijdig === false) {
      const vervolg = [];
      if (a.stuk === "bezwaar" || b.doelwit) vervolg.push("tijdigheid en verschoonbaarheid onderzoeken (art. 6:9, 6:11 en 6:15 Awb)");
      if (tijd.anderKanaalOptijd) vervolg.push("verzending via ander kanaal vóór het einde: gelijkstelling met terpostbezorging beoordelen");
      if (["definitief", "navordering"].includes(b.soort) && a.av) {
        vervolg.push(doc.ontvangst <= a.av.einde
          ? `binnen de reguliere vijfjaarsgrens (${fmt(a.av.einde)}): mogelijke ambtshalve route onderzoeken (art. 9.6 Wet IB 2001)`
          : `ook na de reguliere vijfjaarsgrens (${fmt(a.av.einde)}): eerdere procedures en uitzonderingen onderzoeken`);
      }
      if (!vervolg.length) vervolg.push("uitzonderingen onderzoeken");
      return uit("oranje", "VERSTREKEN", `Reguliere ${naam} verstreken; ${vervolg.join("; ")}`, "AS-032", { feiten });
    }
    return uit("geel", "GEGEVENS", `Tijdigheid niet vast te stellen: ${gemist.map((item) => item.label.toLowerCase()).join(", ") || "gegevens ontbreken"}`, "AS-033", { feiten });
  }

  // Doel van het ontvangen document (vraag 'doelBesluit'): 'b:<id>', 'meerdere', 'geen' of '?'.
  function doelVan(f) {
    const waarde = f.doelBesluit;
    return typeof waarde === "string" && waarde ? waarde : null;
  }

  function bepaal(f, a) {
    a.besluitenOntbreekt = [];
    const doel = doelVan(f);
    const alle = [...uitVragen(f, a), ...register(f)];
    // Dagtekening van de definitieve aanslag (afgeleid of geregistreerd), voor art. 9.5 lid 2 Wet IB 2001.
    const definitiefDag = alle.find((b) => b.id === "aanslag")?.dagtekening
      || alle.filter((b) => b.herkomst === "register" && b.soort === "definitief" && b.jaar === a.jaar).map((b) => b.dagtekening).filter(Boolean).sort()[0] || null;
    for (const b of alle) {
      const soort = SOORT.get(b.soort);
      b.label ||= soort.label;
      b.soortLabel = soort.label;
      b.vatbaar = b.vatbaarKeuze || soort.vatbaar;
      b.onverenigbaar = [];
      if (b.herkomst === "register") {
        if (a.jaar && b.jaar !== a.jaar) b.onverenigbaar.push(`geregistreerd voor belastingjaar ${b.jaar || "onbekend"}, het dossier betreft ${a.jaar}`);
        if (a.jaar && b.dagtekening && ["definitief", "navordering"].includes(b.soort) && b.dagtekening < `${a.jaar + 1}-01-01`) b.onverenigbaar.push(`een ${soort.label.toLowerCase()} ${a.jaar} kan niet vóór afloop van het jaar zijn gedagtekend`);
        if (b.bekendmaking && b.dagtekening && b.bekendmaking < b.dagtekening) b.onverenigbaar.push("bekendmaking ligt vóór de dagtekening");
        if (b.dagtekening && b.dagtekening > a.peildatum) b.onverenigbaar.push("dagtekening ligt na de beoordelingsdatum");
      }
      if (b.telt === undefined) b.telt = true;
      if (b.onverenigbaar.length) b.telt = false;
      b.doelwit = doel === `b:${b.id}`;
      b.anderDoel = Boolean(doel?.startsWith("b:")) && !b.doelwit;
      b.termijn = b.onverenigbaar.length ? null : termijnVan(b, { definitief: definitiefDag });
      b.uiterste = b.termijn?.einde || null;
    }
    // Mogelijk dubbel geregistreerd: zelfde soort en dagtekening als een ander besluit.
    for (const b of alle.filter((item) => item.herkomst === "register")) {
      b.dubbel = alle.some((ander) => ander !== b && ander.soort === b.soort && ander.dagtekening && ander.dagtekening === b.dagtekening);
    }
    for (const b of alle) b.signaal = signaal(f, a, b);
    return alle;
  }

  // Besluiten waartussen gekozen moet worden (vraag 'doelBesluit').
  function relevant(a) {
    return (a.besluiten || []).filter((b) => b.telt);
  }

  // Moet worden gevraagd tegen welk besluit het document is gericht?
  function doelVraag(a) {
    return Boolean(a.document?.aanwezig && RICHTBAAR.includes(a.stuk) && relevant(a).length >= 2);
  }

  // Specifiek ander besluit dan de oorspronkelijke definitieve aanslag? Bepaald uit
  // de ruwe feiten, vóór de afleiding van bezwaar en kwalificatie.
  function doelAnderBesluit(f, status) {
    const doel = doelVan(f);
    if (!doel || !doel.startsWith("b:") || doel === "b:aanslag") return null;
    const id = doel.slice(2);
    const k = (veld) => FB.feiten.keuze(f, veld);
    const bestaat = {
      navordering: status === "navordering",
      vermindering: status === "verminderd" || (status === "definitief" && k("aanslagVerminderd") === "ja"),
      "beschikking-av": true,
      voorlopig: status === "voorlopig",
    }[id] ?? register(f).some((b) => b.id === id && b.jaar === Number(f.jaar));
    return bestaat ? id : null;
  }

  function leegBesluit(jaar) {
    return { id: nieuwId(), jaar: jaar || "", soort: "definitief", kenmerk: "", dagtekening: "", bekendmaking: "", eerderRechtsmiddel: "", procedurestatus: "geen", relatie: "", bezwaarVatbaar: "" };
  }

  FB.besluiten = { SOORTEN, SOORT, VATBAAR, PROCEDURESTATUS, KLEUR, RICHTBAAR, bepaal, relevant, doelVraag, doelAnderBesluit, register, leegBesluit, nieuwId };
})(window.FB = window.FB || {});
