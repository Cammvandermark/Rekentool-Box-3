"use strict";

// Eerder verzoek en eerdere procedure (vraag 2: ontvangstdatum en termijnsignalering).
//
// Wordt een OWR, verzoek om ambtshalve vermindering, aanvulling of brief ná de
// reguliere vijfjaarsgrens ontvangen, dan bepaalt kern/feiten.js (`bepaalEerder`)
// eerst de juridische status van een eerder verzoek en de bedoeling van het nieuwe
// document. Die uitkomst (`a.eerder.route`) is een VOORLOPIGE kwalificatie:
//   AANVULLING_VERZOEK    eerder tijdig verzoek nog in behandeling
//   BEZWAAR_TIJDIG        document betwist de beschikking, binnen de bezwaartermijn
//   BEZWAAR_TE_LAAT       idem, na de bezwaartermijn
//   MOGELIJK_BEZWAAR      binnen de bezwaartermijn ontvangen, bedoeling niet 'bezwaar'
//   AANVULLING_BEZWAAR    tegen de beschikking loopt al bezwaar
//   GERECHTELIJK          er loopt een gerechtelijke procedure
//   BEROEP_MOGELIJK       uitspraak op bezwaar gedaan, beroepstermijn loopt nog
//   HERHAALD_VERZOEK      eerdere procedure definitief afgesloten
//   ONDERZOEK_TOEGEWEZEN  eerder verzoek volledig toegewezen
//   ONDERZOEK_INGETROKKEN eerder verzoek ingetrokken
//   UITNODIGING           uitnodiging om werkelijk rendement door te geven
//   ONVOLDOENDE           gegevens ontbreken
// De tool geeft hier nooit een definitieve afwijzing of niet-ontvankelijkverklaring.

