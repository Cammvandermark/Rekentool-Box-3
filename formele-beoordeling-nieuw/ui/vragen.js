"use strict";

// Dynamische vragenlijst: definities en zichtbaarheidsregels (zonder DOM).
//
// Een vraag is zichtbaar als `toon(f, a)` waar is. De lijst wordt stap voor stap
// getoond: alle beantwoorde vragen plus de eerstvolgende verplichte open vraag.
// Optionele vragen (bijzonderheden, correctie) blokkeren de voortgang niet.
//
// Keuzes hebben altijd de optie 'Onbekend' (waarde '?'); datums hebben een knop
// 'Onbekend'. Onbekend telt als beantwoord, maar wordt nooit als 'nee' gelezen.

(function (FB) {
  const JA_NEE = [
    { waarde: "ja", label: "Ja" },
    { waarde: "nee", label: "Nee" },
    { waarde: "?", label: "Onbekend" },
  ];
  const k = (f, id) => FB.feiten.keuze(f, id);
  const definitief = (f) => k(f, "aanslag") === "definitief";
  // Het ontvangen document (afgeleid in kern/feiten.js).
  const heeftDocument = (f, a) => Boolean(a.document?.aanwezig);
  const tijdigTekst = (t) => (t?.tijdig === true ? (t.viaPost ? "Tijdig: per post verzonden vóór het einde en binnen een week ontvangen (art. 6:9 lid 2 Awb)." : "Binnen de termijn ontvangen.") : t?.tijdig === false ? "Na het einde van de termijn ontvangen." : "");
  // Einde bezwaartermijn, met de vermelding vanaf welke datum is gerekend als dat de
  // (latere) uitreiking is in plaats van de dagtekening (art. 22j AWR).
  const eindeBezwaar = (a) => {
    if (!a.bezwaarTermijn) return "";
    let tekst = `Einde bezwaartermijn: ${FB.datum.formatteerMetDag(a.bezwaarTermijn.einde)}`;
    if (a.termijnStartBron === "uitreiking") tekst += `, gerekend vanaf de uitreiking op ${FB.datum.formatteer(a.termijnStart)}`;
    if (a.bezwaarTermijn.verschoven) tekst += " (verlengd, Algemene termijnenwet)";
    return tekst;
  };

  const VRAGEN = [
    // ── Dossier ──
    { id: "kenmerk", groep: "Dossier", type: "tekst", optioneel: true, vraag: "Casus" },
    { id: "jaar", groep: "Dossier", type: "keuze", vraag: "Welk belastingjaar betreft het?", opties: [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026].map((jaar) => ({ waarde: String(jaar), label: String(jaar) })), geenOnbekend: true, weergave: "lijst", plaatshouder: "Kies jaar" },
    { id: "belastingplicht", groep: "Dossier", type: "keuze", vraag: "Binnenlandse of buitenlandse belastingplicht?", opties: [{ waarde: "binnenlands", label: "Binnenlands" }, { waarde: "buitenlands", label: "Buitenlands" }], geenOnbekend: true },
    { id: "woonland", groep: "Dossier", type: "tekst", optioneel: true, vraag: "Woonland", toon: (f) => k(f, "belastingplicht") === "buitenlands" },
    { id: "partner", groep: "Dossier", type: "keuze", optioneel: true, vraag: "Had de belastingplichtige een fiscale partner?", opties: JA_NEE },

    // ── Ontvangen document ──
    { id: "documentsoort", groep: "Ontvangen document", type: "keuze", vraag: "Documentsoort", opties: FB.feiten.DOCUMENTSOORTEN.map((soort) => ({ waarde: soort.waarde, label: soort.label })), geenOnbekend: true, weergave: "lijst", plaatshouder: "Kies documentsoort" },
    { id: "stukOntvangst", groep: "Ontvangen document", type: "datum", vraag: "Ontvangstdatum document", hulp: (f, a) => (a.document?.relevant ? `Bij deze documentsoort is de ontvangstdatum relevant voor: ${a.document.relevant}.` : ""), toon: heeftDocument },
    { id: "kanaal", groep: "Ontvangen document", type: "keuze", vraag: "Via welk kanaal is het document ontvangen?", opties: [{ waarde: "post", label: "Post" }, { waarde: "digitaal", label: "Digitaal" }, { waarde: "persoonlijk", label: "Persoonlijk" }, { waarde: "overig", label: "Overig" }], geenOnbekend: true, toon: heeftDocument },
    { id: "verzendStatus", groep: "Ontvangen document", type: "keuze", vraag: "Verzenddatum", hulp: (f, a) => (["bezwaar", "beroep"].includes(a.stuk) ? "Per post: tijdig als vóór het einde van de termijn verzonden en uiterlijk een week daarna ontvangen (art. 6:9 lid 2 Awb)." : "Wordt gebruikt om te signaleren of de verzenddatum nader onderzocht moet worden."), opties: [{ waarde: "datum", label: "Datum" }, { waarde: "?", label: "Onbekend" }, { waarde: "nvt", label: "N.v.t." }], toon: (f, a) => heeftDocument(f, a) && ["post", "overig"].includes(k(f, "kanaal")) },
    { id: "verzendDatum", groep: "Ontvangen document", type: "datum", geenOnbekend: true, vraag: "Verzenddatum (poststempel)", toon: (f, a) => heeftDocument(f, a) && ["post", "overig"].includes(k(f, "kanaal")) && k(f, "verzendStatus") === "datum" },
    { id: "verzendAantoonbaar", groep: "Ontvangen document", type: "keuze", vraag: "Is de verzenddatum aantoonbaar?", hulp: "Bijvoorbeeld met een poststempel of verzendbewijs.", opties: [{ waarde: "ja", label: "Ja" }, { waarde: "nee", label: "Nee" }], geenOnbekend: true, toon: (f, a) => heeftDocument(f, a) && ["post", "overig"].includes(k(f, "kanaal")) && k(f, "verzendStatus") === "datum" },
    { id: "eldersIngediend", groep: "Ontvangen document", type: "keuze", vraag: "Is het document eerder elders ingediend?", hulp: "Bijvoorbeeld bij een ander bestuursorgaan of bij de rechtbank.", opties: JA_NEE, toon: heeftDocument },
    { id: "eldersDatum", groep: "Ontvangen document", type: "datum", vraag: "Datum van ontvangst bij die andere instantie", hulp: "Bij een bezwaar- of beroepschrift geldt de datum van ontvangst bij de onbevoegde instantie als indieningsdatum (art. 6:15 Awb).", toon: (f, a) => heeftDocument(f, a) && k(f, "eldersIngediend") === "ja" && ["bezwaar", "beroep"].includes(a.stuk) },
    { id: "aanvulling", groep: "Ontvangen document", type: "keuze", vraag: "Is het een aanvulling op een eerdere procedure?", opties: JA_NEE, toon: (f, a) => heeftDocument(f, a) && a.stuk !== "aanvulling" },

    // ── Aanslag ──
    { id: "aanslag", groep: "Aanslag", type: "keuze", vraag: "Welke aanslag is opgelegd?", opties: [{ waarde: "geen", label: "Nog geen aanslag" }, { waarde: "voorlopig", label: "Alleen een voorlopige aanslag" }, { waarde: "definitief", label: "Definitieve aanslag" }], geenOnbekend: true },
    { id: "dagtekening", groep: "Aanslag", type: "datum", geenOnbekend: true, vraag: "Dagtekening van de definitieve aanslag", toon: definitief, na: eindeBezwaar },
    { id: "uitreikingLater", groep: "Aanslag", type: "keuze", vraag: "Is het aanslagbiljet later uitgereikt of verzonden dan de dagtekening?", hulp: "Art. 22j AWR: dan begint de bezwaartermijn later.", opties: JA_NEE, toon: definitief },
    { id: "uitreikingDatum", groep: "Aanslag", type: "datum", vraag: "Datum van uitreiking of verzending", toon: (f) => definitief(f) && k(f, "uitreikingLater") === "ja", na: eindeBezwaar },

    // ── Bezwaar ──
    { id: "bezwaar", groep: "Bezwaar en beroep", type: "keuze", vraag: "Is eerder (vóór het nu ontvangen stuk) bezwaar gemaakt tegen deze aanslag?", opties: JA_NEE, toon: definitief },
    { id: "bezwaarOntvangst", groep: "Bezwaar en beroep", type: "datum", vraag: "Ontvangstdatum van het bezwaarschrift", toon: (f) => definitief(f) && k(f, "bezwaar") === "ja", na: (a) => (a.bezwaar.tijdig === true ? "Tijdig ingediend." : a.bezwaar.tijdig === false ? "Na het einde van de bezwaartermijn." : "") },
    { id: "bezwaarPerPost", groep: "Bezwaar en beroep", type: "keuze", vraag: "Is het bezwaarschrift per post verzonden?", hulp: "Art. 6:9 lid 2 Awb: tijdig als het vóór het einde van de termijn ter post is bezorgd en uiterlijk een week daarna is ontvangen.", opties: JA_NEE, toon: (f, a) => a.bezwaar.gemeld === "ja" && a.bezwaar.ontvangst && a.bezwaarTermijn && a.bezwaar.ontvangst > a.bezwaarTermijn.einde },
    { id: "bezwaarVerzonden", groep: "Bezwaar en beroep", type: "datum", vraag: "Verzenddatum (poststempel)", toon: (f, a) => a.bezwaar.gemeld === "ja" && k(f, "bezwaarPerPost") === "ja" && a.bezwaar.ontvangst > a.bezwaarTermijn?.einde },
    { id: "bijzondereOmstandigheden", groep: "Bezwaar en beroep", type: "keuze", vraag: "Beroept de belastingplichtige zich op bijzondere omstandigheden voor de late indiening?", hulp: "Art. 6:11 Awb: verschoonbare termijnoverschrijding.", opties: JA_NEE, toon: (f, a) => a.bezwaar.tijdig === false },
    { id: "verschoonbaarOordeel", groep: "Bezwaar en beroep", type: "keuze", vraag: "Uw oordeel: is de termijnoverschrijding verschoonbaar?", hulp: "Dit is een juridisch oordeel over de omstandigheden van het geval. Kies 'Nog te beoordelen' als u dat nog niet kunt vaststellen.", opties: [{ waarde: "verschoonbaar", label: "Verschoonbaar" }, { waarde: "niet", label: "Niet verschoonbaar" }, { waarde: "?", label: "Nog te beoordelen" }], toon: (f, a) => a.bezwaar.tijdig === false && k(f, "bijzondereOmstandigheden") === "ja" },
    { id: "massaalBezwaar", groep: "Bezwaar en beroep", type: "keuze", vraag: "Valt het bezwaar onder de massaal bezwaarprocedure?", hulp: "Collectieve uitspraak van 4 februari 2022 (Stcrt. 2022, 4198): tijdige bezwaren tegen aanslagen 2017–2020, ingediend tot en met 3 februari 2022 en waarop nog geen uitspraak was gedaan.", opties: JA_NEE, toon: (f, a) => a.jaar && a.jaar <= 2020 && a.bezwaar.gemeld === "ja" && a.bezwaar.ontvankelijk === true },
    { id: "bezwaarAfloop", groep: "Bezwaar en beroep", type: "keuze", vraag: "Wat is de stand van het bezwaar?", opties: [{ waarde: "loopt", label: "Loopt nog (geen uitspraak)" }, { waarde: "uitspraak", label: "Uitspraak op bezwaar gedaan" }, { waarde: "ingetrokken", label: "Ingetrokken" }, { waarde: "?", label: "Onbekend" }], toon: (f, a) => a.bezwaar.gemeld === "ja" && a.bezwaar.ontvankelijk === true },
    { id: "intrekkingDatum", groep: "Bezwaar en beroep", type: "datum", vraag: "Datum van intrekking", toon: (f, a) => a.bezwaar.gemeld === "ja" && k(f, "bezwaarAfloop") === "ingetrokken" && a.stuk !== "intrekking" },
    { id: "uitspraakDatum", groep: "Bezwaar en beroep", type: "datum", vraag: "Dagtekening van de uitspraak op bezwaar", toon: (f, a) => a.bezwaar.gemeld === "ja" && a.bezwaar.ontvankelijk === true && k(f, "bezwaarAfloop") === "uitspraak", na: (a) => (a.beroepTermijn ? `Einde beroepstermijn: ${FB.datum.formatteerMetDag(a.beroepTermijn.einde)}` : "") },
    { id: "beroep", groep: "Bezwaar en beroep", type: "keuze", vraag: "Is beroep ingesteld bij de rechtbank?", opties: JA_NEE, toon: (f, a) => a.bezwaar.gemeld === "ja" && k(f, "bezwaarAfloop") === "uitspraak" && FB.datum.isDatum(f.uitspraakDatum) },
    { id: "beroepStatus", groep: "Bezwaar en beroep", type: "keuze", vraag: "Loopt de gerechtelijke procedure nog (beroep, hoger beroep of cassatie)?", opties: [{ waarde: "loopt", label: "Loopt nog" }, { waarde: "afgerond", label: "Afgerond, er staat niets meer open" }, { waarde: "?", label: "Onbekend" }], toon: (f) => k(f, "beroep") === "ja" && k(f, "bezwaarAfloop") === "uitspraak" },
    { id: "beroepAfgerondDatum", groep: "Bezwaar en beroep", type: "datum", vraag: "Datum waarop de laatste uitspraak onherroepelijk werd", toon: (f) => k(f, "beroep") === "ja" && k(f, "beroepStatus") === "afgerond" },

    // ── Ontvangen stuk ──
    { id: "gesteldeTermijn", groep: "Ontvangen stuk", type: "datum", vraag: "Einde van de door de inspecteur gestelde termijn", hulp: (f, a) => (a.documentsoort === "aanvullende-motivering" ? "De hersteltermijn voor het aanvullen van de gronden (art. 6:6 Awb)." : "De reactietermijn uit de brief waarin om de stukken is gevraagd."), toon: (f, a) => a.stuk === "aanvulling", na: (a) => tijdigTekst(a.gesteld) },
    { id: "beslistermijnVerstreken", groep: "Ontvangen stuk", type: "keuze", vraag: "Was de beslistermijn verstreken toen de ingebrekestelling werd ontvangen?", hulp: (f, a) => `De dwangsom begint pas als de beslistermijn is verstreken (art. 4:17 lid 3 Awb).${a.beslistermijnBezwaar ? ` Indicatie beslistermijn bezwaar: tot en met ${FB.datum.formatteer(a.beslistermijnBezwaar)} (art. 7:10 Awb, zonder verdaging of opschorting).` : ""}`, opties: JA_NEE, toon: (f, a) => a.stuk === "ingebrekestelling" },
    { id: "stukStrekking", groep: "Ontvangen stuk", type: "keuze", vraag: "Vraagt het stuk naar inhoud om wijziging of vermindering van de aanslag?", hulp: "De inhoud is beslissend, niet de titel. Binnen de bezwaartermijn is zo'n stuk een bezwaarschrift.", opties: JA_NEE, toon: (f, a) => a.vraagStrekking },
    { id: "eerderVerzoek", groep: "Ontvangen stuk", type: "keuze", vraag: "Is eerder al een verzoek om ambtshalve vermindering over dit jaar ingediend?", opties: JA_NEE, toon: (f, a) => a.definitief && a.onherroepelijk.status !== "lopend" },
    { id: "eerderVerzoekDatum", groep: "Ontvangen stuk", type: "datum", vraag: "Ontvangstdatum van dat eerdere verzoek", toon: (f) => k(f, "eerderVerzoek") === "ja" },
    { id: "eerderVerzoekBeslist", groep: "Ontvangen stuk", type: "keuze", vraag: "Is op dat eerdere verzoek al beslist?", opties: JA_NEE, toon: (f) => k(f, "eerderVerzoek") === "ja" },

    // ── Bijzonderheden (optioneel) ──
    { id: "andereGrond", groep: "Bijzonderheden", type: "keuze", optioneel: true, vraag: "Voert de belastingplichtige ook andere gronden aan dan box 3?", opties: JA_NEE },
    { id: "adviseur", groep: "Bijzonderheden", type: "keuze", optioneel: true, vraag: "Is er een fiscaal dienstverlener of rechtsbijstandverlener?", opties: JA_NEE },
    { id: "motiveringsbrief", groep: "Bijzonderheden", type: "keuze", optioneel: true, vraag: "Is een motiveringsbrief verstuurd?", opties: JA_NEE, toon: (f) => definitief(f) },
    { id: "motiveringsbriefDatum", groep: "Bijzonderheden", type: "datum", optioneel: true, vraag: "Dagtekening van de motiveringsbrief", toon: (f) => k(f, "motiveringsbrief") === "ja", na: (a) => (a.motivering?.einde ? `Motiveringstermijn tot en met ${FB.datum.formatteerMetDag(a.motivering.einde)}` : "") },

    // ── Correctie (optioneel) ──
    { id: "onherroepelijkCorrectie", groep: "Correctie", type: "datum", optioneel: true, vraag: "Datum van onherroepelijkheid handmatig vaststellen", hulp: "Alleen als de berekende datum niet klopt, bijvoorbeeld door feiten die de tool niet kent. Motivering is verplicht.", toon: definitief },
    { id: "onherroepelijkMotivering", groep: "Correctie", type: "tekst", optioneel: true, vraag: "Motivering van de correctie", toon: (f) => definitief(f) && FB.datum.isDatum(f.onherroepelijkCorrectie) },
  ];

  function isBeantwoord(f, vraag) {
    const waarde = f[vraag.id];
    if (vraag.geenOnbekend && waarde === "?") return false; // eerder 'Onbekend' gekozen, optie bestaat niet meer
    return waarde !== undefined && waarde !== null && waarde !== "";
  }

  // Bepaalt welke vragen getoond worden en welke de 'volgende' is.
  function zichtbareVragen(f, a) {
    const lijst = [];
    let volgende = null;
    for (const vraag of VRAGEN) {
      if (vraag.toon && !vraag.toon(f, a)) continue;
      if (vraag.optioneel) {
        if (volgende) continue; // optionele vragen pas tonen als alle verplichte vragen beantwoord zijn
        lijst.push({ vraag, beantwoord: isBeantwoord(f, vraag) });
        continue;
      }
      if (volgende) continue;
      const beantwoord = isBeantwoord(f, vraag);
      lijst.push({ vraag, beantwoord });
      if (!beantwoord) volgende = vraag;
    }
    // De beoordelingsdatum en het kenmerk staan altijd bovenaan.
    return { lijst, volgende, compleet: !volgende };
  }

  // Waarden van vragen die niet meer zichtbaar zijn, tellen niet mee.
  function opschonen(f) {
    const schoon = { ...f };
    for (let ronde = 0; ronde < 3; ronde += 1) {
      const a = FB.feiten.afleiden(schoon);
      for (const vraag of VRAGEN) {
        if (vraag.toon && !vraag.toon(schoon, a) && schoon[vraag.id] !== undefined) delete schoon[vraag.id];
      }
    }
    return schoon;
  }

  FB.vragen = { VRAGEN, zichtbareVragen, opschonen, isBeantwoord };
})(window.FB = window.FB || {});
