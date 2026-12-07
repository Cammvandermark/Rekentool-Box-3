"use strict";

// Vraag 3: aanslagstatus en aanslaggegevens.
//
// VOORLOPIGE signaleringen per aanslagstatus en per besluit (kern/besluiten.js).
// Deze regels verzamelen feiten en wijzen een te onderzoeken route aan; zij
// stellen nooit definitief vast dat een bezwaar niet-ontvankelijk is, een verzoek
// moet worden afgewezen, een aanslag onherroepelijk vaststaat of dat geen recht op
// rechtsherstel of tegenbewijs bestaat.
//
// Alleen AS-045 zet de uitkomstassen: als het document volgens de behandelaar is
// gericht tegen een ander besluit dan de oorspronkelijke definitieve aanslag, dan
// bepalen de regels over die aanslag niet de behandelroute (sluitUit).

(function (FB) {
  const fmt = FB.datum.formatteer;
  const ALLE = { belastingjaar_vanaf: 2017, belastingjaar_tot: 2099, volgorde: 12, laatst_gecontroleerd: "2026-12-07" };
  const VOORLOPIG = "VOORLOPIG_OORDEEL";
  const CONTROLE = "JURIDISCHE_CONTROLE_VEREIST";
  const VALIDATIE = "VAKTECHNISCHE_VALIDATIE";
  const keuzeTekst = (waarde) => ({ ja: "ja", nee: "nee", onbekend: "onbekend" }[waarde] || waarde);
  const telt = (a) => (a.besluiten || []).filter((b) => b.telt);
  const metCode = (a, codes) => telt(a).filter((b) => codes.includes(b.signaal?.code));
  const regelTekst = (b) => `${b.label}${b.dagtekening ? ` (dagtekening ${fmt(b.dagtekening)})` : ""}: ${b.signaal.tekst}.${b.signaal.feiten.length ? ` Feiten: ${b.signaal.feiten.join("; ")}.` : ""}`;

  // Regels waarvan de uitkomst over de oorspronkelijke aanslag gaat; die vervallen
  // als het document tegen een ander besluit is gericht (AS-045).
  const OVER_OORSPRONKELIJKE_AANSLAG = [
    "ALG-014", "ALG-020", "ALG-021", "ALG-022", "ALG-023", "ALG-030", "ALG-031", "ALG-032", "ALG-035", "ALG-040", "DOC-100",
    "EP-010", "EP-011", "EP-012", "EP-020", "EP-021", "EP-022", "EP-040", "EP-041", "EP-060",
  ];

  FB.motor.registreerRegels([
    // ── Per aanslagstatus ─────────────────────────────────────────────────
    {
      ...ALLE,
      rule_id: "AS-001",
      onderwerp: "Nog geen aangifte ingediend",
      voorwaarden: ["Aanslagstatus: nog geen aangifte ingediend", "Geen ambtshalve vastgestelde aanslag"],
      juridische_grondslag: ["Art. 11 AWR (aanslagtermijn)"],
      bronverwijzingen: ["awr-11"],
      uitkomst: "Onderzoeken of het document binnen de aangifte- of aanslagregeling moet worden behandeld",
      motivering: "Zolang geen aangifte is gedaan en geen aanslag is opgelegd, loopt de aangifte- en aanslagregeling; er is nog geen besluit waartegen een rechtsmiddel openstaat.",
      als: ({ a }) => a.aanslagStatus === "geen-aangifte" && !a.ambtshalveAanslag,
      dan: ({ a }) => {
        const g = a.aanslaggegevens;
        return {
          stap: `Nog geen aangifte ingediend (uitgenodigd: ${keuzeTekst(g.uitgenodigd)}; ambtshalve aanslag: ${keuzeTekst(g.ambtshalve)}; aangiftetermijn verstreken: ${keuzeTekst(g.termijnVerstreken)}; uitstel: ${keuzeTekst(g.uitstel)}). Voorlopige signalering: onderzoeken of het ontvangen document binnen de aangifte- of aanslagregeling moet worden behandeld.`,
          herkomst: "FEIT",
        };
      },
    },
    {
      ...ALLE,
      rule_id: "AS-002",
      onderwerp: "Ambtshalve vastgestelde aanslag zonder aangifte",
      voorwaarden: ["Geen aangifte ingediend", "Wel een ambtshalve vastgestelde aanslag"],
      juridische_grondslag: ["Art. 26 AWR", "Art. 22j AWR", "Art. 6:7 Awb"],
      bronverwijzingen: ["awr-26-28", "awr-22j", "awb-6:7"],
      uitkomst: "Definitieve aanslag registreren; toepasselijke bezwaarroute onderzoeken",
      motivering: "Een ambtshalve vastgestelde aanslag is een definitieve aanslag waartegen bezwaar openstaat; de bezwaartermijn wordt als bij een definitieve aanslag berekend.",
      als: ({ a }) => a.ambtshalveAanslag,
      dan: () => ({
        stap: "Geen aangifte ingediend, wel een ambtshalve vastgestelde aanslag. Die is als definitieve aanslag geregistreerd; de bezwaartermijn wordt berekend als bij een definitieve aanslag. Voorlopige signalering: toepasselijke bezwaarroute onderzoeken.",
      }),
    },
    {
      ...ALLE,
      rule_id: "AS-010",
      onderwerp: "Aangifte ingediend, nog geen aanslag",
      voorwaarden: ["Aangifte ingediend", "Nog geen aanslag opgelegd"],
      juridische_grondslag: ["Art. 11 AWR (aanslagtermijn)"],
      bronverwijzingen: ["awr-11"],
      uitkomst: "Mogelijke verwerking binnen de lopende aanslagregeling",
      motivering: "Na de aangifte en vóór de aanslag kan een document worden betrokken bij het vaststellen van de aanslag.",
      als: ({ a }) => a.aanslagStatus === "aangifte",
      dan: ({ a }) => {
        const g = a.aanslaggegevens;
        return {
          stap: `Aangifte ingediend${g.ontvangst ? ` (ontvangen ${fmt(g.ontvangst)}${g.ontvangstUitDocument ? ", het ontvangen document" : ""})` : " (ontvangstdatum onbekend)"}; gewijzigde aangifte: ${keuzeTekst(g.gewijzigd)}; nog in behandeling: ${keuzeTekst(g.inBehandeling)}. Nog geen aanslag. Voorlopige signalering: mogelijke verwerking van het ontvangen document binnen de lopende aanslagregeling.`,
          herkomst: "FEIT",
        };
      },
    },
    {
      ...ALLE,
      rule_id: "AS-020",
      onderwerp: "Alleen voorlopige aanslag",
      voorwaarden: ["Aanslagstatus: alleen voorlopige aanslag"],
      uitzonderingen: ["De reguliere bezwaarprocedure tegen een definitieve aanslag wordt niet automatisch toegepast op een voorlopige aanslag."],
      juridische_grondslag: ["Art. 9.5 Wet IB 2001"],
      bronverwijzingen: ["wib-9.5"],
      uitkomst: "Herzieningsroute onderzoeken",
      motivering: "Tegen een voorlopige aanslag inkomstenbelasting staat herziening open; een (gedeeltelijke) afwijzing van een herzieningsverzoek is een afzonderlijke voor bezwaar vatbare beschikking.",
      als: ({ a }) => a.aanslagStatus === "voorlopig",
      dan: ({ a }) => {
        const g = a.aanslaggegevens;
        const beslist = g.herzieningVerzocht === "ja" ? ` Op het herzieningsverzoek is ${g.herzieningBeslist === "ja" ? "al beslist: registreer die beschikking afzonderlijk in het besluitenregister (art. 9.5 lid 2 Wet IB 2001)" : g.herzieningBeslist === "nee" ? "nog niet beslist" : "mogelijk beslist (onbekend)"}.` : "";
        return {
          stap: `Alleen een voorlopige aanslag${g.dagtekening ? ` (dagtekening ${fmt(g.dagtekening)})` : ""}; eerder herzien: ${keuzeTekst(g.herzien)}; eerder herzieningsverzoek: ${keuzeTekst(g.herzieningVerzocht)}.${beslist} Voorlopige signalering: mogelijke herzieningsroute onderzoeken. De bezwaarprocedure tegen een definitieve aanslag wordt niet toegepast op de voorlopige aanslag.`,
        };
      },
    },
    {
      ...ALLE,
      rule_id: "AS-021",
      onderwerp: "Voorlopige aanslag, inmiddels ook definitieve aanslag",
      voorwaarden: ["Aanslagstatus: alleen voorlopige aanslag", "Volgens de behandelaar is inmiddels ook een definitieve aanslag opgelegd"],
      bronverwijzingen: ["wib-9.5"],
      uitkomst: "Aanslagstatus controleren",
      motivering: "Als er een definitieve aanslag is, is die bepalend voor de rechtsmiddelen; de antwoorden zijn dan niet consistent.",
      als: ({ a }) => a.aanslagStatus === "voorlopig" && a.aanslaggegevens?.alsnogDefinitief === "ja",
      dan: () => ({
        markeringen: [CONTROLE],
        stap: "Er is volgens de antwoorden inmiddels ook een definitieve aanslag. Kies bij vraag 3 'Definitieve aanslag opgelegd' (de definitieve aanslag is dan bepalend voor de rechtsmiddelen) of registreer beide besluiten in het besluitenregister.",
      }),
    },

    // ── Termijnsignalering per besluit ───────────────────────────────────
    {
      ...ALLE,
      rule_id: "AS-031",
      volgorde: 22,
      onderwerp: "Binnen de reguliere rechtsmiddeltermijn",
      voorwaarden: ["Voor bezwaar vatbaar besluit (of uitspraak op bezwaar) met bekende dagtekening", "Document ingediend uiterlijk op de uiterste datum, of tijdig volgens de zevendagenregel"],
      juridische_grondslag: ["Art. 22j AWR", "Art. 26c AWR (beroep)", "Art. 6:7 en 6:9 Awb", "Algemene termijnenwet"],
      bronverwijzingen: ["awr-22j", "awr-26c", "awb-6:7", "awb-6:9", "atw"],
      uitkomst: "Binnen reguliere termijn; mogelijke bezwaarroute (voorlopig)",
      motivering: "Per besluit wordt de termijn afzonderlijk berekend: zes weken vanaf de dag na dagtekening, of na de latere bekendmaking, verlengd volgens de Algemene termijnenwet.",
      als: ({ a }) => metCode(a, ["BINNEN", "BINNEN_POST", "BINNEN_ANDER_BESLUIT", "LOOPT"]).length > 0,
      dan: ({ a }) => ({ stap: `Termijnsignalering — ${metCode(a, ["BINNEN", "BINNEN_POST", "BINNEN_ANDER_BESLUIT", "LOOPT"]).map(regelTekst).join(" ")}`, herkomst: "BEREKEND" }),
    },
    {
      ...ALLE,
      rule_id: "AS-032",
      volgorde: 22,
      onderwerp: "Reguliere rechtsmiddeltermijn verstreken",
      voorwaarden: ["Voor bezwaar vatbaar besluit met bekende dagtekening", "Document na de uiterste datum ingediend en niet tijdig volgens de zevendagenregel"],
      uitzonderingen: ["Tijdige terpostbezorging (art. 6:9 lid 2 Awb)", "Verschoonbare termijnoverschrijding (art. 6:11 Awb)", "Indiening bij een onbevoegd orgaan (art. 6:15 Awb)", "Binnen de vijfjaarsgrens: mogelijke ambtshalve route (art. 9.6 Wet IB 2001)"],
      juridische_grondslag: ["Art. 6:7, 6:9, 6:11 en 6:15 Awb", "Art. 22j AWR", "Art. 9.6 Wet IB 2001"],
      bronverwijzingen: ["awb-6:7", "awb-6:9", "awb-6:11", "awb-6:15", "awr-22j", "wib-9.6"],
      uitkomst: "Reguliere termijn verstreken; uitzonderingen onderzoeken (voorlopig)",
      motivering: "Een termijnoverschrijding leidt in deze fase niet tot een niet-ontvankelijkverklaring; eerst worden de uitzonderingen en de mogelijke ambtshalve route onderzocht.",
      als: ({ a }) => metCode(a, ["VERSTREKEN", "VERSTREKEN_ANDER_BESLUIT"]).length > 0,
      dan: ({ a }) => ({ stap: `Termijnsignalering — ${metCode(a, ["VERSTREKEN", "VERSTREKEN_ANDER_BESLUIT"]).map(regelTekst).join(" ")}`, herkomst: "BEREKEND" }),
    },
    {
      ...ALLE,
      rule_id: "AS-033",
      volgorde: 22,
      onderwerp: "Termijn niet vast te stellen",
      voorwaarden: ["Dagtekening, bekendmaking, ontvangstdatum of verzendgegevens onbekend, of voor bezwaar vatbaarheid nader te beoordelen"],
      juridische_grondslag: ["Art. 22j AWR", "Art. 6:7 Awb"],
      bronverwijzingen: ["awr-22j", "awb-6:7"],
      uitkomst: "Geen definitieve termijnberekening; aanvullende informatie nodig",
      motivering: "Een termijn wordt alleen toegepast als de aanvang vaststaat en er een juridische grondslag voor die termijn is.",
      als: ({ a }) => metCode(a, ["GEGEVENS", "NADER", "VOOR_DAGTEKENING"]).length > 0,
      dan: ({ a }) => {
        const lijst = metCode(a, ["GEGEVENS", "NADER", "VOOR_DAGTEKENING"]);
        return {
          markeringen: lijst.some((b) => b.signaal.vaktechnisch) ? [VALIDATIE] : [],
          stap: `Termijnsignalering — ${lijst.map(regelTekst).join(" ")}`,
          herkomst: "BEREKEND",
        };
      },
    },
    {
      ...ALLE,
      rule_id: "AS-034",
      volgorde: 22,
      onderwerp: "Lopend bezwaar of beroep tegen een besluit",
      voorwaarden: ["Tegen het besluit loopt een bezwaar of gerechtelijke procedure"],
      juridische_grondslag: ["Art. 6:5 Awb (inhoud beslissend)", "Art. 7:11 Awb"],
      bronverwijzingen: ["awb-6:5", "awb-7:11"],
      uitkomst: "Mogelijke aanvulling op bestaand bezwaar",
      motivering: "Een document dat aansluit bij een lopend bezwaar wordt in beginsel in die procedure betrokken; de inhoud is beslissend.",
      als: ({ a }) => metCode(a, ["LOPEND"]).length > 0,
      dan: ({ a }) => ({ stap: `Termijnsignalering — ${metCode(a, ["LOPEND"]).map(regelTekst).join(" ")}`, herkomst: "BEREKEND" }),
    },

    // ── Navordering ──────────────────────────────────────────────────────
    {
      ...ALLE,
      rule_id: "AS-040",
      onderwerp: "Navorderingsaanslag naast de oorspronkelijke aanslag",
      voorwaarden: ["Aanslagstatus: navorderingsaanslag opgelegd"],
      juridische_grondslag: ["Art. 16 AWR", "Art. 22j AWR", "Art. 6:7 Awb"],
      bronverwijzingen: ["awr-16", "awr-22j", "awb-6:7"],
      uitkomst: "Termijnen oorspronkelijke aanslag en navorderingsaanslag afzonderlijk",
      motivering: "Een navorderingsaanslag is een afzonderlijk besluit met een eigen bezwaartermijn. Zij opent niet automatisch opnieuw de bezwaartermijn tegen de oorspronkelijke definitieve aanslag.",
      als: ({ a }) => a.aanslagStatus === "navordering",
      dan: ({ a }) => {
        const nav = a.besluiten.find((b) => b.id === "navordering");
        const orig = a.besluiten.find((b) => b.id === "aanslag");
        return {
          stap: `Navorderingsaanslag${nav?.dagtekening ? ` van ${fmt(nav.dagtekening)}` : ""} naast de oorspronkelijke aanslag${orig?.dagtekening ? ` van ${fmt(orig.dagtekening)}` : ""}. De bezwaartermijnen worden afzonderlijk berekend${orig?.uiterste ? ` (oorspronkelijke aanslag t/m ${fmt(orig.uiterste)}` : " ("}${nav?.uiterste ? `${orig?.uiterste ? "; " : ""}navorderingsaanslag t/m ${fmt(nav.uiterste)})` : ")"}. De navorderingsaanslag opent niet automatisch opnieuw de bezwaartermijn tegen de oorspronkelijke aanslag.`.replace(" ()", ""),
        };
      },
    },
    {
      ...ALLE,
      rule_id: "AS-041",
      onderwerp: "Navordering zonder box 3-correctie",
      voorwaarden: ["Navorderingsaanslag", "De navordering heeft geen betrekking op box 3"],
      juridische_grondslag: ["Art. 16 AWR", "Art. 6:5 Awb"],
      bronverwijzingen: ["awr-16", "awb-6:5"],
      uitkomst: "Reikwijdte van het mogelijke bezwaar onderzoeken",
      motivering: "Of box 3-grieven in een bezwaar tegen een navorderingsaanslag zonder box 3-correctie kunnen worden betrokken, moet afzonderlijk worden beoordeeld.",
      als: ({ a }) => a.aanslagStatus === "navordering" && a.aanslaggegevens?.box3 === "nee",
      dan: () => ({
        markeringen: [CONTROLE, VALIDATIE],
        stap: "De navordering heeft geen betrekking op box 3. Voorlopige signalering: reikwijdte van het mogelijke bezwaar tegen de navorderingsaanslag onderzoeken (vaktechnische validatie vereist).",
      }),
    },
    {
      ...ALLE,
      rule_id: "AS-042",
      onderwerp: "Meerdere navorderingsaanslagen",
      voorwaarden: ["Navorderingsaanslag", "Er zijn meerdere navorderingsaanslagen"],
      bronverwijzingen: ["awr-16"],
      uitkomst: "Iedere aanslag afzonderlijk registreren",
      motivering: "Iedere navorderingsaanslag heeft een eigen dagtekening en bezwaartermijn.",
      als: ({ a }) => a.aanslagStatus === "navordering" && a.aanslaggegevens?.meerdere === "ja",
      dan: ({ a }) => {
        const extra = telt(a).filter((b) => b.herkomst === "register" && b.soort === "navordering");
        return {
          stap: `Er zijn meerdere navorderingsaanslagen. ${extra.length ? `Afzonderlijk geregistreerd: ${extra.length} extra navorderingsaanslag${extra.length > 1 ? "en" : ""}, elk met een eigen termijn.` : "Registreer iedere navorderingsaanslag afzonderlijk in het besluitenregister."}`,
          ontbreekt: extra.length ? [] : [{ id: "besluiten", label: "Registratie van de overige navorderingsaanslagen in het besluitenregister" }],
        };
      },
    },

    // ── Document gericht tegen een ander besluit ─────────────────────────
    {
      ...ALLE,
      rule_id: "AS-045",
      volgorde: 11,
      onderwerp: "Document gericht tegen een ander besluit dan de oorspronkelijke aanslag",
      voorwaarden: ["Het document is volgens de behandelaar gericht tegen een navorderingsaanslag, verminderingsbeschikking of ander geregistreerd besluit"],
      uitzonderingen: ["De regels over de oorspronkelijke aanslag bepalen dan niet de behandelroute; zij blijven zichtbaar als 'uitgesloten'."],
      juridische_grondslag: ["Art. 6:5 Awb (inhoud beslissend)", "Art. 22j AWR", "Art. 6:7 Awb"],
      bronverwijzingen: ["awb-6:5", "awr-22j", "awb-6:7"],
      uitkomst: "Route via afzonderlijk besluit (voorlopig)",
      motivering: "Iedere aanslag en beschikking heeft eigen rechtsmiddelen en termijnen. Een navorderingsaanslag of verminderingsbeschikking opent niet automatisch opnieuw de bezwaartermijn tegen de oorspronkelijke aanslag.",
      sluitUit: OVER_OORSPRONKELIJKE_AANSLAG,
      als: ({ a }) => a.doel?.soort === "besluit" && a.doel.besluit.id !== "aanslag",
      dan: ({ a }) => {
        const b = a.doel.besluit;
        return {
          procedure: "BESLUIT_ROUTE",
          ontvankelijkheid: "ONZEKER",
          inhoudelijk: "ONZEKER",
          vermindering: "ONZEKER",
          markeringen: [VOORLOPIG],
          stap: `Het document is volgens de behandelaar gericht tegen: ${b.label}${b.dagtekening ? ` (dagtekening ${fmt(b.dagtekening)})` : ""}. De regels over de oorspronkelijke aanslag bepalen daarom niet de behandelroute. Termijnsignalering voor dit besluit: ${b.signaal.tekst}.`,
          acties: [`Beoordeel het document als (mogelijk) rechtsmiddel tegen ${b.label.toLowerCase()}; stel vast welk rechtsmiddel tegen dat besluit openstaat.`],
        };
      },
    },

    // ── Vermindering ─────────────────────────────────────────────────────
    {
      ...ALLE,
      rule_id: "AS-050",
      onderwerp: "Aanslag reeds verminderd",
      voorwaarden: ["Aanslag verminderd bij verminderingsbeschikking"],
      uitzonderingen: ["Een verminderingsbeschikking opent niet automatisch een nieuwe bezwaartermijn tegen de oorspronkelijke aanslag."],
      juridische_grondslag: ["Art. 9.6 lid 5 Wet IB 2001", "Art. 26 en 26c AWR", "Art. 22j AWR", "Art. 6:7 Awb", "Besluit rechtsherstel box 3"],
      bronverwijzingen: ["wib-9.6", "awr-26-28", "awr-26c", "awr-22j", "awb-6:7", "besluit-rh-box3"],
      uitkomst: "Grondslag vermindering en toepasselijke rechtsmiddelen onderzoeken",
      motivering: "Welk rechtsmiddel openstaat, hangt af van het besluit waarbij is verminderd (uitspraak op bezwaar, beschikking op verzoek, rechtsherstel); dat wordt per besluit onderzocht.",
      als: ({ a }) => Boolean(a.verminderingBlok),
      dan: ({ a }) => {
        const g = a.aanslaggegevens;
        // Rechtsherstel is getoetst aan het Besluit rechtsherstel box 3; tegenbewijs nog niet.
        const bijzonder = g.aanleiding === "tegenbewijs";
        const besluit = a.besluiten.find((b) => b.id === "vermindering");
        const markeringen = [VOORLOPIG];
        if (bijzonder) markeringen.push(VALIDATIE);
        if (g.geschil === "ja") markeringen.push(CONTROLE);
        return {
          markeringen,
          stap: `Aanslag verminderd${g.verminderingDagtekening ? ` bij beschikking van ${fmt(g.verminderingDagtekening)}` : ""}; aanleiding: ${g.aanleidingLabel}; tegemoetkoming aan eerder verzoek: ${{ volledig: "volledig", gedeeltelijk: "gedeeltelijk", "geen-verzoek": "er was geen verzoek", onbekend: "onbekend" }[g.omvang]}; nog geschil: ${keuzeTekst(g.geschil)}; afzonderlijke voor bezwaar vatbare beschikking: ${keuzeTekst(g.beschikking)}. Voorlopige signalering: grondslag van de vermindering en toepasselijke rechtsmiddelen onderzoeken. De verminderingsbeschikking opent niet automatisch een nieuwe bezwaartermijn tegen de oorspronkelijke aanslag.${besluit ? ` Rechtsmiddel tegen de vermindering: ${besluit.signaal.tekst}.` : ""}${bijzonder ? " Vermindering na tegenbewijs: vaktechnische validatie vereist." : ""}`,
        };
      },
    },
    {
      ...ALLE,
      rule_id: "AS-051",
      onderwerp: "Volledig toegewezen ambtshalve verzoek, later OWR",
      voorwaarden: ["Eerder verzoek om ambtshalve vermindering volledig toegewezen (of aanslag volledig ambtshalve verminderd)", "Later een OWR ontvangen"],
      juridische_grondslag: ["Art. 9.6 Wet IB 2001", "Wet rechtsherstel box 3", "Wet tegenbewijsregeling box 3"],
      bronverwijzingen: ["wib-9.6", "wrb3-1", "stb-2025-195"],
      uitkomst: "Bijzondere box 3-route en bedoeling document onderzoeken",
      motivering: "Na een volledige toewijzing is niet zonder meer duidelijk wat de OWR beoogt; de toepasselijke bijzondere box 3-route is nog niet vaktechnisch gevalideerd.",
      als: ({ a }) => a.stuk === "owr" && (
        (a.verminderingBlok && a.aanslaggegevens?.omvang === "volledig" && a.aanslaggegevens?.aanleiding === "ambtshalve")
        || (a.eerder?.gemeld === "ja" && a.eerder.status === "toegewezen")),
      dan: () => ({
        markeringen: [VOORLOPIG, VALIDATIE],
        stap: "Het eerdere verzoek is volledig toegewezen en daarna is een OWR ontvangen. Voorlopige signalering: bijzondere box 3-route en de bedoeling van het document onderzoeken (vaktechnische validatie vereist).",
      }),
    },

    // ── Onbekende status en meerdere besluiten ───────────────────────────
    {
      ...ALLE,
      rule_id: "AS-060",
      onderwerp: "Aanslagstatus onbekend",
      voorwaarden: ["Aanslagstatus onbekend"],
      bronverwijzingen: ["awr-22j"],
      uitkomst: "Aanvullend dossieronderzoek",
      motivering: "Zonder aanslagstatus zijn behandelroute en termijnen niet vast te stellen.",
      als: ({ a }) => Boolean(a.jaar) && a.aanslagStatus === "onbekend",
      dan: () => ({
        markeringen: ["AANVULLENDE_INFORMATIE_NODIG", VOORLOPIG],
        stap: "Onvoldoende gegevens om de toepasselijke formele behandelroute en termijnen vast te stellen. Aanvullend dossieronderzoek noodzakelijk.",
        herkomst: "FEIT",
      }),
    },
    {
      ...ALLE,
      rule_id: "AS-070",
      volgorde: 11,
      onderwerp: "Meerdere relevante besluiten",
      voorwaarden: ["Twee of meer relevante besluiten in dit belastingjaar", "Ontvangen document dat zich tegen een besluit kan richten"],
      juridische_grondslag: ["Art. 6:5 Awb (omschrijving van het besluit; inhoud beslissend)"],
      bronverwijzingen: ["awb-6:5"],
      uitkomst: "Vaststellen tegen welk besluit het document is gericht",
      motivering: "De juridische kwalificatie wordt niet uitsluitend op de titel van het document gebaseerd; bij meerdere besluiten moet worden vastgesteld waartegen het document zich richt.",
      als: ({ a }) => Boolean(a.doelVraag),
      dan: ({ a }) => {
        const namen = telt(a).map((b) => `${b.label}${b.dagtekening ? ` (${fmt(b.dagtekening)})` : ""}`).join("; ");
        if (a.doel?.soort === "besluit") {
          return { stap: `Meerdere relevante besluiten (${namen}). Het document is volgens de behandelaar gericht tegen: ${a.doel.besluit.label}.`, herkomst: "FEIT" };
        }
        const wat = { meerdere: "tegen meerdere besluiten", geen: "tegen geen specifiek besluit", onduidelijk: "tegen een onduidelijk of onbekend besluit" }[a.doel?.soort || "onduidelijk"];
        return {
          markeringen: [CONTROLE, VOORLOPIG],
          stap: `Meerdere relevante besluiten (${namen}); het document is gericht ${wat}. Nadere juridische kwalificatie noodzakelijk: stel aan de hand van de inhoud vast tegen welk besluit het document is gericht (art. 6:5 Awb).`,
        };
      },
    },
    {
      ...ALLE,
      rule_id: "AS-080",
      volgorde: 60,
      onderwerp: "Onverenigbare of dubbele besluitgegevens",
      voorwaarden: ["Een geregistreerd besluit hoort bij een ander belastingjaar, heeft onmogelijke datums of lijkt dubbel geregistreerd"],
      bronverwijzingen: ["awr-22j"],
      uitkomst: "signaal",
      motivering: "Onverenigbare besluitgegevens tellen niet mee in de termijnsignalering totdat ze zijn gecorrigeerd.",
      als: ({ a }) => (a.besluiten || []).some((b) => b.onverenigbaar.length || b.dubbel),
      dan: ({ a }) => ({
        stap: null,
        signalen: (a.besluiten || []).filter((b) => b.onverenigbaar.length || b.dubbel).map((b) => ({
          niveau: "let-op",
          tekst: b.onverenigbaar.length
            ? `Besluit '${b.label}'${b.dagtekening ? ` (${fmt(b.dagtekening)})` : ""}: ${b.onverenigbaar.join("; ")}. Het besluit telt niet mee totdat de gegevens zijn gecorrigeerd.`
            : `Besluit '${b.label}' (${fmt(b.dagtekening)}) lijkt dubbel geregistreerd: er is al een besluit van dezelfde soort met dezelfde dagtekening.`,
        })),
      }),
    },
  ]);
})(window.FB = window.FB || {});
