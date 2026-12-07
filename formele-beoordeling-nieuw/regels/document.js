"use strict";

// Regels per documentsoort: waarvoor is de ontvangstdatum van het ontvangen
// document bepalend? De tijdigheid zelf wordt berekend in kern/feiten.js
// (functie `tijdigheid`, art. 6:9 Awb); hier staan de conclusies, signalen en
// vervolgacties. Een ontvangen bezwaarschrift loopt verder via de ALG-regels
// (ALG-011 tot en met ALG-013), net als een eerder ingediend bezwaar.

(function (FB) {
  const D = FB.datum;
  const fmt = D.formatteer;
  const ALLE = { belastingjaar_vanaf: 2017, belastingjaar_tot: 2099 };
  const klein = (tekst) => tekst.charAt(0).toLowerCase() + tekst.slice(1);

  FB.motor.registreerRegels([
    {
      ...ALLE,
      rule_id: "DOC-001",
      volgorde: 15,
      onderwerp: "Ontvangen document",
      voorwaarden: ["Er is een document ontvangen."],
      uitkomst: "vastgesteld gegeven",
      motivering: "Welke termijn met de ontvangstdatum wordt getoetst, hangt af van de documentsoort.",
      als: ({ a }) => a.document.aanwezig,
      dan: ({ a }) => {
        const d = a.document;
        let stap = `${d.label} ontvangen op ${d.ontvangst ? fmt(d.ontvangst) : "een onbekende datum"}${d.kanaalLabel ? ` (${d.kanaalLabel})` : ""}.`;
        if (d.verzendDatum) stap += ` Verzonden op ${fmt(d.verzendDatum)}${d.verzendAantoonbaar === "nee" ? " (niet aantoonbaar)" : ""}.`;
        if (d.relevant) stap += ` De ontvangstdatum is hier relevant voor: ${d.relevant}.`;
        return { stap, herkomst: "FEIT" };
      },
    },
    {
      ...ALLE,
      rule_id: "DOC-010",
      volgorde: 15,
      onderwerp: "Bezwaarschrift zonder definitieve aanslag",
      voorwaarden: ["Bezwaarschrift of pro-formabezwaar ontvangen", "Er is (nog) geen definitieve aanslag"],
      juridische_grondslag: ["Art. 9.5 lid 3 Wet IB 2001", "Art. 6:10 Awb"],
      bronverwijzingen: ["wib-9.5", "awb-6:10"],
      uitkomst: "signaal",
      motivering: "Bezwaar is alleen mogelijk tegen een voor bezwaar vatbaar besluit. Een voorlopige aanslag is dat niet.",
      als: ({ a }) => a.stuk === "bezwaar" && ["geen", "voorlopig"].includes(a.aanslag),
      dan: ({ a }) => ({
        stap: a.aanslag === "voorlopig"
          ? "Er is alleen een voorlopige aanslag. Die is niet voor bezwaar vatbaar (art. 9.5 lid 3 Wet IB 2001): behandel het bezwaarschrift als verzoek om herziening."
          : "Er is nog geen aanslag, dus geen besluit waartegen bezwaar openstaat. Betrek het stuk bij het vaststellen van de aanslag; zie ook art. 6:10 Awb (prematuur bezwaar).",
      }),
    },
    {
      ...ALLE,
      rule_id: "DOC-011",
      volgorde: 20,
      onderwerp: "Eerder ingediend bij een onbevoegde instantie",
      voorwaarden: ["Bezwaar- of beroepschrift", "Eerder ontvangen door een andere instantie"],
      juridische_grondslag: ["Art. 6:15 Awb"],
      bronverwijzingen: ["awb-6:15"],
      uitkomst: "berekend gegeven",
      motivering: "Bij doorzending van een bezwaar- of beroepschrift is het tijdstip van indiening bij de onbevoegde instantie bepalend voor de tijdigheid.",
      als: ({ a }) => a.document.viaElders,
      dan: ({ a }) => ({
        stap: `Het ${klein(a.document.label)} is eerder, op ${fmt(a.document.eldersDatum)}, door een andere instantie ontvangen. Die datum geldt als indieningsdatum, behoudens kennelijk onredelijk gebruik van procesrecht (art. 6:15 lid 3 Awb).`,
        herkomst: "BEREKEND",
      }),
    },
    {
      ...ALLE,
      rule_id: "DOC-012",
      volgorde: 60,
      onderwerp: "Elders ingediend, geen bezwaar- of beroepschrift",
      voorwaarden: ["Document eerder elders ingediend", "Geen bezwaar- of beroepschrift"],
      juridische_grondslag: ["Art. 6:15 Awb"],
      bronverwijzingen: ["awb-6:15"],
      uitkomst: "signaal",
      motivering: "De regel dat de ontvangst bij de onbevoegde instantie telt, geldt voor bezwaar- en beroepschriften.",
      als: ({ a }) => a.document.aanwezig && a.document.elders === "ja" && !["bezwaar", "beroep"].includes(a.stuk),
      dan: () => ({
        stap: null,
        signalen: [{ niveau: "let-op", tekst: "Het document is eerder elders ingediend. Art. 6:15 Awb (ontvangst bij de onbevoegde instantie telt) geldt voor bezwaar- en beroepschriften. Ga na welke ontvangstdatum voor dit stuk bepalend is." }],
      }),
    },
    {
      ...ALLE,
      rule_id: "DOC-013",
      volgorde: 25,
      onderwerp: "Verzenddatum niet aantoonbaar",
      voorwaarden: ["Document na het einde van de termijn ontvangen", "Alleen tijdig op grond van de verzenddatum", "Verzenddatum niet aantoonbaar"],
      juridische_grondslag: ["Art. 6:9 lid 2 Awb"],
      bronverwijzingen: ["awb-6:9"],
      uitkomst: "JURIDISCHE_CONTROLE_VEREIST",
      motivering: "Wie zich op tijdige terpostbezorging beroept, moet die aannemelijk maken.",
      als: ({ a }) => Boolean(a.bezwaar.nietAantoonbaar || a.beroepschrift?.nietAantoonbaar),
      dan: () => ({
        markeringen: ["JURIDISCHE_CONTROLE_VEREIST"],
        stap: "Het document is na het einde van de termijn ontvangen en alleen tijdig op grond van de verzenddatum, maar die is niet aantoonbaar. Beoordeel of tijdige terpostbezorging aannemelijk is (art. 6:9 lid 2 Awb). De tool rekent voorlopig met tijdig.",
      }),
    },
    {
      ...ALLE,
      rule_id: "DOC-014",
      volgorde: 25,
      onderwerp: "Verzonden via een ander kanaal dan de post",
      voorwaarden: ["Document na het einde van de termijn ontvangen", "Verzonden via een overig kanaal vóór het einde van de termijn"],
      juridische_grondslag: ["Art. 6:9 lid 2 Awb"],
      bronverwijzingen: ["awb-6:9"],
      uitkomst: "JURIDISCHE_CONTROLE_VEREIST",
      motivering: "De verlenging van art. 6:9 lid 2 Awb geldt voor terpostbezorging.",
      als: ({ a }) => Boolean(a.bezwaar.anderKanaalOptijd || a.beroepschrift?.anderKanaalOptijd),
      dan: () => ({
        markeringen: ["JURIDISCHE_CONTROLE_VEREIST"],
        stap: "Het document is via een overig kanaal vóór het einde van de termijn verzonden, maar pas daarna ontvangen. Art. 6:9 lid 2 Awb geldt voor terpostbezorging; beoordeel of het kanaal daarmee gelijk te stellen is. De tool rekent voorlopig met te laat.",
      }),
    },
    {
      ...ALLE,
      rule_id: "DOC-015",
      volgorde: 25,
      onderwerp: "Pro-formabezwaar",
      voorwaarden: ["Pro-formabezwaar ontvangen", "Niet te laat"],
      juridische_grondslag: ["Art. 6:5 Awb", "Art. 6:6 Awb"],
      bronverwijzingen: ["awb-6:5", "awb-6:6"],
      uitkomst: "signaal",
      motivering: "Een bezwaarschrift zonder gronden is tijdig als het binnen de termijn is ontvangen; de gronden kunnen binnen een hersteltermijn worden aangevuld.",
      als: ({ a }) => a.documentsoort === "pro-forma-bezwaar" && a.bezwaar.viaDocument && a.bezwaar.ontvankelijk !== false,
      dan: () => ({
        stap: "Pro-formabezwaar: de ontvangstdatum bepaalt de tijdigheid van het bezwaar. De gronden ontbreken; geef gelegenheid tot herstel (art. 6:6 Awb). Een latere aanvullende motivering wordt getoetst aan die hersteltermijn.",
        acties: ["Stel een hersteltermijn voor het aanvullen van de gronden (art. 6:5 lid 1, onderdeel d, en art. 6:6 Awb)."],
      }),
    },
    {
      ...ALLE,
      rule_id: "DOC-020",
      volgorde: 40,
      onderwerp: "Aanvulling binnen de gestelde termijn",
      voorwaarden: ["Aanvullende motivering of bewijsstukken", "Ontvangen binnen de door de inspecteur gestelde termijn"],
      juridische_grondslag: ["Art. 6:6 Awb", "Art. 7:11 Awb"],
      bronverwijzingen: ["awb-6:6", "awb-7:11"],
      uitkomst: "signaal",
      motivering: "Een aanvulling binnen de gestelde termijn wordt in de lopende procedure betrokken.",
      als: ({ a }) => a.gesteld?.tijdig === true,
      dan: ({ a }) => ({
        stap: `${a.document.label} ontvangen op ${fmt(a.document.ontvangst)}: ${a.gesteld.viaPost ? "per post verzonden vóór het einde en binnen een week ontvangen, dus binnen" : "binnen"} de gestelde termijn (tot en met ${fmt(a.gesteld.einde)}).`,
        herkomst: "BEREKEND",
        acties: ["Betrek de aanvulling bij de lopende procedure."],
      }),
    },
    {
      ...ALLE,
      rule_id: "DOC-021",
      volgorde: 40,
      onderwerp: "Aanvulling na de gestelde termijn",
      voorwaarden: ["Aanvullende motivering of bewijsstukken", "Ontvangen na de door de inspecteur gestelde termijn"],
      juridische_grondslag: ["Art. 6:6 Awb", "Art. 7:11 Awb"],
      bronverwijzingen: ["awb-6:6", "awb-7:11"],
      uitkomst: "JURIDISCHE_CONTROLE_VEREIST",
      motivering: "Wat het gevolg is van een aanvulling na de gestelde termijn, is een oordeel over de omstandigheden van het geval.",
      als: ({ a }) => a.gesteld?.tijdig === false,
      dan: ({ a }) => ({
        markeringen: ["JURIDISCHE_CONTROLE_VEREIST"],
        stap: a.documentsoort === "aanvullende-motivering"
          ? `Aanvullende motivering ontvangen op ${fmt(a.document.ontvangst)}, na de hersteltermijn (tot en met ${fmt(a.gesteld.einde)}). Een niet tijdig hersteld verzuim kan tot niet-ontvankelijkheid leiden (art. 6:6 Awb). Beoordeel of het herstel, dat vóór de beslissing is ontvangen, nog wordt meegenomen.`
          : `Aanvullende bewijsstukken ontvangen op ${fmt(a.document.ontvangst)}, na de reactietermijn (tot en met ${fmt(a.gesteld.einde)}). Beoordeel of de stukken nog bij de heroverweging worden betrokken (art. 7:11 Awb).`,
      }),
    },
    {
      ...ALLE,
      rule_id: "DOC-030",
      volgorde: 40,
      onderwerp: "Ingebrekestelling na het verstrijken van de beslistermijn",
      voorwaarden: ["Ingebrekestelling ontvangen", "Beslistermijn was op de ontvangstdatum verstreken"],
      juridische_grondslag: ["Art. 4:17 Awb", "Art. 7:14 Awb"],
      bronverwijzingen: ["awb-4:17", "awb-7:14"],
      uitkomst: "signaal",
      motivering: "Na een ingebrekestelling, ontvangen na het verstrijken van de beslistermijn, is een dwangsom verschuldigd vanaf de dag waarop twee weken na de ontvangst zijn verstreken.",
      als: ({ a }) => a.ingebreke?.verstreken === "ja" && a.ingebreke.eersteDwangsomdag && !a.ingebreke.massaal,
      dan: ({ a }) => {
        const { eersteDwangsomdag, beslisUiterlijk } = a.ingebreke;
        const verstreken = a.peildatum >= eersteDwangsomdag;
        return {
          markeringen: verstreken ? [] : ["URGENT"],
          stap: `Ingebrekestelling ontvangen op ${fmt(a.document.ontvangst)}, na het verstrijken van de beslistermijn. Eerste dag van de dwangsom: ${fmt(eersteDwangsomdag)} (art. 4:17 lid 3 Awb); beslis dus uiterlijk op ${fmt(beslisUiterlijk)}. Geen dwangsom bij onder meer een onredelijk late ingebrekestelling (lid 5).`,
          signalen: [{ niveau: verstreken ? "let-op" : "urgent", tekst: verstreken ? `De dwangsom kan lopen sinds ${fmt(eersteDwangsomdag)} (ten hoogste 42 dagen, art. 4:17 lid 1 Awb).` : `Beslis uiterlijk op ${fmt(beslisUiterlijk)} om een dwangsom te voorkomen.` }],
        };
      },
    },
    {
      ...ALLE,
      rule_id: "DOC-031",
      volgorde: 40,
      onderwerp: "Ingebrekestelling vóór het verstrijken van de beslistermijn",
      voorwaarden: ["Ingebrekestelling ontvangen", "Beslistermijn was op de ontvangstdatum nog niet verstreken"],
      juridische_grondslag: ["Art. 4:17 Awb"],
      bronverwijzingen: ["awb-4:17"],
      uitkomst: "JURIDISCHE_CONTROLE_VEREIST",
      motivering: "De dwangsom begint pas als de beslistermijn is verstreken én de ingebrekestelling is ontvangen (art. 4:17 lid 3 Awb).",
      als: ({ a }) => a.ingebreke?.verstreken === "nee",
      dan: ({ a }) => ({
        markeringen: ["JURIDISCHE_CONTROLE_VEREIST"],
        stap: `Ingebrekestelling ontvangen op ${a.document.ontvangst ? fmt(a.document.ontvangst) : "een onbekende datum"}, vóór het verstrijken van de beslistermijn. Een dwangsom kan pas lopen twee weken na de dag waarop de beslistermijn is verstreken én de ingebrekestelling is ontvangen (art. 4:17 lid 3 Awb). Beoordeel of deze ingebrekestelling effect heeft.`,
      }),
    },
    {
      ...ALLE,
      rule_id: "DOC-032",
      volgorde: 40,
      onderwerp: "Ingebrekestelling bij massaal bezwaar",
      voorwaarden: ["Ingebrekestelling ontvangen", "Bezwaar valt onder een aanwijzing massaal bezwaar"],
      juridische_grondslag: ["Art. 25c lid 4 AWR", "Art. 7:14 Awb"],
      bronverwijzingen: ["awr-25c", "awb-7:14"],
      uitkomst: "JURIDISCHE_CONTROLE_VEREIST",
      motivering: "Bij massaal bezwaar is de beslistermijn opgeschort tot de collectieve uitspraak en is afdeling 7.2 Awb (waaronder art. 7:14) niet van toepassing.",
      als: ({ a }) => a.stuk === "ingebrekestelling" && a.ingebreke?.massaal,
      dan: () => ({
        markeringen: ["JURIDISCHE_CONTROLE_VEREIST"],
        stap: "Het bezwaar valt onder massaal bezwaar: de beslistermijn is opgeschort tot de collectieve uitspraak en afdeling 7.2 Awb is niet van toepassing (art. 25c lid 4 AWR). Een dwangsom ligt dan niet voor de hand; beoordeel de ingebrekestelling.",
      }),
    },
    {
      ...ALLE,
      rule_id: "DOC-040",
      volgorde: 40,
      onderwerp: "Beroepschrift ontvangen door de Belastingdienst",
      voorwaarden: ["Beroepschrift ontvangen"],
      juridische_grondslag: ["Art. 6:7 Awb", "Art. 6:15 Awb", "Art. 26 AWR"],
      bronverwijzingen: ["awb-6:7", "awb-6:15", "awr-26-28"],
      uitkomst: "signaal",
      motivering: "Een beroepschrift hoort bij de rechtbank. Een bij de Belastingdienst ontvangen beroepschrift wordt doorgezonden; de ontvangstdatum hier telt voor de tijdigheid.",
      als: ({ a }) => a.stuk === "beroep",
      dan: ({ a }) => {
        const b = a.beroepschrift;
        const effect = { acties: ["Zend het beroepschrift door naar de bevoegde rechtbank en informeer de indiener (art. 6:15 Awb)."] };
        if (b.geenBezwaar) {
          effect.markeringen = ["JURIDISCHE_CONTROLE_VEREIST"];
          effect.stap = "Beroepschrift ontvangen, maar er is geen eerder bezwaar bekend. Beroep staat in beginsel pas open na de uitspraak op bezwaar. Ga na of het stuk naar inhoud een bezwaarschrift is.";
        } else if (b.tijdig === true) {
          effect.stap = `Beroepschrift ingediend op ${fmt(a.document.indiening)}: binnen de beroepstermijn (tot en met ${fmt(b.termijn.einde)})${b.viaPost ? ", op grond van tijdige terpostbezorging (art. 6:9 lid 2 Awb)" : ""}.`;
          effect.herkomst = "BEREKEND";
        } else if (b.tijdig === false) {
          effect.markeringen = ["JURIDISCHE_CONTROLE_VEREIST"];
          effect.stap = `Beroepschrift ingediend op ${fmt(a.document.indiening)}: na de beroepstermijn (tot en met ${fmt(b.termijn.einde)}). De rechtbank oordeelt over de ontvankelijkheid (art. 6:11 Awb). Zend het toch door.`;
        } else {
          effect.stap = "Beroepschrift ontvangen; de tijdigheid is nog niet vast te stellen.";
        }
        return effect;
      },
    },
    {
      ...ALLE,
      rule_id: "DOC-050",
      volgorde: 40,
      onderwerp: "Intrekking",
      voorwaarden: ["Intrekking van een bezwaar of verzoek ontvangen"],
      juridische_grondslag: ["Art. 6:21 Awb"],
      bronverwijzingen: ["awb-6:21"],
      uitkomst: "signaal",
      motivering: "Wat een intrekking betekent, hangt af van de stand van de procedure op de ontvangstdatum.",
      als: ({ a }) => a.stuk === "intrekking",
      dan: ({ a, f }) => {
        const op = a.document.ontvangst ? fmt(a.document.ontvangst) : "een onbekende datum";
        const afloop = FB.feiten.keuze(f, "bezwaarAfloop");
        const uitspraak = FB.feiten.datum(f, "uitspraakDatum");
        if (a.bezwaar.gemeld !== "ja") {
          return { stap: `Intrekking ontvangen op ${op}. Er is geen eerder bezwaar vastgelegd: ga na op welk bezwaar of verzoek de intrekking ziet en of daarop al is beslist.` };
        }
        if (uitspraak && a.document.ontvangst && uitspraak < a.document.ontvangst) {
          return { markeringen: ["JURIDISCHE_CONTROLE_VEREIST"], stap: `Intrekking ontvangen op ${op}, maar op ${fmt(uitspraak)} was al uitspraak op bezwaar gedaan. De intrekking kan dan niet meer op het bezwaar zien; ga na wat is bedoeld.` };
        }
        if (afloop === "ingetrokken") {
          return { stap: `Intrekking van het bezwaar ontvangen op ${op}. Die datum geldt als datum van intrekking; de gevolgen voor de onherroepelijkheid staan hierboven.` };
        }
        return {
          stap: `Intrekking ontvangen op ${op}.`,
          signalen: [{ niveau: "let-op", tekst: "Het ontvangen document is een intrekking. Leg bij 'Wat is de stand van het bezwaar?' vast dat het bezwaar is ingetrokken; de ontvangstdatum wordt dan de datum van intrekking." }],
        };
      },
    },
    {
      ...ALLE,
      rule_id: "DOC-060",
      volgorde: 40,
      onderwerp: "Verzoek om herziening van de voorlopige aanslag",
      voorwaarden: ["Verzoek om herziening ontvangen", "Er is alleen een voorlopige aanslag"],
      juridische_grondslag: ["Art. 9.5 Wet IB 2001", "Art. 4:13 Awb"],
      bronverwijzingen: ["wib-9.5", "awb-4:13"],
      uitkomst: "signaal",
      motivering: "Art. 9.5 Wet IB 2001 kent geen beslistermijn voor het verzoek om herziening zelf; dan geldt een redelijke termijn, in ieder geval verstreken na acht weken (art. 4:13 Awb). Een (gedeeltelijke) afwijzing is een voor bezwaar vatbare beschikking.",
      als: ({ a }) => Boolean(a.herziening),
      dan: ({ a }) => ({
        stap: `Verzoek om herziening van de voorlopige aanslag ontvangen op ${fmt(a.document.ontvangst)}. Beslis binnen een redelijke termijn, uiterlijk op ${fmt(a.herziening.redelijkUiterlijk)} (acht weken, art. 4:13 lid 2 Awb${a.herziening.verschoven ? "; verlengd door de Algemene termijnenwet" : ""}). Bij (gedeeltelijke) afwijzing: voor bezwaar vatbare beschikking; bezwaar daartegen kan tot de dagtekening van de aanslag waarmee de voorlopige aanslag wordt verrekend (art. 9.5 lid 2 Wet IB 2001).`,
        herkomst: "BEREKEND",
      }),
    },
    {
      ...ALLE,
      rule_id: "DOC-061",
      volgorde: 20,
      onderwerp: "Herziening of aangifte na een definitieve aanslag",
      voorwaarden: ["Verzoek om herziening, aangifte of gewijzigde aangifte", "Er is al een definitieve aanslag"],
      juridische_grondslag: ["Art. 6:5 Awb", "Art. 9.6 lid 4 Wet IB 2001"],
      bronverwijzingen: ["awb-6:5", "wib-9.6"],
      uitkomst: "kwalificatie naar inhoud",
      motivering: "Na een definitieve aanslag beslist de inhoud: binnen de bezwaartermijn is het stuk een bezwaarschrift, daarna een verzoek om ambtshalve vermindering.",
      als: ({ a }) => a.definitief && ["herziening-voorlopige-aanslag", "aangifte", "gewijzigde-aangifte"].includes(a.documentsoort),
      dan: ({ a }) => ({
        stap: `Er is al een definitieve aanslag. De ${klein(a.document.label)} wordt naar inhoud gekwalificeerd: binnen de bezwaartermijn als bezwaarschrift, daarna als verzoek om ambtshalve vermindering${a.documentsoort !== "herziening-voorlopige-aanslag" ? " (gegevens op aangiftewijze na de aanslag, art. 9.6 lid 4 Wet IB 2001)" : ""}.`,
      }),
    },
    {
      ...ALLE,
      rule_id: "DOC-080",
      volgorde: 40,
      onderwerp: "Overig document",
      voorwaarden: ["Documentsoort 'overig'"],
      bronverwijzingen: ["awb-6:5"],
      uitkomst: "JURIDISCHE_CONTROLE_VEREIST",
      motivering: "Voor een overig document is geen automatische termijntoets mogelijk.",
      als: ({ a }) => a.stuk === "overig",
      dan: () => ({
        markeringen: ["JURIDISCHE_CONTROLE_VEREIST"],
        stap: "Documentsoort 'overig': geen automatische termijntoets. Beoordeel handmatig wat het stuk naar inhoud is (bezwaar, verzoek of iets anders) en welke termijn geldt.",
      }),
    },
    {
      ...ALLE,
      rule_id: "DOC-016",
      volgorde: 40,
      onderwerp: "Verzenddatum vóór einde gestelde termijn",
      voorwaarden: ["Aanvulling na de gestelde termijn ontvangen", "Verzonden vóór het einde van die termijn"],
      juridische_grondslag: ["Art. 6:9 lid 2 Awb"],
      bronverwijzingen: ["awb-6:9"],
      uitkomst: "JURIDISCHE_CONTROLE_VEREIST",
      motivering: "De zevendagenregel geldt voor bezwaar- en beroepschriften en wordt niet automatisch toegepast op een door de inspecteur gestelde termijn.",
      als: ({ a }) => Boolean(a.gesteld?.verzendOnderzoeken),
      dan: ({ a }) => ({
        markeringen: ["JURIDISCHE_CONTROLE_VEREIST"],
        stap: `Verzonden op ${fmt(a.document.verzendDatum)}, vóór het einde van de gestelde termijn. De zevendagenregel (art. 6:9 lid 2 Awb) wordt hier niet automatisch toegepast: onderzoek de verzenddatum.`,
      }),
    },
    {
      ...ALLE,
      rule_id: "DOC-100",
      volgorde: 50,
      onderwerp: "Vijfjaarsgrens: uitzondering onderzoeken",
      voorwaarden: ["Aanslag onherroepelijk", "Document ontvangen na de vijfjaarsgrens", "Aanwijzing voor eerdere indiening, tijdige verzending of indiening elders"],
      juridische_grondslag: ["Art. 45aa onderdeel a URIB 2001", "Art. 6:9 en 6:15 Awb"],
      bronverwijzingen: ["urib-45aa", "wib-9.6", "awb-6:9", "awb-6:15"],
      uitkomst: "JURIDISCHE_CONTROLE_VEREIST",
      motivering: "Een document na de vijfjaarsgrens wordt niet uitsluitend op de ontvangstdatum afgewezen als er aanwijzingen zijn dat het toch tijdig is ingediend.",
      als: ({ a }) => a.onherroepelijkNu === "ja" && Boolean(a.av?.onderzoek?.length),
      dan: ({ a }) => {
        const T = FB.uitkomsten.TERMIJN;
        return {
          procedure: "AMBTSHALVE_BEOORDELING",
          ontvankelijkheid: "JA",
          inhoudelijk: "ONZEKER",
          vermindering: "ONZEKER",
          markeringen: ["JURIDISCHE_CONTROLE_VEREIST"],
          stap: `${a.document.label} ontvangen op ${fmt(a.document.ontvangst)}, na de vijfjaarsgrens (${fmt(a.av.einde)}). Niet afwijzen op de ontvangstdatum alleen: ${a.av.onderzoek.map((code) => klein(T[code].label)).join("; ")}. Art. 6:9 lid 2 Awb geldt niet zonder meer voor een verzoek om ambtshalve vermindering.`,
          acties: ["Onderzoek of het document hoort bij een eerder tijdig ingediend verzoek of bezwaar, wanneer het is verzonden en of het eerder elders is ontvangen."],
        };
      },
    },
    {
      ...ALLE,
      rule_id: "DOC-090",
      volgorde: 55,
      onderwerp: "Aanvulling op een eerdere procedure",
      voorwaarden: ["Het document is een aanvulling op een eerdere procedure"],
      juridische_grondslag: ["Art. 7:11 Awb"],
      bronverwijzingen: ["awb-7:11"],
      uitkomst: "signaal",
      motivering: "Een aanvulling hoort bij de procedure die al loopt; de termijnen van die procedure zijn bepalend.",
      als: ({ a }) => a.document.aanwezig && a.stuk !== "aanvulling" && a.document.aanvulling === "ja",
      dan: () => ({
        stap: null,
        signalen: [{ niveau: "info", tekst: "Het document is een aanvulling op een eerdere procedure. Betrek het in die procedure; de termijnen van die procedure zijn bepalend." }],
      }),
    },
  ]);
})(window.FB = window.FB || {});