(function (FB) {
  const D = FB.datum;
  const fmt = D.formatteer;
  const ALLE = { belastingjaar_vanaf: 2017, belastingjaar_tot: 2099, volgorde: 45, laatst_gecontroleerd: "2026-12-07" };
  const VOORLOPIG = "VOORLOPIG_OORDEEL";
  const CONTROLE = "JURIDISCHE_CONTROLE_VEREIST";
  const route = (a, code) => a.eerder?.context && a.eerder.route === code;
  // Assen alleen zetten als de aanslag vaststaat; anders bepalen de aanslagregels de procedure.
  const assen = (a, waarden) => (a.onherroepelijkNu === "ja" ? waarden : {});
  const eerderTekst = (e) => `Eerder verzoek om ambtshalve vermindering ontvangen op ${fmt(e.datum)} (reguliere vijfjaarsgrens ${fmt(e.grens)})`;
  const docTekst = (a) => `${a.document.label} ontvangen op ${fmt(a.document.ontvangst)}`;

  function termijnTekst(e) {
    const b = e.beschikking;
    const t = b.termijn;
    const start = b.startBron === "bekendmaking" ? `de bekendmaking op ${fmt(b.start)}` : `de dagtekening ${fmt(b.dagtekening)}`;
    let tekst = `Bezwaartermijn tegen de beschikking van ${fmt(b.dagtekening)}: zes weken (art. 6:7 Awb) vanaf de dag na ${start} (art. 22j onderdeel a AWR), tot en met ${fmt(t.einde)}`;
    if (t.verschoven) tekst += ` (verlengd door de Algemene termijnenwet: ${t.reden})`;
    return `${tekst}.`;
  }

  function indieningTekst(a) {
    const d = a.document;
    return d.viaElders ? `ingediend op ${fmt(d.indiening)} bij een andere instantie (art. 6:15 Awb; hier ontvangen op ${fmt(d.ontvangst)})` : `ontvangen op ${fmt(d.indiening)}`;
  }

  function afsluitReden(e) {
    if (e.bezwaar === "nee" && e.beschikking?.termijn) return `geen bezwaar tegen de beschikking binnen de bezwaartermijn (tot en met ${fmt(e.beschikking.termijn.einde)})`;
    if (e.beroep === "afgerond") return "de gerechtelijke procedure is afgerond";
    if (e.beroep === "nee" && e.beroepTermijn) return `uitspraak op bezwaar van ${fmt(e.uitspraak)}, geen beroep binnen de beroepstermijn (tot en met ${fmt(e.beroepTermijn.einde)})`;
    return "de procedure is afgesloten";
  }

  FB.motor.registreerRegels([
    {
      ...ALLE,
      rule_id: "EP-001",
      onderwerp: "Eerder tijdig verzoek nog in behandeling",
      voorwaarden: ["Document na de vijfjaarsgrens", "Eerder verzoek binnen de vijfjaarsgrens", "Eerder verzoek nog in behandeling"],
      uitzonderingen: ["Een eerder tijdig verzoek maakt een later document niet automatisch tijdig: vast te stellen is dat het document hetzelfde verzoek aanvult."],
      juridische_grondslag: ["Art. 9.6 lid 2, 3 en 5 Wet IB 2001", "Art. 45aa onderdeel a URIB 2001", "Art. 6:5 Awb (inhoud beslissend)"],
      bronverwijzingen: ["wib-9.6", "urib-45aa", "awb-6:5"],
      uitkomst: "Mogelijke aanvulling op bestaand verzoek",
      motivering: "Een document dat een nog lopend, tijdig verzoek aanvult, wordt in dat verzoek betrokken; de ontvangstdatum van het eerdere verzoek is dan bepalend voor de vijfjaarsgrens.",
      als: ({ a }) => route(a, "AANVULLING_VERZOEK"),
      dan: ({ a }) => ({
        markeringen: [VOORLOPIG],
        stap: `${eerderTekst(a.eerder)}: binnen de grens en nog in behandeling. ${docTekst(a)}, na de grens. Voorlopige conclusie: mogelijke aanvulling op het bestaande verzoek. Stel aan de hand van de inhoud vast dat het document hetzelfde verzoek betreft; alleen dan telt de ontvangstdatum van het eerdere verzoek.`,
        acties: ["Voeg het document toe aan het lopende verzoek en beslis daarop bij voor bezwaar vatbare beschikking (art. 9.6 lid 5 Wet IB 2001)."],
      }),
    },
    {
      ...ALLE,
      rule_id: "EP-010",
      onderwerp: "Mogelijk tijdig bezwaar tegen beschikking",
      voorwaarden: ["Eerder verzoek (gedeeltelijk) afgewezen bij beschikking", "Geen bezwaar gemaakt", "Nieuw document betwist de beschikking", "Ingediend binnen de bezwaartermijn"],
      juridische_grondslag: ["Art. 9.6 lid 5 Wet IB 2001", "Art. 6:5, 6:7 en 6:9 Awb", "Art. 22j onderdeel a AWR", "Algemene termijnenwet"],
      bronverwijzingen: ["wib-9.6", "awb-6:5", "awb-6:7", "awb-6:9", "awr-22j", "atw"],
      uitkomst: "Mogelijk tijdig bezwaar tegen beschikking",
      motivering: "Een document dat naar inhoud opkomt tegen de (gedeeltelijk) afwijzende beschikking en binnen zes weken is ingediend, is mogelijk een tijdig bezwaarschrift. De vijfjaarsgrens is daarvoor niet bepalend.",
      als: ({ a }) => route(a, "BEZWAAR_TIJDIG"),
      dan: ({ a }) => {
        const e = a.eerder;
        const t = e.bezwaarTijdigheid;
        const status = e.status === "deels" ? "gedeeltelijk toegewezen" : "afgewezen";
        return {
          ...assen(a, { procedure: "BEZWAAR_BESCHIKKING", ontvankelijkheid: "JA", inhoudelijk: "MATERIELE_BEOORDELING_MOGELIJK", vermindering: "MOGELIJK" }),
          markeringen: [VOORLOPIG],
          stap: `${eerderTekst(e)}, ${status}. ${termijnTekst(e)} Het document is ${indieningTekst(a)}${t.laatsteDag ? ", op de laatste dag van de termijn" : ""}${t.viaPost ? "; na de termijn ontvangen, maar per post verzonden vóór het einde en binnen een week ontvangen (art. 6:9 lid 2 Awb)" : ""}: binnen de bezwaartermijn. Voorlopige conclusie: mogelijk tijdig bezwaar tegen de beschikking. De reguliere vijfjaarsgrens (${fmt(e.grens)}) is voor dit bezwaar niet bepalend.`,
          acties: ["Registreer het document voorlopig als bezwaarschrift tegen de beschikking; toets de vereisten van art. 6:5 Awb en bied zo nodig herstel (art. 6:6 Awb)."],
          signalen: t.nietAantoonbaar ? [{ niveau: "let-op", tekst: "De tijdigheid steunt op een verzenddatum die niet aantoonbaar is. Leg het bewijs van verzending vast." }] : [],
        };
      },
    },
    {
      ...ALLE,
      rule_id: "EP-011",
      onderwerp: "Bezwaartermijn tegen beschikking verstreken",
      voorwaarden: ["Eerder verzoek (gedeeltelijk) afgewezen bij beschikking", "Geen bezwaar gemaakt", "Nieuw document betwist de beschikking", "Ingediend na de bezwaartermijn"],
      uitzonderingen: ["Tijdige terpostbezorging (art. 6:9 lid 2 Awb)", "Verschoonbare termijnoverschrijding (art. 6:11 Awb)", "Eerdere indiening bij een onbevoegd bestuursorgaan (art. 6:15 Awb)"],
      juridische_grondslag: ["Art. 6:7, 6:9, 6:11 en 6:15 Awb", "Art. 22j onderdeel a AWR", "Algemene termijnenwet"],
      bronverwijzingen: ["awb-6:7", "awb-6:9", "awb-6:11", "awb-6:15", "awr-22j", "atw"],
      uitkomst: "Termijnoverschrijding; uitzonderingen onderzoeken",
      motivering: "Een termijnoverschrijding leidt niet automatisch tot niet-ontvankelijkheid: eerst moeten postverzending, verschoonbaarheid en indiening elders worden onderzocht.",
      als: ({ a }) => route(a, "BEZWAAR_TE_LAAT"),
      dan: ({ a }) => {
        const e = a.eerder;
        const d = a.document;
        const dagen = D.verschilDagen(e.bezwaarTijdigheid.einde, d.indiening);
        const post = ["digitaal", "persoonlijk"].includes(d.kanaal)
          ? `niet van toepassing, ${d.kanaalLabel} ontvangen`
          : d.verzendDatum ? `verzonden op ${fmt(d.verzendDatum)}${d.verzendAantoonbaar === "nee" ? " (niet aantoonbaar)" : ""}` : "verzenddatum onbekend of niet van toepassing, ga na wanneer het document is verzonden";
        return {
          ...assen(a, { procedure: "BEZWAAR_BESCHIKKING", ontvankelijkheid: "ONZEKER", inhoudelijk: "ONZEKER", vermindering: "ONZEKER" }),
          markeringen: [CONTROLE, VOORLOPIG],
          stap: `${eerderTekst(e)}, ${e.status === "deels" ? "gedeeltelijk toegewezen" : "afgewezen"}. ${termijnTekst(e)} Het document is ${indieningTekst(a)}: ${dagen} ${dagen === 1 ? "dag" : "dagen"} na het einde van de termijn. Onderzoek: tijdige terpostbezorging (art. 6:9 lid 2 Awb): ${post}; verschoonbaarheid (art. 6:11 Awb); eerdere indiening bij een onbevoegd bestuursorgaan (art. 6:15 Awb). Geen niet-ontvankelijkverklaring in deze fase. Als nieuw verzoek zou het document na de reguliere vijfjaarsgrens (${fmt(e.grens)}) vallen.`,
          acties: ["Vraag zo nodig naar de reden van de late indiening en leg het oordeel over verschoonbaarheid vast voordat over de ontvankelijkheid wordt beslist."],
        };
      },
    },
    {
      ...ALLE,
      rule_id: "EP-012",
      onderwerp: "Binnen bezwaartermijn beschikking: kwalificatie onderzoeken",
      voorwaarden: ["Eerder verzoek (gedeeltelijk) afgewezen bij beschikking", "Geen bezwaar gemaakt", "Document binnen de bezwaartermijn ontvangen", "Opgegeven bedoeling is niet 'opkomen tegen de beschikking'"],
      juridische_grondslag: ["Art. 6:5 en 6:7 Awb", "Art. 22j onderdeel a AWR", "Art. 4:6 Awb"],
      bronverwijzingen: ["awb-6:5", "awb-6:7", "awr-22j", "awb-4:6"],
      uitkomst: "Mogelijk bezwaar tegen beschikking; kwalificatie naar inhoud",
      motivering: "Een stuk binnen de bezwaartermijn dat naar inhoud wijziging van de beschikking vraagt, is een bezwaarschrift, ongeacht de titel.",
      als: ({ a }) => route(a, "MOGELIJK_BEZWAAR"),
      dan: ({ a }) => ({
        ...assen(a, { procedure: "BEZWAAR_BESCHIKKING", ontvankelijkheid: "ONZEKER", inhoudelijk: "ONZEKER", vermindering: "ONZEKER" }),
        markeringen: [CONTROLE, VOORLOPIG],
        stap: `${eerderTekst(a.eerder)}, ${a.eerder.status === "deels" ? "gedeeltelijk toegewezen" : "afgewezen"}. ${termijnTekst(a.eerder)} Het document is ${indieningTekst(a)}: binnen de bezwaartermijn. Stel aan de hand van de inhoud vast of het een bezwaarschrift tegen de beschikking is (art. 6:5 Awb) of een nieuw verzoek (art. 4:6 Awb). Als bezwaar is het tijdig; als nieuw verzoek valt het na de reguliere vijfjaarsgrens (${fmt(a.eerder.grens)}).`,
      }),
    },
    {
      ...ALLE,
      rule_id: "EP-020",
      onderwerp: "Bezwaar tegen beschikking loopt",
      voorwaarden: ["Eerder verzoek (gedeeltelijk) afgewezen bij beschikking", "Bezwaar tegen de beschikking loopt nog"],
      juridische_grondslag: ["Art. 9.6 lid 5 Wet IB 2001", "Art. 7:11 Awb"],
      bronverwijzingen: ["wib-9.6", "awb-7:11"],
      uitkomst: "Mogelijke aanvulling op bestaand bezwaar",
      motivering: "Loopt er bezwaar tegen de beschikking, dan wordt een nieuw document in de heroverweging betrokken.",
      als: ({ a }) => route(a, "AANVULLING_BEZWAAR"),
      dan: ({ a }) => ({
        ...assen(a, { procedure: "BEZWAAR_BESCHIKKING", ontvankelijkheid: "NVT", inhoudelijk: "MATERIELE_BEOORDELING_MOGELIJK", vermindering: "MOGELIJK" }),
        markeringen: [VOORLOPIG],
        stap: `${eerderTekst(a.eerder)}, ${a.eerder.status === "deels" ? "gedeeltelijk toegewezen" : "afgewezen"}; tegen de beschikking loopt bezwaar. ${docTekst(a)}. Voorlopige conclusie: mogelijke aanvulling op het bestaande bezwaar. Niet zelfstandig toetsen aan de vijfjaarsgrens.`,
        acties: ["Betrek het document bij de heroverweging in het lopende bezwaar tegen de beschikking (art. 7:11 Awb)."],
      }),
    },
    {
      ...ALLE,
      rule_id: "EP-021",
      onderwerp: "Gerechtelijke procedure loopt",
      voorwaarden: ["Uitspraak op bezwaar tegen de beschikking", "Gerechtelijke procedure loopt"],
      juridische_grondslag: ["Art. 26, 26a en 28 AWR"],
      bronverwijzingen: ["awr-26-28"],
      uitkomst: "Samenhang met gerechtelijke procedure onderzoeken",
      motivering: "Loopt er een gerechtelijke procedure over de beschikking, dan hoort een nieuw document mogelijk in die procedure.",
      als: ({ a }) => route(a, "GERECHTELIJK"),
      dan: ({ a }) => ({
        ...assen(a, { procedure: "BEROEP_IN_BEHANDELING", ontvankelijkheid: "NVT", inhoudelijk: "ONZEKER", vermindering: "ONZEKER" }),
        markeringen: [CONTROLE, VOORLOPIG],
        stap: `${eerderTekst(a.eerder)}; na bezwaar loopt een gerechtelijke procedure. ${docTekst(a)}. Onderzoek de samenhang met de gerechtelijke procedure; geen zelfstandige beoordeling naast die procedure.`,
        acties: ["Stem af met de procesbehandelaar of het document in de gerechtelijke procedure moet worden ingebracht."],
      }),
    },
    {
      ...ALLE,
      rule_id: "EP-022",
      onderwerp: "Beroepstermijn tegen uitspraak loopt",
      voorwaarden: ["Uitspraak op bezwaar tegen de beschikking", "Geen beroep ingesteld", "Document ontvangen binnen de beroepstermijn"],
      juridische_grondslag: ["Art. 6:7 en 6:15 Awb", "Art. 26c AWR"],
      bronverwijzingen: ["awb-6:7", "awb-6:15", "awr-26c"],
      uitkomst: "Mogelijk beroepschrift; doorzendplicht onderzoeken",
      motivering: "Binnen de beroepstermijn kan een document naar inhoud een beroepschrift zijn; dat wordt doorgezonden naar de rechtbank.",
      als: ({ a }) => route(a, "BEROEP_MOGELIJK"),
      dan: ({ a }) => ({
        ...assen(a, { procedure: "BEROEP_MOGELIJK", ontvankelijkheid: "NVT", inhoudelijk: "ONZEKER", vermindering: "ONZEKER" }),
        markeringen: [CONTROLE, VOORLOPIG],
        stap: `${eerderTekst(a.eerder)}; uitspraak op bezwaar van ${fmt(a.eerder.uitspraak)}. Beroepstermijn zes weken vanaf de dag na de dagtekening (art. 6:7 Awb, art. 26c AWR), tot en met ${fmt(a.eerder.beroepTermijn.einde)}. ${docTekst(a)}: binnen de beroepstermijn. Ga na of het document naar inhoud een beroepschrift is; zo ja, zend het door naar de rechtbank (art. 6:15 Awb).`,
      }),
    },
    {
      ...ALLE,
      rule_id: "EP-030",
      onderwerp: "Eerdere procedure afgesloten: mogelijk herhaald verzoek",
      voorwaarden: ["Eerder verzoek (gedeeltelijk) afgewezen", "Procedure definitief afgesloten", "Document na de vijfjaarsgrens"],
      uitzonderingen: ["Tijdige verzending of indiening elders", "Document is naar inhoud een (te laat) bezwaar tegen de beschikking (art. 6:11 Awb)"],
      juridische_grondslag: ["Art. 4:6 Awb", "Art. 45aa onderdeel a URIB 2001", "Art. 9.6 lid 5 Wet IB 2001"],
      bronverwijzingen: ["awb-4:6", "urib-45aa", "wib-9.6", "mvt-36706-3.2"],
      uitkomst: "Mogelijk herhaald verzoek buiten de vijfjaarsgrens",
      motivering: "Na een afgesloten procedure is een nieuw document mogelijk een herhaald verzoek; als zodanig is het ontvangen na de vijfjaarsgrens. Een afgehandeld verzoek maakt het document niet automatisch te laat: eerst de uitzonderingen onderzoeken.",
      als: ({ a }) => route(a, "HERHAALD_VERZOEK"),
      dan: ({ a }) => ({
        markeringen: [VOORLOPIG],
        stap: `${eerderTekst(a.eerder)}, ${a.eerder.status === "deels" ? "gedeeltelijk toegewezen" : "afgewezen"}; ${afsluitReden(a.eerder)}. ${docTekst(a)}. Voorlopige conclusie: mogelijk nieuw of herhaald verzoek (art. 4:6 Awb: nieuwe feiten of veranderde omstandigheden vermelden), ontvangen na de reguliere vijfjaarsgrens (${fmt(a.eerder.grens)}). Signaleer de termijnoverschrijding en onderzoek de uitzonderingen voordat wordt beslist.`,
      }),
    },
    {
      ...ALLE,
      rule_id: "EP-031",
      onderwerp: "Ook het eerdere verzoek is na de grens ontvangen",
      voorwaarden: ["Document na de vijfjaarsgrens", "Eerder verzoek eveneens na de vijfjaarsgrens"],
      juridische_grondslag: ["Art. 45aa onderdeel a URIB 2001"],
      bronverwijzingen: ["urib-45aa"],
      uitkomst: "signaal",
      motivering: "Een eerder verzoek dat zelf na de grens is ontvangen, brengt het nieuwe document niet binnen de termijn.",
      als: ({ a }) => a.eerder?.context && a.eerder.gemeld === "ja" && a.eerder.tijdig === false,
      dan: ({ a }) => ({ stap: `${eerderTekst(a.eerder)}: ook dat verzoek is na de grens ontvangen en brengt het nieuwe document niet binnen de termijn.` }),
    },
    {
      ...ALLE,
      rule_id: "EP-040",
      onderwerp: "Eerder verzoek volledig toegewezen",
      voorwaarden: ["Eerder verzoek volledig toegewezen", "Nieuw document na de vijfjaarsgrens"],
      juridische_grondslag: ["Art. 9.6 Wet IB 2001", "Art. 6:5 Awb", "Art. 4:6 Awb"],
      bronverwijzingen: ["wib-9.6", "awb-6:5", "awb-4:6"],
      uitkomst: "Onderzoeken welk aanvullend verzoek of geschil bestaat",
      motivering: "Na volledige toewijzing is onduidelijk wat het nieuwe document beoogt: een nieuw verzoek, een geschil over de uitvoering of iets anders.",
      als: ({ a }) => route(a, "ONDERZOEK_TOEGEWEZEN"),
      dan: ({ a }) => ({
        ...assen(a, { procedure: "ONZEKER", ontvankelijkheid: "ONZEKER", inhoudelijk: "ONZEKER", vermindering: "ONZEKER" }),
        markeringen: [CONTROLE, VOORLOPIG],
        stap: `${eerderTekst(a.eerder)}: volledig toegewezen. ${docTekst(a)}. Onderzoek welk aanvullend verzoek of geschil het document bevat. Is het een nieuw verzoek, dan geldt de ontvangstdatum van dit document voor de vijfjaarsgrens (${fmt(a.eerder.grens)}).`,
      }),
    },
    {
      ...ALLE,
      rule_id: "EP-041",
      onderwerp: "Eerder verzoek ingetrokken",
      voorwaarden: ["Eerder verzoek ingetrokken", "Nieuw document na de vijfjaarsgrens"],
      juridische_grondslag: ["Art. 9.6 Wet IB 2001", "Art. 45aa onderdeel a URIB 2001"],
      bronverwijzingen: ["wib-9.6", "urib-45aa"],
      uitkomst: "Rechtsgevolgen intrekking en nieuwe rechtsingang onderzoeken",
      motivering: "Na intrekking ligt er geen verzoek meer om op te beslissen. Of het eerdere verzoek nog betekenis heeft voor de termijn, vraagt een juridisch oordeel.",
      als: ({ a }) => route(a, "ONDERZOEK_INGETROKKEN"),
      dan: ({ a }) => ({
        ...assen(a, { procedure: "ONZEKER", ontvankelijkheid: "ONZEKER", inhoudelijk: "ONZEKER", vermindering: "ONZEKER" }),
        markeringen: [CONTROLE, VOORLOPIG],
        stap: `${eerderTekst(a.eerder)}: ingetrokken. ${docTekst(a)}. Onderzoek de rechtsgevolgen van de intrekking (datum, onvoorwaardelijk of niet) en of het document een nieuwe rechtsingang opent. Als nieuw verzoek geldt de ontvangstdatum van dit document voor de vijfjaarsgrens (${fmt(a.eerder.grens)}).`,
      }),
    },
    {
      ...ALLE,
      rule_id: "EP-050",
      onderwerp: "Eerdere procedure niet vast te stellen",
      voorwaarden: ["Document na de vijfjaarsgrens", "Eerder verzoek, status of bedoeling onbekend"],
      juridische_grondslag: ["Art. 45aa onderdeel a URIB 2001"],
      bronverwijzingen: ["urib-45aa", "wib-9.6"],
      uitkomst: "AANVULLENDE_INFORMATIE_NODIG",
      motivering: "Zonder de status van de eerdere procedure is geen oordeel mogelijk. Onbekend wordt nooit gelezen als 'geen eerder verzoek'.",
      als: ({ a }) => route(a, "ONVOLDOENDE"),
      dan: ({ a }) => {
        const ids = new Set(["eerderVerzoek", "eerderVerzoekDatum", "eerderVerzoekStatus", "beschikkingDagtekening", "beschikkingBekendmaking", "beschikkingBezwaar", "beschikkingUitspraak", "beschikkingBeroep", "nieuwDoel", "kanaal", "verzendStatus", "verzendDatum"]);
        const nodig = a.ontbreekt.filter((item) => ids.has(item.id)).map((item) => item.label.charAt(0).toLowerCase() + item.label.slice(1));
        return {
          markeringen: ["AANVULLENDE_INFORMATIE_NODIG"],
          stap: `${docTekst(a)}, na de reguliere vijfjaarsgrens (${fmt(a.eerder.grens)}). Geen definitief oordeel: aanvullende dossiercontrole van de eerdere procedure nodig${nodig.length ? ` (${nodig.join("; ")})` : ""}.`,
        };
      },
    },
    {
      ...ALLE,
      rule_id: "EP-060",
      onderwerp: "Uitnodiging om werkelijk rendement door te geven",
      voorwaarden: ["Document na de vijfjaarsgrens", "Belastingdienst heeft uitgenodigd om werkelijk rendement door te geven"],
      uitzonderingen: ["Een uitnodiging is geen bewijs dat een nieuwe wettelijke termijn is ontstaan."],
      juridische_grondslag: ["Wet rechtsherstel box 3 (art. 6a)", "Wet tegenbewijsregeling box 3 (Stb. 2025, 195)", "Art. 5.25 Wet IB 2001"],
      bronverwijzingen: ["wrb3-6a", "stb-2025-195", "wib-5.25", "bd-faq-owr"],
      uitkomst: "Bijzondere box 3-behandelroute onderzoeken",
      motivering: "Na een uitnodiging kan een bijzondere box 3-route gelden. Welke, en met welke termijn, is nog niet vaktechnisch gevalideerd.",
      als: ({ a }) => a.eerder?.context && a.eerder.uitnodiging?.gemeld === "ja",
      dan: ({ a }) => {
        const u = a.eerder.uitnodiging;
        const brief = u.datum ? `brief van ${fmt(u.datum)}` : "dagtekening van de brief onbekend";
        const uiterste = u.uiterste ? `uiterste reactiedatum ${fmt(u.uiterste)}` : "uiterste reactiedatum onbekend";
        const uitstel = u.uitstel === "ja" ? (u.uitstelTot ? `, uitstel tot en met ${fmt(u.uitstelTot)}` : ", uitstel verleend (einddatum onbekend)") : "";
        const binnen = u.binnen === true ? "binnen de in de brief genoemde datum" : u.binnen === false ? "na de in de brief genoemde datum" : "verhouding tot de reactiedatum onbekend";
        return {
          ...(a.eerder.route === "UITNODIGING" ? assen(a, { procedure: "ONZEKER", ontvankelijkheid: "ONZEKER", inhoudelijk: "ONZEKER", vermindering: "ONZEKER" }) : {}),
          markeringen: ["VAKTECHNISCHE_VALIDATIE", CONTROLE, VOORLOPIG],
          stap: `Uitnodiging om werkelijk rendement door te geven: ${brief}, ${uiterste}${uitstel}${u.grondslag ? `; grondslag: ${u.grondslag}` : ""}. ${docTekst(a)}: ${binnen}. De uitnodiging is geen bewijs dat een nieuwe wettelijke termijn is ontstaan. Onderzoek de toepasselijke bijzondere box 3-regeling (vaktechnische validatie vereist).`,
          acties: ["Leg de uitnodigingsbrief in het dossier en laat de toepasselijke box 3-behandelroute vaktechnisch valideren."],
        };
      },
    },
    {
      ...ALLE,
      rule_id: "EP-070",
      volgorde: 60,
      onderwerp: "Tegenstrijdige gegevens eerdere procedure",
      voorwaarden: ["Opgegeven bedoeling of datums passen niet bij de eerdere procedure"],
      juridische_grondslag: ["Art. 6:5 Awb (inhoud beslissend)"],
      bronverwijzingen: ["awb-6:5"],
      uitkomst: "signaal",
      motivering: "Tegenstrijdige gegevens moeten eerst worden opgehelderd.",
      als: ({ a }) => Boolean(a.eerder?.notities?.length),
      dan: ({ a }) => ({ stap: null, markeringen: [CONTROLE], signalen: a.eerder.notities.map((tekst) => ({ niveau: "let-op", tekst })) }),
    },
  ]);
})(window.FB = window.FB || {});
