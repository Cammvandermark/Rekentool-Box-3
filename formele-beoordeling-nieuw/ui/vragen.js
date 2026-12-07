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
  // Definitieve aanslag aanwezig (ook bij navordering, vermindering of een ambtshalve
  // vastgestelde aanslag): afgeleid in kern/feiten.js.
  const definitief = (f, a) => Boolean(a?.definitief);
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

  // Eerder verzoek en eerdere procedure.
  const EERDER = "Eerder verzoek en procedure";
  const eerderJa = (f, a) => Boolean(a.eerder?.vraag) && k(f, "eerderVerzoek") === "ja";
  const beschikking = (f, a) => eerderJa(f, a) && ["afgewezen", "deels"].includes(k(f, "eerderVerzoekStatus"));
  const uitnodigingJa = (f, a) => Boolean(a.eerder?.context) && k(f, "uitnodiging") === "ja";
  const eindeBeschikking = (a) => {
    const t = a.eerder?.beschikking?.termijn;
    if (!t) return "";
    const vanaf = a.eerder.beschikking.startBron === "bekendmaking" ? `, gerekend vanaf de bekendmaking op ${FB.datum.formatteer(a.eerder.beschikking.start)}` : "";
    return `Einde bezwaartermijn beschikking: ${FB.datum.formatteerMetDag(t.einde)}${vanaf}${t.verschoven ? " (verlengd, Algemene termijnenwet)" : ""}`;
  };

  // De vragen over een eerder verzoek staan op twee plaatsen in de lijst. Na een OWR,
  // verzoek of aanvulling ná de vijfjaarsgrens horen ze bij vraag 2 (ontvangstdatum en
  // termijnsignalering). Anders verschijnen ze, zoals voorheen, na de vragen over
  // aanslag en bezwaar. Er is steeds maar één plaats zichtbaar.
  const EERDER_VRAGEN = [
    { id: "eerderVerzoek", type: "keuze", vraag: "Is er eerder een verzoek om ambtshalve vermindering ingediend voor dit belastingjaar?", hulp: (f, a) => (a.eerder?.context ? `Het document is ontvangen na de reguliere vijfjaarsgrens (${FB.datum.formatteer(a.eerder.grens)}). Een eerder verzoek kan bepalend zijn.` : ""), opties: JA_NEE, toon: (f, a) => Boolean(a.eerder?.vraag) },
    { id: "eerderVerzoekDatum", type: "datum", vraag: "Ontvangstdatum van het eerdere verzoek", toon: eerderJa, na: (a) => (a.eerder?.tijdig === true ? `Binnen de reguliere vijfjaarsgrens (${FB.datum.formatteer(a.eerder.grens)}).` : a.eerder?.tijdig === false ? `Na de reguliere vijfjaarsgrens (${FB.datum.formatteer(a.eerder.grens)}).` : "") },
    { id: "eerderVerzoekStatus", type: "keuze", vraag: "Wat is de huidige status van het eerdere verzoek?", opties: [{ waarde: "behandeling", label: "Nog in behandeling" }, { waarde: "toegewezen", label: "Volledig toegewezen" }, { waarde: "deels", label: "Gedeeltelijk toegewezen" }, { waarde: "afgewezen", label: "Afgewezen" }, { waarde: "ingetrokken", label: "Ingetrokken" }, { waarde: "?", label: "Onbekend" }], toon: eerderJa },
    { id: "beschikkingDagtekening", type: "datum", vraag: "Dagtekening van de beschikking", toon: beschikking, na: eindeBeschikking },
    { id: "beschikkingLater", type: "keuze", vraag: "Is de beschikking later bekendgemaakt dan de dagtekening?", hulp: "Art. 22j onderdeel a AWR: dan begint de bezwaartermijn op de dag na de bekendmaking.", opties: JA_NEE, toon: (f, a) => beschikking(f, a) && FB.datum.isDatum(f.beschikkingDagtekening) },
    { id: "beschikkingBekendmaking", type: "datum", vraag: "Datum van bekendmaking", toon: (f, a) => beschikking(f, a) && FB.datum.isDatum(f.beschikkingDagtekening) && k(f, "beschikkingLater") === "ja", na: eindeBeschikking },
    { id: "beschikkingBezwaar", type: "keuze", vraag: "Is er bezwaar gemaakt tegen deze beschikking?", opties: [{ waarde: "nee", label: "Nee" }, { waarde: "loopt", label: "Ja, bezwaar loopt nog" }, { waarde: "uitspraak", label: "Ja, uitspraak op bezwaar gedaan" }, { waarde: "?", label: "Onbekend" }], toon: beschikking },
    { id: "beschikkingUitspraak", type: "datum", vraag: "Dagtekening van de uitspraak op bezwaar", toon: (f, a) => beschikking(f, a) && k(f, "beschikkingBezwaar") === "uitspraak", na: (a) => (a.eerder?.beroepTermijn ? `Einde beroepstermijn: ${FB.datum.formatteerMetDag(a.eerder.beroepTermijn.einde)} (art. 6:7 Awb, art. 26c AWR)` : "") },
    { id: "beschikkingBeroep", type: "keuze", vraag: "Loopt er een gerechtelijke procedure tegen de uitspraak op bezwaar?", opties: [{ waarde: "loopt", label: "Ja, loopt nog" }, { waarde: "afgerond", label: "Ja, afgerond" }, { waarde: "nee", label: "Nee, geen beroep ingesteld" }, { waarde: "?", label: "Onbekend" }], toon: (f, a) => beschikking(f, a) && k(f, "beschikkingBezwaar") === "uitspraak" },
    { id: "nieuwDoel", alleenNaGrens: true, type: "keuze", vraag: "Wat wil de belastingplichtige met het nieuw ontvangen document bereiken?", hulp: "Beslissend is de inhoud en bedoeling van het document, niet de titel (art. 6:5 Awb).", opties: [{ waarde: "aanvullen-verzoek", label: "Aanvullen van een nog lopend verzoek" }, { waarde: "beschikking", label: "Opkomen tegen een eerder genomen beschikking" }, { waarde: "aanvullen-bezwaar", label: "Aanvullen van een lopend bezwaar" }, { waarde: "aanvullen-rechter", label: "Aanvullen van een gerechtelijke procedure" }, { waarde: "opnieuw", label: "Opnieuw verzoeken om vermindering" }, { waarde: "uitnodiging", label: "Reageren op een uitnodiging voor het indienen van een OWR" }, { waarde: "anders", label: "Anders" }, { waarde: "?", label: "Onbekend" }], toon: (f, a) => Boolean(a.eerder?.context) && ["ja", "?"].includes(f.eerderVerzoek) },
    { id: "uitnodiging", alleenNaGrens: true, type: "keuze", vraag: "Heeft de Belastingdienst de belastingplichtige uitgenodigd om werkelijk rendement door te geven?", hulp: "Een uitnodiging levert niet automatisch een nieuwe wettelijke termijn op.", opties: JA_NEE, toon: (f, a) => Boolean(a.eerder?.context) && ["ja", "nee", "?"].includes(f.eerderVerzoek) },
    { id: "uitnodigingDatum", alleenNaGrens: true, type: "datum", vraag: "Dagtekening van de uitnodigingsbrief", toon: uitnodigingJa },
    { id: "uitnodigingUiterste", alleenNaGrens: true, type: "datum", vraag: "Uiterste reactiedatum volgens de brief", toon: uitnodigingJa },
    { id: "uitnodigingUitstel", alleenNaGrens: true, type: "keuze", vraag: "Is uitstel verleend voor de reactie?", opties: JA_NEE, toon: uitnodigingJa },
    { id: "uitnodigingUitstelTot", alleenNaGrens: true, type: "datum", vraag: "Uitstel verleend tot en met", toon: (f, a) => uitnodigingJa(f, a) && k(f, "uitnodigingUitstel") === "ja" },
    { id: "uitnodigingGrondslag", alleenNaGrens: true, type: "tekst", optioneel: true, vraag: "Grondslag of aanleiding van de uitnodiging, indien bekend", toon: uitnodigingJa },
  ];
  function eerderBlok(naGrens) {
    const opDezePlaats = (a) => Boolean(a.eerder?.vraag) && Boolean(a.eerder.context) === naGrens;
    return EERDER_VRAGEN
      .filter((vraag) => naGrens || !vraag.alleenNaGrens)
      .map((vraag) => ({ ...vraag, groep: naGrens ? EERDER : "Ontvangen stuk", toon: (f, a) => opDezePlaats(a) && vraag.toon(f, a) }));
  }

  // ── Vraag 3: aanslagstatus en aanslaggegevens ──────────────────────────────
  // Er kunnen meerdere aanslagen en beschikkingen naast elkaar bestaan: de gekozen
  // status sluit andere besluiten niet uit (zie het besluitenregister, kern/besluiten.js).
  const A = "Aanslag";
  const status = (f, ...waarden) => waarden.includes(k(f, "aanslag"));
  const verminderingBlok = (f, a) => Boolean(a?.verminderingBlok);
  const eindeBesluit = (label, besluitId) => (a) => {
    const b = a.besluiten?.find((item) => item.id === besluitId);
    if (!b?.termijn?.einde) return "";
    return `${label}: ${FB.datum.formatteerMetDag(b.termijn.einde)}${b.termijn.startBron === "bekendmaking" ? `, gerekend vanaf de bekendmaking op ${FB.datum.formatteer(b.termijn.start)}` : ""}${b.termijn.verschoven ? " (verlengd, Algemene termijnenwet)" : ""}`;
  };
  const eindeNav = eindeBesluit("Einde bezwaartermijn navorderingsaanslag", "navordering");
  const eindeVermindering = eindeBesluit("Einde bezwaartermijn verminderingsbeschikking", "vermindering");
  const oorspronkelijk = (f) => (status(f, "navordering", "verminderd") ? "oorspronkelijke " : "");
  const AANSLAG_VRAGEN = [
    { id: "aanslag", groep: A, type: "keuze", vraag: "Wat is de huidige aanslagstatus?", hulp: "Meerdere aanslagen en beschikkingen kunnen naast elkaar bestaan. Kies de status die nu bepalend is; andere besluiten kunt u registreren in het besluitenregister.", opties: [
      { waarde: "geen-aangifte", label: "Nog geen aangifte ingediend" },
      { waarde: "aangifte", label: "Aangifte ingediend, nog geen aanslag opgelegd" },
      { waarde: "voorlopig", label: "Alleen voorlopige aanslag opgelegd" },
      { waarde: "definitief", label: "Definitieve aanslag opgelegd" },
      { waarde: "navordering", label: "Navorderingsaanslag opgelegd" },
      { waarde: "verminderd", label: "Aanslag reeds verminderd" },
      { waarde: "?", label: "Onbekend" },
    ], vervallen: ["geen"], na: (a) => (a.aanslagStatus === "onbekend" ? "Onvoldoende gegevens om de toepasselijke formele behandelroute en termijnen vast te stellen. Aanvullend dossieronderzoek noodzakelijk." : "") },

    // 3.1 Nog geen aangifte ingediend
    { id: "aangifteUitgenodigd", groep: A, type: "keuze", vraag: "Is de belastingplichtige uitgenodigd om aangifte te doen?", opties: JA_NEE, toon: (f) => status(f, "geen-aangifte") },
    { id: "ambtshalveAanslag", groep: A, type: "keuze", vraag: "Is er een ambtshalve vastgestelde aanslag opgelegd?", hulp: "Zo ja, dan wordt die als definitieve aanslag geregistreerd en volgen de vragen over dagtekening en bezwaar.", opties: JA_NEE, toon: (f) => status(f, "geen-aangifte") },
    { id: "aangiftetermijnVerstreken", groep: A, type: "keuze", vraag: "Is de aangiftetermijn verstreken?", opties: JA_NEE, toon: (f) => status(f, "geen-aangifte") && k(f, "ambtshalveAanslag") !== "ja" },
    { id: "aangifteUitstel", groep: A, type: "keuze", vraag: "Is er uitstel verleend voor het doen van aangifte?", opties: JA_NEE, toon: (f) => status(f, "geen-aangifte") && k(f, "ambtshalveAanslag") !== "ja" },

    // 3.2 Aangifte ingediend, nog geen aanslag
    { id: "aangifteOntvangst", groep: A, type: "datum", vraag: "Ontvangstdatum van de aangifte", toon: (f, a) => status(f, "aangifte") && !["aangifte", "gewijzigde-aangifte"].includes(a.documentsoort) },
    { id: "gewijzigdeAangifte", groep: A, type: "keuze", vraag: "Is er een gewijzigde aangifte ingediend?", opties: JA_NEE, toon: (f, a) => status(f, "aangifte") && a.documentsoort !== "gewijzigde-aangifte" },
    { id: "aangifteInBehandeling", groep: A, type: "keuze", vraag: "Is de aangifte nog in behandeling?", opties: JA_NEE, toon: (f) => status(f, "aangifte") },

    // 3.3 Alleen voorlopige aanslag
    { id: "voorlopigDagtekening", groep: A, type: "datum", vraag: "Dagtekening van de voorlopige aanslag", toon: (f) => status(f, "voorlopig") },
    { id: "voorlopigHerzien", groep: A, type: "keuze", vraag: "Is de voorlopige aanslag eerder herzien?", opties: JA_NEE, toon: (f) => status(f, "voorlopig") },
    { id: "herzieningVerzocht", groep: A, type: "keuze", vraag: "Is er eerder een verzoek om herziening ingediend?", opties: JA_NEE, toon: (f) => status(f, "voorlopig") },
    { id: "herzieningBeslist", groep: A, type: "keuze", vraag: "Is op dat verzoek om herziening al beslist?", opties: JA_NEE, toon: (f) => status(f, "voorlopig") && k(f, "herzieningVerzocht") === "ja" },
    { id: "alsnogDefinitief", groep: A, type: "keuze", vraag: "Is er inmiddels ook een definitieve aanslag opgelegd?", opties: JA_NEE, toon: (f) => status(f, "voorlopig") },

    // 3.4 Definitieve aanslag (ook de oorspronkelijke aanslag bij 3.5 en 3.6)
    { id: "dagtekening", groep: A, type: "datum", vraag: (f) => `Dagtekening van de ${oorspronkelijk(f)}definitieve aanslag`, toon: definitief, na: eindeBezwaar },
    { id: "uitreikingLater", groep: A, type: "keuze", vraag: (f) => `Is de ${oorspronkelijk(f)}aanslag later bekendgemaakt (uitgereikt of verzonden) dan de dagtekening?`, hulp: "Art. 22j AWR: dan begint de bezwaartermijn later.", opties: JA_NEE, toon: definitief, uitstelbaar: "bekendmaking" },
    { id: "uitreikingDatum", groep: A, type: "datum", vraag: "Datum van bekendmaking (uitreiking of verzending)", toon: (f, a) => definitief(f, a) && k(f, "uitreikingLater") === "ja", na: eindeBezwaar },

    // 3.5 Navorderingsaanslag (termijnen afzonderlijk van de oorspronkelijke aanslag)
    { id: "navDagtekening", groep: A, type: "datum", vraag: "Dagtekening van de navorderingsaanslag", toon: (f) => status(f, "navordering"), na: eindeNav },
    { id: "navLater", groep: A, type: "keuze", vraag: "Is de navorderingsaanslag later bekendgemaakt dan de dagtekening?", hulp: "Art. 22j AWR: dan begint de bezwaartermijn tegen de navorderingsaanslag later.", opties: JA_NEE, toon: (f) => status(f, "navordering") },
    { id: "navBekendmaking", groep: A, type: "datum", vraag: "Datum van bekendmaking van de navorderingsaanslag", toon: (f) => status(f, "navordering") && k(f, "navLater") === "ja", na: eindeNav },
    { id: "navMeerdere", groep: A, type: "keuze", vraag: "Zijn er meerdere navorderingsaanslagen?", hulp: "Registreer dan iedere navorderingsaanslag afzonderlijk in het besluitenregister.", opties: JA_NEE, toon: (f) => status(f, "navordering") },
    { id: "navBox3", groep: A, type: "keuze", vraag: "Heeft de navordering betrekking op box 3?", opties: JA_NEE, toon: (f) => status(f, "navordering") },
    { id: "navBezwaar", groep: A, type: "keuze", vraag: "Is er bezwaar gemaakt tegen de navorderingsaanslag?", opties: [{ waarde: "nee", label: "Nee" }, { waarde: "loopt", label: "Ja, bezwaar loopt nog" }, { waarde: "afgerond", label: "Ja, uitspraak op bezwaar gedaan" }, { waarde: "?", label: "Onbekend" }], toon: (f) => status(f, "navordering") },

    // 3.6 Aanslag reeds verminderd
    { id: "aanslagVerminderd", groep: A, type: "keuze", vraag: "Is de aanslag inmiddels verminderd?", opties: JA_NEE, toon: (f, a) => status(f, "definitief") && definitief(f, a) },
    { id: "verminderingDagtekening", groep: A, type: "datum", vraag: "Dagtekening van de verminderingsbeschikking", toon: verminderingBlok, na: eindeVermindering },
    { id: "verminderingAanleiding", groep: A, type: "keuze", vraag: "Wat was de aanleiding voor de vermindering?", opties: [
      { waarde: "uitspraak-bezwaar", label: "Uitspraak op bezwaar" }, { waarde: "ambtshalve", label: "Ambtshalve vermindering" },
      { waarde: "rechtsherstel", label: "Box 3-rechtsherstel" }, { waarde: "tegenbewijs", label: "Tegenbewijs werkelijk rendement" },
      { waarde: "rechter", label: "Uitvoering rechterlijke uitspraak" }, { waarde: "overig", label: "Overige aanleiding" }, { waarde: "?", label: "Onbekend" },
    ], toon: verminderingBlok },
    { id: "verminderingOmvang", groep: A, type: "keuze", vraag: "Is de vermindering volledig of gedeeltelijk tegemoetgekomen aan het eerdere verzoek?", opties: [{ waarde: "volledig", label: "Volledig" }, { waarde: "gedeeltelijk", label: "Gedeeltelijk" }, { waarde: "geen-verzoek", label: "Er was geen verzoek" }, { waarde: "?", label: "Onbekend" }], toon: verminderingBlok },
    { id: "verminderingGeschil", groep: A, type: "keuze", vraag: "Is er nog een geschil over de vermindering?", opties: JA_NEE, toon: verminderingBlok },
    { id: "verminderingBeschikking", groep: A, type: "keuze", vraag: "Is er een afzonderlijke voor bezwaar vatbare beschikking afgegeven?", opties: JA_NEE, toon: verminderingBlok },

    // Andere besluiten (besluitenregister)
    { id: "andereBesluiten", groep: A, type: "keuze", vraag: "Zijn er andere relevante aanslagen of beschikkingen aanwezig?", hulp: "Bijvoorbeeld een herziene voorlopige aanslag, een (tweede) navorderingsaanslag of een beschikking op een verzoek.", opties: JA_NEE, toon: (f, a) => status(f, "voorlopig", "definitief", "navordering", "verminderd") || Boolean(a.ambtshalveAanslag), na: (a) => (a.aanslaggegevens?.andere === "ja" ? "Registreer ieder besluit met 'Besluit toevoegen' in het besluitenregister onder de vragen." : "") },

    // 5. Tegen welk besluit is het document gericht?
    { id: "doelBesluit", groep: A, type: "keuze", vraag: "Op welk besluit heeft het ontvangen document betrekking?", hulp: "Baseer dit op de inhoud van het document, niet uitsluitend op de titel (art. 6:5 Awb).", opties: (f, a) => [
      ...FB.besluiten.relevant(a).map((b) => ({ waarde: `b:${b.id}`, label: `${b.label}${b.dagtekening ? ` (${FB.datum.formatteer(b.dagtekening)})` : ""}${b.kenmerk ? ` · ${b.kenmerk}` : ""}` })),
      { waarde: "meerdere", label: "Meerdere besluiten" }, { waarde: "geen", label: "Geen specifiek besluit" }, { waarde: "?", label: "Onduidelijk" },
    ], toon: (f, a) => Boolean(a.doelVraag) },
  ];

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
    { id: "kanaal", groep: "Ontvangen document", type: "keuze", vraag: "Via welk kanaal is het document ontvangen?", opties: [{ waarde: "post", label: "Post" }, { waarde: "digitaal", label: "Digitaal" }, { waarde: "persoonlijk", label: "Persoonlijk" }, { waarde: "overig", label: "Overig" }, { waarde: "?", label: "Onbekend" }], toon: heeftDocument, uitstelbaar: "kanaal" },
    { id: "verzendStatus", groep: "Ontvangen document", type: "keuze", vraag: "Verzenddatum", hulp: (f, a) => (["bezwaar", "beroep"].includes(a.stuk) ? "Per post: tijdig als vóór het einde van de termijn verzonden en uiterlijk een week daarna ontvangen (art. 6:9 lid 2 Awb)." : "Wordt gebruikt om te signaleren of de verzenddatum nader onderzocht moet worden."), opties: [{ waarde: "datum", label: "Datum" }, { waarde: "?", label: "Onbekend" }, { waarde: "nvt", label: "N.v.t." }], toon: (f, a) => heeftDocument(f, a) && ["post", "overig"].includes(k(f, "kanaal")) },
    { id: "verzendDatum", groep: "Ontvangen document", type: "datum", geenOnbekend: true, vraag: "Verzenddatum (poststempel)", toon: (f, a) => heeftDocument(f, a) && ["post", "overig"].includes(k(f, "kanaal")) && k(f, "verzendStatus") === "datum" },
    { id: "verzendAantoonbaar", groep: "Ontvangen document", type: "keuze", vraag: "Is de verzenddatum aantoonbaar?", hulp: "Bijvoorbeeld met een poststempel of verzendbewijs.", opties: [{ waarde: "ja", label: "Ja" }, { waarde: "nee", label: "Nee" }], geenOnbekend: true, toon: (f, a) => heeftDocument(f, a) && ["post", "overig"].includes(k(f, "kanaal")) && k(f, "verzendStatus") === "datum" },
    { id: "eldersIngediend", groep: "Ontvangen document", type: "keuze", vraag: "Is het document eerder elders ingediend?", hulp: "Bijvoorbeeld bij een ander bestuursorgaan of bij de rechtbank.", opties: JA_NEE, toon: heeftDocument, uitstelbaar: "elders" },
    { id: "eldersDatum", groep: "Ontvangen document", type: "datum", vraag: "Datum van ontvangst bij die andere instantie", hulp: "Bij een bezwaar- of beroepschrift geldt de datum van ontvangst bij de onbevoegde instantie als indieningsdatum (art. 6:15 Awb).", toon: (f, a) => heeftDocument(f, a) && k(f, "eldersIngediend") === "ja" && (["bezwaar", "beroep"].includes(a.stuk) || k(f, "nieuwDoel") === "beschikking") },
    { id: "aanvulling", groep: "Ontvangen document", type: "keuze", vraag: "Is het een aanvulling op een eerdere procedure?", opties: JA_NEE, toon: (f, a) => heeftDocument(f, a) && a.stuk !== "aanvulling" },

    // ── Eerder verzoek en eerdere procedure (onderdeel van vraag 2) ──
    // Na een OWR, verzoek of aanvulling ná de reguliere vijfjaarsgrens (zie `bepaalEerder`).
    ...eerderBlok(true),

    // ── Vraag 3: aanslagstatus en aanslaggegevens ──
    ...AANSLAG_VRAGEN,

    // ── Bezwaar ──
    { id: "bezwaar", groep: "Bezwaar en beroep", type: "keuze", vraag: "Is eerder (vóór het nu ontvangen stuk) bezwaar gemaakt tegen deze aanslag?", opties: JA_NEE, toon: definitief },
    { id: "bezwaarOntvangst", groep: "Bezwaar en beroep", type: "datum", vraag: "Ontvangstdatum van het bezwaarschrift", toon: (f, a) => definitief(f, a) && k(f, "bezwaar") === "ja", na: (a) => (a.bezwaar.tijdig === true ? "Tijdig ingediend." : a.bezwaar.tijdig === false ? "Na het einde van de bezwaartermijn." : "") },
    { id: "bezwaarPerPost", groep: "Bezwaar en beroep", type: "keuze", vraag: "Is het bezwaarschrift per post verzonden?", hulp: "Art. 6:9 lid 2 Awb: tijdig als het vóór het einde van de termijn ter post is bezorgd en uiterlijk een week daarna is ontvangen.", opties: JA_NEE, toon: (f, a) => a.bezwaar.gemeld === "ja" && a.bezwaar.ontvangst && a.bezwaarTermijn && a.bezwaar.ontvangst > a.bezwaarTermijn.einde },
    { id: "bezwaarVerzonden", groep: "Bezwaar en beroep", type: "datum", vraag: "Verzenddatum (poststempel)", toon: (f, a) => a.bezwaar.gemeld === "ja" && k(f, "bezwaarPerPost") === "ja" && a.bezwaar.ontvangst > a.bezwaarTermijn?.einde },
    { id: "bijzondereOmstandigheden", groep: "Bezwaar en beroep", type: "keuze", vraag: "Beroept de belastingplichtige zich op bijzondere omstandigheden voor de late indiening?", hulp: "Art. 6:11 Awb: verschoonbare termijnoverschrijding.", opties: JA_NEE, toon: (f, a) => a.bezwaar.tijdig === false, naUitzonderingen: true },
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
    ...eerderBlok(false),

    // ── Bijzonderheden (optioneel) ──
    { id: "andereGrond", groep: "Bijzonderheden", type: "keuze", optioneel: true, vraag: "Voert de belastingplichtige ook andere gronden aan dan box 3?", opties: JA_NEE },
    { id: "adviseur", groep: "Bijzonderheden", type: "keuze", optioneel: true, vraag: "Is er een fiscaal dienstverlener of rechtsbijstandverlener?", opties: JA_NEE },
    { id: "motiveringsbrief", groep: "Bijzonderheden", type: "keuze", optioneel: true, vraag: "Is een motiveringsbrief verstuurd?", opties: JA_NEE, toon: (f, a) => definitief(f, a) },
    { id: "motiveringsbriefDatum", groep: "Bijzonderheden", type: "datum", optioneel: true, vraag: "Dagtekening van de motiveringsbrief", toon: (f) => k(f, "motiveringsbrief") === "ja", na: (a) => (a.motivering?.einde ? `Motiveringstermijn tot en met ${FB.datum.formatteerMetDag(a.motivering.einde)}` : "") },

    // ── Correctie (optioneel) ──
    { id: "onherroepelijkCorrectie", groep: "Correctie", type: "datum", optioneel: true, vraag: "Datum van onherroepelijkheid handmatig vaststellen", hulp: "Alleen als de berekende datum niet klopt, bijvoorbeeld door feiten die de tool niet kent. Motivering is verplicht.", toon: definitief },
    { id: "onherroepelijkMotivering", groep: "Correctie", type: "tekst", optioneel: true, vraag: "Motivering van de correctie", toon: (f, a) => definitief(f, a) && FB.datum.isDatum(f.onherroepelijkCorrectie) },
  ];

  // Vraagtekst en opties kunnen afhangen van de antwoorden.
  const tekstVan = (vraag, f, a) => (typeof vraag.vraag === "function" ? vraag.vraag(f, a) : vraag.vraag);
  const optiesVan = (vraag, f, a) => (typeof vraag.opties === "function" ? vraag.opties(f, a) : vraag.opties);

  function isBeantwoord(f, vraag) {
    const waarde = f[vraag.id];
    if (vraag.vervallen?.includes(waarde)) return false; // waarde uit een oudere versie van de vragenlijst
    if (vraag.geenOnbekend && waarde === "?") return false; // eerder 'Onbekend' gekozen, optie bestaat niet meer
    return waarde !== undefined && waarde !== null && waarde !== "";
  }

  // Bepaalt welke vragen getoond worden en welke de 'volgende' is.
  //
  // Snelle route (stap 1): een vraag met `uitstelbaar` (een gunstige uitzondering:
  // kanaal/verzending, indiening elders, latere bekendmaking) houdt de vragenlijst
  // niet op. Zijn alle andere verplichte vragen beantwoord, dan wordt ze alsnog
  // gesteld, tenzij `a.snelleRoute` vaststelt dat het antwoord de uitkomst niet kan
  // wijzigen; dan is ze 'overgeslagen'. Een vraag met `naUitzonderingen`
  // (verschoonbaarheid) komt pas als de uitgestelde vragen zijn afgehandeld.
  // Met `alle` werkt de lijst als vanouds; `open` bevat vragen die de behandelaar
  // toch wil invullen.
  function zichtbareVragen(f, a, { alle = false, open = null } = {}) {
    const lijst = [];
    let volgende = null;
    const uitgesteld = [];
    const overgeslagen = [];
    // Uitgestelde vragen afhandelen: overslaan als het antwoord niet uitmaakt, anders stellen.
    const handelAf = () => {
      for (const item of uitgesteld.splice(0)) {
        item.uitgesteld = false;
        if (a?.snelleRoute?.[item.vraag.uitstelbaar]) {
          item.overgeslagen = true;
          overgeslagen.push(item.vraag);
        } else if (!volgende) {
          volgende = item.vraag;
        }
      }
    };
    for (const vraag of VRAGEN) {
      if (vraag.toon && !vraag.toon(f, a)) continue;
      if (vraag.optioneel) {
        if (volgende) continue; // optionele vragen pas tonen als alle verplichte vragen beantwoord zijn
        lijst.push({ vraag, beantwoord: isBeantwoord(f, vraag) });
        continue;
      }
      if (volgende) continue;
      const beantwoord = isBeantwoord(f, vraag);
      if (!beantwoord && vraag.uitstelbaar && !alle && !open?.has(vraag.id)) {
        const item = { vraag, beantwoord, uitgesteld: true };
        lijst.push(item);
        uitgesteld.push(item);
        continue;
      }
      if (!beantwoord && vraag.naUitzonderingen && uitgesteld.length) {
        handelAf();
        if (volgende) continue;
      }
      lijst.push({ vraag, beantwoord });
      if (!beantwoord) volgende = vraag;
    }
    if (!volgende) handelAf();
    return { lijst, volgende, compleet: !volgende, overgeslagen };
  }

  // Waarden van vragen die niet meer zichtbaar zijn, tellen niet mee.
  function opschonen(f) {
    const schoon = { ...f };
    for (let ronde = 0; ronde < 3; ronde += 1) {
      const a = FB.feiten.afleiden(schoon);
      // Een antwoord vervalt als geen enkele plaats van die vraag zichtbaar is.
      const zichtbaar = new Set(VRAGEN.filter((vraag) => !vraag.toon || vraag.toon(schoon, a)).map((vraag) => vraag.id));
      for (const vraag of VRAGEN) {
        if (!zichtbaar.has(vraag.id) && schoon[vraag.id] !== undefined) delete schoon[vraag.id];
        // Een keuze die niet meer bestaat (bijv. een verwijderd besluit) vervalt.
        if (zichtbaar.has(vraag.id) && typeof vraag.opties === "function" && schoon[vraag.id] !== undefined
          && !vraag.opties(schoon, a).some((optie) => optie.waarde === schoon[vraag.id])) delete schoon[vraag.id];
      }
      // Geregistreerde besluiten (schoon.besluiten) zijn geen antwoord op een vraag en blijven staan.
    }
    return schoon;
  }

  // Waarom een vraag in de snelle route niet nodig is (scherm en rapport).
  const SNELLE_REDEN = {
    kanaal: "Het stuk is op de ontvangstdatum al binnen de termijn ontvangen; verzending per post (art. 6:9 lid 2 Awb) kan dat niet verbeteren.",
    elders: "Het stuk is op de ontvangstdatum al binnen de termijn ontvangen; een eerdere indiening elders (art. 6:15 Awb) kan dat niet verbeteren.",
    bekendmaking: "Het stuk is binnen de termijn vanaf de dagtekening ontvangen; een latere bekendmaking (art. 22j AWR) verlengt de termijn alleen. Gerekend is met bekendmaking op de dagtekening.",
  };

  FB.vragen = { VRAGEN, SNELLE_REDEN, zichtbareVragen, opschonen, isBeantwoord, tekstVan, optiesVan };
})(window.FB = window.FB || {});
