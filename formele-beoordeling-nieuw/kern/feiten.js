"use strict";

// Dossiermodel en afgeleide gegevens.
//
// Ingevoerde feiten staan in een plat object (sleutel = vraag-id). Een keuze is
// 'ja', 'nee', een andere optie, '?' (uitdrukkelijk onbekend) of leeg (nog niet
// beantwoord). Leeg en '?' worden in de logica allebei als ONBEKEND behandeld:
// ontbrekende informatie wordt nooit stilzwijgend als 'nee' gelezen.
//
// `afleiden` berekent alle termijnen en tussenconclusies zonder DOM, zodat de
// regelmotor en de tests ze kunnen gebruiken.

(function (FB) {
  const D = FB.datum;
  const ONBEKEND = "?";
  const KERSTARREST = "2021-12-24";
  const STUK_LABEL = {
    owr: "opgaaf werkelijk rendement (OWR)",
    verzoek: "verzoek om vermindering",
    brief: "brief",
  };

  // Documentsoorten (vraag 'documentsoort'). `stuk` is de categorie waarmee de
  // logica werkt:
  //   owr / verzoek / brief : kwalificatie naar inhoud (bezwaar of ambtshalve verzoek)
  //   bezwaar               : het ontvangen stuk is zelf het bezwaarschrift
  //   beroep, aanvulling, ingebrekestelling, intrekking, overig : eigen regels (regels/document.js)
  // `relevant` zegt waarvoor de ontvangstdatum bij deze soort bepalend is.
  const DOCUMENTSOORTEN = [
    { waarde: "bezwaarschrift", label: "Bezwaarschrift", stuk: "bezwaar", relevant: "zeswekentermijn en eventuele termijnoverschrijding" },
    { waarde: "pro-forma-bezwaar", label: "Pro-formabezwaar", stuk: "bezwaar", relevant: "tijdigheid van het oorspronkelijke bezwaar" },
    { waarde: "ambtshalve-vermindering", label: "Verzoek ambtshalve vermindering", stuk: "verzoek", relevant: "reguliere vijfjaarstermijn" },
    { waarde: "owr", label: "Opgaaf werkelijk rendement (OWR)", stuk: "owr", relevant: "toepasselijke indienings- of reactietermijn en bestaande procedure" },
    { waarde: "aangifte", label: "Aangifte inkomstenbelasting", stuk: "brief", relevant: "na een definitieve aanslag: mogelijke kwalificatie als bezwaar of ambtshalve verzoek" },
    { waarde: "gewijzigde-aangifte", label: "Gewijzigde aangifte", stuk: "brief", relevant: "mogelijke kwalificatie als bezwaar of ambtshalve verzoek" },
    { waarde: "herziening-voorlopige-aanslag", label: "Verzoek herziening voorlopige aanslag", stuk: "brief", relevant: "toepasselijke herzieningsprocedure en beslistermijn" },
    { waarde: "aanvullende-motivering", label: "Aanvullende motivering", stuk: "aanvulling", relevant: "gestelde hersteltermijn" },
    { waarde: "aanvullende-bewijsstukken", label: "Aanvullende bewijsstukken", stuk: "aanvulling", relevant: "gestelde reactietermijn" },
    { waarde: "ingebrekestelling", label: "Ingebrekestelling", stuk: "ingebrekestelling", relevant: "geldigheid en eventuele tweewekentermijn" },
    { waarde: "intrekking", label: "Intrekking bezwaar of verzoek", stuk: "intrekking", relevant: "status van de procedure op het moment van intrekking" },
    { waarde: "beroepschrift", label: "Beroepschrift", stuk: "beroep", relevant: "beroepstermijn en eventuele doorzendplicht" },
    { waarde: "algemene-brief", label: "Algemene brief belastingplichtige", stuk: "brief", relevant: "mogelijke kwalificatie als bezwaar of verzoek" },
    { waarde: "overig", label: "Overig", stuk: "overig", relevant: "geen automatische termijntoets; handmatig beoordelen" },
    { waarde: "geen", label: "Geen document (alleen beoordeling)", stuk: "geen", relevant: "" },
  ];
  const DOCUMENT = new Map(DOCUMENTSOORTEN.map((soort) => [soort.waarde, soort]));
  // Oude dossiers en testgevallen kennen alleen 'stuk'.
  const OUD_STUK = { owr: "owr", verzoek: "ambtshalve-vermindering", brief: "algemene-brief", geen: "geen" };
  const KANAAL_LABEL = { post: "post", digitaal: "digitaal", persoonlijk: "persoonlijk", overig: "overig kanaal" };

  function keuze(f, id) {
    const waarde = f[id];
    return waarde === undefined || waarde === null || waarde === "" || waarde === ONBEKEND ? "onbekend" : String(waarde);
  }

  function datum(f, id) {
    return D.isDatum(f[id]) ? f[id] : null;
  }

  function afleiden(f) {
    const jaar = Number(f.jaar) || null;
    const peildatum = datum(f, "peildatum") || D.vandaag();
    const a = { jaar, peildatum, ontbreekt: [], aannames: [] };
    const mis = (id, label) => {
      if (!a.ontbreekt.some((item) => item.id === id)) a.ontbreekt.push({ id, label });
    };

    if (!jaar) mis("jaar", "Belastingjaar");
    // Vraag 3: aanslagstatus. `aanslagStatus` is het gekozen antwoord; `aanslag` de
    // indeling waarmee de bestaande regels werken (geen / voorlopig / definitief).
    // Bij een navordering of vermindering bestaat er een oorspronkelijke definitieve
    // aanslag; een ambtshalve vastgestelde aanslag is een definitieve aanslag.
    a.aanslagStatus = keuze(f, "aanslag");
    a.ambtshalveAanslag = a.aanslagStatus === "geen-aangifte" && keuze(f, "ambtshalveAanslag") === "ja";
    a.aanslag = AANSLAG_INDELING[a.aanslagStatus] || "onbekend";
    if (a.ambtshalveAanslag) a.aanslag = "definitief";
    if (a.aanslag === "onbekend") {
      a.aanslagStatus = "onbekend";
      mis("aanslag", "Aanslagstatus (vraag 3)");
    }
    a.definitief = a.aanslag === "definitief";
    a.verminderingBlok = a.aanslagStatus === "verminderd" || (a.aanslagStatus === "definitief" && keuze(f, "aanslagVerminderd") === "ja");
    // Is het document volgens de behandelaar gericht tegen een ander besluit dan de
    // oorspronkelijke definitieve aanslag? Dan wordt het niet als bezwaar tegen die
    // aanslag gelezen (een navordering of vermindering heropent die termijn niet).
    a.doelAnderBesluit = FB.besluiten ? FB.besluiten.doelAnderBesluit(f, a.aanslagStatus) : null;
    a.dagtekening = datum(f, "dagtekening");

    // Aanvang bezwaartermijn (art. 22j AWR).
    a.termijnStart = null;
    a.bezwaarTermijn = null;
    if (a.definitief) {
      if (!a.dagtekening) mis("dagtekening", "Dagtekening van de aanslag");
      const later = keuze(f, "uitreikingLater");
      a.termijnStart = a.dagtekening;
      a.termijnStartBron = "dagtekening";
      // Latere bekendmaking niet beantwoord of onbekend: gerekend vanaf de dagtekening.
      a.bekendmakingAangenomen = later === "onbekend";
      if (later === "ja") {
        const uitreiking = datum(f, "uitreikingDatum");
        if (!uitreiking) {
          a.termijnStart = null;
          mis("uitreikingDatum", "Datum van uitreiking of toezending van het aanslagbiljet");
        } else if (a.dagtekening && uitreiking > a.dagtekening) {
          a.termijnStart = uitreiking;
          a.termijnStartBron = "uitreiking";
        }
      } else if (later === "onbekend" && a.dagtekening) {
        a.aannames.push("Aangenomen dat het aanslagbiljet op de dagtekening is uitgereikt (art. 22j AWR). Een latere uitreiking verlengt de bezwaartermijn.");
      }
      if (a.termijnStart) a.bezwaarTermijn = D.zesWekenNa(a.termijnStart);
    }

    // Ontvangen document en kwalificatie naar inhoud (art. 6:5 Awb: de inhoud, niet de titel, is beslissend).
    const soortWaarde = keuze(f, "documentsoort") !== "onbekend" ? keuze(f, "documentsoort") : OUD_STUK[keuze(f, "stuk")] || "onbekend";
    const soort = DOCUMENT.get(soortWaarde) || null;
    a.documentsoort = soort ? soort.waarde : "onbekend";
    a.stuk = soort ? soort.stuk : "onbekend";
    a.heeftStuk = Object.hasOwn(STUK_LABEL, a.stuk);
    a.stukLabel = soort && a.stuk !== "geen" ? soort.label.charAt(0).toLowerCase() + soort.label.slice(1) : "";
    if (soort?.waarde === "owr") a.stukLabel = STUK_LABEL.owr;
    a.stukOntvangst = datum(f, "stukOntvangst");
    if (a.documentsoort === "onbekend") mis("documentsoort", "Documentsoort van het ontvangen stuk");
    const echtDocument = Boolean(soort) && a.stuk !== "geen";
    if (echtDocument && !a.stukOntvangst) mis("stukOntvangst", "Ontvangstdatum van het document");

    // Ontvangst: kanaal, verzenddatum en eerdere indiening elders (art. 6:15 Awb).
    const kanaal = keuze(f, "kanaal");
    const verzendStatus = ["post", "overig"].includes(kanaal) ? keuze(f, "verzendStatus") : "nvt";
    const elders = keuze(f, "eldersIngediend");
    // Een document dat naar inhoud opkomt tegen een eerdere beschikking is een
    // bezwaarschrift (art. 6:5 Awb); dan telt ook een eerdere ontvangst elders (art. 6:15 Awb).
    const doorzendbaar = a.stuk === "bezwaar" || a.stuk === "beroep" || keuze(f, "nieuwDoel") === "beschikking";
    const eldersDatum = elders === "ja" && doorzendbaar ? datum(f, "eldersDatum") : null;
    if (elders === "ja" && doorzendbaar && !eldersDatum) mis("eldersDatum", "Datum van ontvangst bij de andere instantie");
    const indiening = eldersDatum && a.stukOntvangst ? D.minDatum(eldersDatum, a.stukOntvangst) : a.stukOntvangst;
    a.document = {
      aanwezig: echtDocument,
      soort,
      label: soort ? soort.label : "",
      relevant: soort ? soort.relevant : "",
      ontvangst: a.stukOntvangst,
      kanaal,
      kanaalLabel: KANAAL_LABEL[kanaal] || "",
      verzendStatus,
      verzendDatum: verzendStatus === "datum" ? datum(f, "verzendDatum") : null,
      verzendAantoonbaar: verzendStatus === "datum" ? keuze(f, "verzendAantoonbaar") : "nvt",
      elders,
      eldersDatum,
      // Indieningsdatum: bij een bezwaar- of beroepschrift telt een eerdere ontvangst
      // bij een onbevoegde instantie (art. 6:15 lid 3 Awb).
      indiening,
      viaElders: Boolean(eldersDatum && a.stukOntvangst && eldersDatum < a.stukOntvangst),
      aanvulling: a.stuk === "aanvulling" ? "ja" : keuze(f, "aanvulling"),
    };
    a.stukBinnenTermijn = null;
    if (a.definitief && a.heeftStuk && a.stukOntvangst && a.bezwaarTermijn && !a.doelAnderBesluit) {
      a.stukBinnenTermijn = a.stukOntvangst <= a.bezwaarTermijn.einde;
    }
    const bezwaarGemeld = a.definitief ? keuze(f, "bezwaar") : "nvt";
    const strekking = keuze(f, "stukStrekking");
    a.vraagStrekking = a.definitief && a.heeftStuk && bezwaarGemeld !== "ja" && !a.doelAnderBesluit
      && (a.stuk === "brief" || a.stukBinnenTermijn === true);
    a.kwalificatieBezwaar = false;
    if (a.definitief && a.heeftStuk && bezwaarGemeld !== "ja" && !a.doelAnderBesluit) {
      if (a.stukBinnenTermijn === null && a.stukOntvangst) a.kwalificatieBezwaar = null;
      if (a.stukBinnenTermijn === true) {
        if (strekking === "ja") a.kwalificatieBezwaar = true;
        else if (strekking === "onbekend") {
          a.kwalificatieBezwaar = null;
          mis("stukStrekking", "Of het stuk naar inhoud wijziging van de aanslag vraagt");
        }
      }
    }

    // Bezwaar en ontvankelijkheid wat de termijn betreft.
    const b = {
      gemeld: bezwaarGemeld, aanwezig: "nee", ontvangst: null, viaKwalificatie: false,
      tijdig: null, ontvankelijk: null, prematuur: false, verschoonbaar: false,
      verschoonbaarheidOpen: false, tijdigViaPost: false, viaDocument: false,
    };
    a.bezwaar = b;
    if (a.definitief) {
      if (bezwaarGemeld === "ja") {
        b.aanwezig = "ja";
        b.ontvangst = datum(f, "bezwaarOntvangst");
        if (!b.ontvangst) mis("bezwaarOntvangst", "Ontvangstdatum van het bezwaarschrift");
      } else if (a.stuk === "bezwaar" && !a.doelAnderBesluit) {
        // Het ontvangen document is zelf het bezwaarschrift (tegen deze aanslag).
        b.aanwezig = "ja";
        b.ontvangst = a.document.indiening;
        b.viaDocument = true;
      } else if (a.kwalificatieBezwaar === true) {
        b.aanwezig = "ja";
        b.ontvangst = a.stukOntvangst;
        b.viaKwalificatie = true;
      } else if (bezwaarGemeld === "onbekend") {
        b.aanwezig = "onbekend";
      }
      if (b.aanwezig === "ja" && b.ontvangst && a.bezwaarTermijn) {
        if (a.dagtekening && b.ontvangst < a.dagtekening) {
          b.prematuur = true;
          b.tijdig = true;
        } else if (b.ontvangst <= a.bezwaarTermijn.einde) {
          b.tijdig = true;
        } else if (b.viaDocument) {
          const t = tijdigheid(f, a.document, b.ontvangst, a.bezwaarTermijn.einde, mis);
          b.tijdig = t.tijdig;
          b.tijdigViaPost = t.viaPost;
          b.nietAantoonbaar = t.nietAantoonbaar;
          b.anderKanaalOptijd = t.anderKanaalOptijd;
        } else {
          const perPost = keuze(f, "bezwaarPerPost");
          if (perPost === "ja") {
            const verzonden = datum(f, "bezwaarVerzonden");
            if (!verzonden) {
              mis("bezwaarVerzonden", "Verzenddatum (poststempel) van het bezwaarschrift");
            } else {
              b.tijdig = verzonden <= a.bezwaarTermijn.einde && b.ontvangst <= D.plusDagen(a.bezwaarTermijn.einde, 7);
              b.tijdigViaPost = b.tijdig;
            }
          } else if (perPost === "nee") {
            b.tijdig = false;
          } else {
            mis("bezwaarPerPost", "Of het bezwaarschrift per post is verzonden");
          }
        }
        if (b.tijdig === true) {
          b.ontvankelijk = true;
        } else if (b.tijdig === false) {
          const bijzonder = keuze(f, "bijzondereOmstandigheden");
          if (bijzonder === "nee") b.ontvankelijk = false;
          else if (bijzonder === "ja") {
            const oordeel = keuze(f, "verschoonbaarOordeel");
            if (oordeel === "verschoonbaar") {
              b.ontvankelijk = true;
              b.verschoonbaar = true;
            } else if (oordeel === "niet") {
              b.ontvankelijk = false;
            } else {
              b.verschoonbaarheidOpen = true;
            }
          } else {
            mis("bijzondereOmstandigheden", "Of de belastingplichtige zich op bijzondere omstandigheden beroept (art. 6:11 Awb)");
          }
        }
      }
    }

    // Onherroepelijkheid op de beoordelingsdatum.
    a.beroepTermijn = null;
    a.onherroepelijk = bepaalOnherroepelijkheid(f, a, mis);
    a.onherroepelijkNu = {
      datum: "ja", lopend: "nee", nvt: "nvt", onbekend: "onbekend",
    }[a.onherroepelijk.status];
    a.statusOp = (dag) => statusOp(a, dag);
    a.kerst = jaar && jaar <= 2021 ? statusOp(a, KERSTARREST) : "nvt";

    // Ambtshalve vermindering: verzoek binnen vijf jaar na afloop van het kalenderjaar
    // (art. 45aa onderdeel a URIB 2001, op grond van art. 9.6 lid 2 Wet IB 2001).
    // De Algemene termijnenwet geldt niet voor termijnen in jaren (art. 4), dus geen
    // verlenging als 31 december in het weekend valt.
    a.av = null;
    a.eerder = bepaalEerder(f, a, mis);
    if (jaar) {
      const einde = `${jaar + 5}-12-31`;
      const kandidaten = [];
      let kandidaatOnbekend = false;
      const e = a.eerder;
      const eerderKandidaat = { datum: e.datum, bron: "eerder ingediend verzoek om ambtshalve vermindering" };
      if (e.vraag && !e.context) {
        // Zonder nieuw verzoekdocument na de grens: het eerdere verzoek zelf wordt getoetst.
        // 'Onbekend' wordt nooit als 'geen eerder verzoek' gelezen.
        if (e.gemeld === "onbekend") kandidaatOnbekend = true;
        if (e.gemeld === "ja" && e.status !== "ingetrokken") {
          if (e.datum) kandidaten.push(eerderKandidaat);
          else kandidaatOnbekend = true;
        }
      }
      // Nieuw document na de grens: een eerder tijdig verzoek telt alleen mee als het
      // nog in behandeling is (mogelijke aanvulling). Een afgehandeld verzoek maakt het
      // nieuwe document niet automatisch tijdig, en evenmin automatisch te laat.
      if (e.route === "AANVULLING_VERZOEK") kandidaten.push(eerderKandidaat);
      if (e.route === "ONVOLDOENDE") kandidaatOnbekend = true;
      if (a.definitief && a.heeftStuk && a.kwalificatieBezwaar === false && !a.doelAnderBesluit) {
        const geldtAlsVerzoek = a.stuk !== "brief" || strekking === "ja";
        if (a.stuk === "brief" && strekking === "onbekend") {
          kandidaatOnbekend = true;
          mis("stukStrekking", "Of de brief naar inhoud om wijziging of vermindering van de aanslag vraagt");
        }
        if (geldtAlsVerzoek) {
          if (a.stukOntvangst) kandidaten.push({ datum: a.stukOntvangst, bron: a.stukLabel });
          else kandidaatOnbekend = true;
        }
      }
      if (a.definitief && a.heeftStuk && a.kwalificatieBezwaar === null) kandidaatOnbekend = true;
      if (b.aanwezig === "ja" && !b.viaKwalificatie && b.ontvankelijk === false && b.ontvangst) {
        kandidaten.push({ datum: b.ontvangst, bron: "te laat ingediend bezwaarschrift (aangemerkt als verzoek)" });
      }
      kandidaten.sort((x, y) => (x.datum < y.datum ? -1 : 1));
      const verzoek = kandidaten[0] || null;
      let tijdig = null;
      if (verzoek) {
        if (verzoek.datum <= einde) tijdig = true;
        else tijdig = kandidaatOnbekend ? null : false;
      }
      // Een document na de grens wordt niet uitsluitend op de ontvangstdatum afgewezen
      // als er aanwijzingen zijn voor een uitzondering: dan eerst onderzoeken.
      const onderzoek = tijdig === false ? uitzonderingenGrens(a.document, einde) : [];
      if (onderzoek.length) tijdig = null;
      // De eerdere procedure (bezwaar tegen de beschikking, gerechtelijke procedure,
      // uitnodiging) bepaalt de route; de vijfjaarstoets is dan niet de enige toets.
      const doorEerdereProcedure = ROUTES_EIGEN_TOETS.includes(e.route);
      if (doorEerdereProcedure) tijdig = null;
      a.av = {
        einde,
        verstreken: peildatum > einde,
        dagenResterend: D.verschilDagen(peildatum, einde),
        verzoek,
        tijdig,
        kandidaatOnbekend,
        onderzoek: doorEerdereProcedure ? [] : onderzoek,
        doorEerdereProcedure,
        heeftVerzoek: kandidaten.length > 0 || kandidaatOnbekend || doorEerdereProcedure,
      };
    }

    // Motiveringsbrief: twaalf weken (uitvoeringspraktijk, secundaire bron).
    a.motivering = null;
    if (keuze(f, "motiveringsbrief") === "ja") {
      const briefDatum = datum(f, "motiveringsbriefDatum");
      a.motivering = { datum: briefDatum, einde: briefDatum ? D.wekenNa(briefDatum, 12) : null };
    }

    // Indicatieve beslistermijn bezwaar: zes weken vanaf de dag na het einde van de
    // bezwaartermijn (art. 7:10 lid 1 Awb), zonder verdaging, opschorting of adviescommissie.
    a.beslistermijnBezwaar = b.aanwezig === "ja" && b.ontvankelijk !== false && a.bezwaarTermijn ? D.zesWekenNa(a.bezwaarTermijn.einde).einde : null;

    // Documentspecifieke termijnen (regels/document.js).
    const doc = a.document;
    a.gesteld = null;
    if (a.stuk === "aanvulling") {
      const einde = datum(f, "gesteldeTermijn");
      if (!einde) mis("gesteldeTermijn", "Einde van de gestelde termijn");
      // Art. 6:9 lid 2 Awb (zevendagenregel) geldt voor bezwaar- en beroepschriften,
      // niet automatisch voor een door de inspecteur gestelde termijn.
      a.gesteld = { einde, ...(einde && doc.ontvangst ? tijdigheid(f, doc, doc.ontvangst, einde, mis, { postregel: false }) : { tijdig: null, viaPost: false }) };
    }
    a.ingebreke = null;
    if (a.stuk === "ingebrekestelling") {
      const verstreken = keuze(f, "beslistermijnVerstreken");
      if (verstreken === "onbekend") mis("beslistermijnVerstreken", "Of de beslistermijn verstreken was bij ontvangst van de ingebrekestelling");
      // Eerste dag van de dwangsom: de dag waarop twee weken zijn verstreken na de dag van
      // ontvangst van de ingebrekestelling (art. 4:17 lid 3 Awb, als de beslistermijn toen al
      // was verstreken). Op een dwangsomtermijn is de Algemene termijnenwet niet toegepast.
      const eersteDag = doc.ontvangst ? D.plusDagen(doc.ontvangst, 14) : null;
      a.ingebreke = {
        verstreken,
        eersteDwangsomdag: eersteDag,
        beslisUiterlijk: eersteDag ? D.plusDagen(eersteDag, -1) : null,
        massaal: keuze(f, "massaalBezwaar") === "ja",
      };
    }
    a.beroepschrift = null;
    if (a.stuk === "beroep") {
      const uitspraak = datum(f, "uitspraakDatum");
      const termijn = a.beroepTermijn || (uitspraak ? D.zesWekenNa(uitspraak) : null);
      const geenBezwaar = a.definitief && bezwaarGemeld !== "ja";
      if (!termijn && !geenBezwaar && a.definitief) mis("uitspraakDatum", "Dagtekening van de uitspraak op bezwaar");
      a.beroepschrift = {
        termijn,
        geenBezwaar,
        ...(termijn && doc.indiening ? tijdigheid(f, doc, doc.indiening, termijn.einde, mis) : { tijdig: null, viaPost: false }),
      };
    }
    a.herziening = null;
    if (a.documentsoort === "herziening-voorlopige-aanslag" && a.aanslag === "voorlopig" && doc.ontvangst) {
      // Art. 9.5 Wet IB kent geen beslistermijn voor het verzoek zelf (lid 4 gaat over het
      // bezwaar tegen de afwijzing). Dan geldt art. 4:13 Awb: redelijke termijn, in ieder
      // geval verstreken na acht weken na ontvangst.
      const acht = D.algemeneTermijnenwet(D.plusDagen(doc.ontvangst, 56));
      a.herziening = { redelijkUiterlijk: acht.einde, verschoven: acht.verschoven };
    }

    a.buitenlands = keuze(f, "belastingplicht") === "buitenlands";
    a.termijnoordeel = termijnoordeel(a, f);
    bepaalAanslaggegevens(f, a, mis);
    a.snelleRoute = bepaalSnelleRoute(a);
    return a;
  }

  // ── Snelle route (stap 1) ─────────────────────────────────────────────────
  // Vragen naar gunstige uitzonderingen (verzending per post, indiening elders,
  // latere bekendmaking) kunnen een tijdig stuk alleen nóg tijdiger maken. Is het
  // stuk op de ontvangstdatum al tijdig, dan kan het antwoord de uitkomst niet
  // wijzigen en wordt de vraag niet gesteld. De voorwaarden zijn bewust ruim
  // afgebakend: bij twijfel (eerdere procedure, meerdere besluiten, een document na
  // de vijfjaarsgrens, kerstarrest) wordt de vraag wél gesteld.
  function bepaalSnelleRoute(a) {
    const geen = { kanaal: false, elders: false, bekendmaking: false };
    const d = a.document;
    if (!d?.aanwezig || !d.ontvangst || a.eerder?.context || a.doelAnderBesluit) return geen;
    if ((a.besluiten || []).filter((b) => b.telt).length > 1) return geen;
    if (a.av && d.ontvangst > a.av.einde) return geen;
    const b = a.bezwaar;
    // Bezwaar tegen de definitieve aanslag, tijdig op de eigen ontvangstdatum.
    const tijdigBezwaar = a.definitief && (b.viaDocument || b.viaKwalificatie) && b.tijdig === true
      && !b.tijdigViaPost && !b.prematuur && Boolean(a.bezwaarTermijn) && d.ontvangst <= a.bezwaarTermijn.einde;
    // Een latere bekendmaking verschuift ook de stand op 24-12-2021 (kerstarrest).
    const kerstNeutraal = a.kerst === "nvt" || (a.dagtekening && a.dagtekening > KERSTARREST);
    const tijdigBeroep = a.stuk === "beroep" && a.beroepschrift?.tijdig === true && !a.beroepschrift.viaPost
      && d.ontvangst <= a.beroepschrift.termijn?.einde;
    const tijdigAanvulling = a.stuk === "aanvulling" && a.gesteld?.tijdig === true && !a.gesteld.viaPost
      && d.ontvangst <= a.gesteld.einde;
    // Niet bij een verzoek om ambtshalve vermindering na de bezwaartermijn: dan kan
    // verzending per post vóór het einde van die termijn het stuk alsnog tot een
    // tijdig bezwaar maken (art. 6:9 lid 2 Awb), dus het kanaal is wél relevant.
    return {
      kanaal: tijdigBezwaar || tijdigBeroep || tijdigAanvulling,
      // Art. 6:15 Awb geldt voor bezwaar- en beroepschriften; bij andere stukken
      // signaleert DOC-012 een indiening elders, dus dan wordt de vraag gesteld.
      elders: (tijdigBezwaar && a.stuk === "bezwaar") || tijdigBeroep,
      bekendmaking: tijdigBezwaar && kerstNeutraal && a.stuk !== "ingebrekestelling",
    };
  }

  // ── Vraag 3: aanslagstatus en aanslaggegevens ─────────────────────────────────
  const AANSLAG_INDELING = {
    "geen-aangifte": "geen", aangifte: "geen", geen: "geen", voorlopig: "voorlopig",
    definitief: "definitief", navordering: "definitief", verminderd: "definitief",
  };
  const AANLEIDING = {
    "uitspraak-bezwaar": "uitspraak op bezwaar", ambtshalve: "ambtshalve vermindering", rechtsherstel: "box 3-rechtsherstel",
    tegenbewijs: "tegenbewijs werkelijk rendement", rechter: "uitvoering rechterlijke uitspraak", overig: "overige aanleiding",
  };

  // Besluiten per jaar met hun termijnen (kern/besluiten.js) en de feiten per aanslagstatus.
  function bepaalAanslaggegevens(f, a, mis) {
    const s = a.aanslagStatus;
    const g = { status: s };
    a.aanslaggegevens = g;
    if (s === "geen-aangifte") {
      g.uitgenodigd = keuze(f, "aangifteUitgenodigd");
      g.ambtshalve = keuze(f, "ambtshalveAanslag");
      if (g.ambtshalve !== "ja") {
        g.termijnVerstreken = keuze(f, "aangiftetermijnVerstreken");
        g.uitstel = keuze(f, "aangifteUitstel");
      }
    }
    if (s === "aangifte") {
      // Is het ontvangen document de aangifte zelf, dan is de ontvangstdatum bekend.
      const docIsAangifte = ["aangifte", "gewijzigde-aangifte"].includes(a.documentsoort);
      g.ontvangst = docIsAangifte ? a.stukOntvangst : datum(f, "aangifteOntvangst");
      g.ontvangstUitDocument = docIsAangifte;
      g.gewijzigd = a.documentsoort === "gewijzigde-aangifte" ? "ja" : keuze(f, "gewijzigdeAangifte");
      g.inBehandeling = keuze(f, "aangifteInBehandeling");
    }
    if (s === "voorlopig") {
      g.dagtekening = datum(f, "voorlopigDagtekening");
      g.herzien = keuze(f, "voorlopigHerzien");
      g.herzieningVerzocht = keuze(f, "herzieningVerzocht");
      g.herzieningBeslist = g.herzieningVerzocht === "ja" ? keuze(f, "herzieningBeslist") : "nvt";
      g.alsnogDefinitief = keuze(f, "alsnogDefinitief");
    }
    if (s === "navordering") {
      g.dagtekening = datum(f, "navDagtekening");
      if (!g.dagtekening) mis("navDagtekening", "Dagtekening van de navorderingsaanslag");
      if (keuze(f, "navLater") === "ja" && !datum(f, "navBekendmaking")) mis("navBekendmaking", "Datum van bekendmaking van de navorderingsaanslag");
      g.meerdere = keuze(f, "navMeerdere");
      g.box3 = keuze(f, "navBox3");
      if (g.box3 === "onbekend") mis("navBox3", "Of de navordering betrekking heeft op box 3");
      g.bezwaar = keuze(f, "navBezwaar");
    }
    if (a.verminderingBlok) {
      g.verminderingDagtekening = datum(f, "verminderingDagtekening");
      if (!g.verminderingDagtekening) mis("verminderingDagtekening", "Dagtekening van de verminderingsbeschikking");
      g.aanleiding = keuze(f, "verminderingAanleiding");
      g.aanleidingLabel = AANLEIDING[g.aanleiding] || "onbekend";
      if (g.aanleiding === "onbekend") mis("verminderingAanleiding", "Aanleiding voor de vermindering");
      g.omvang = keuze(f, "verminderingOmvang");
      g.geschil = keuze(f, "verminderingGeschil");
      g.beschikking = keuze(f, "verminderingBeschikking");
    }
    g.andere = keuze(f, "andereBesluiten");

    if (!FB.besluiten) {
      a.besluiten = [];
      return;
    }
    a.besluiten = FB.besluiten.bepaal(f, a);
    for (const item of a.besluitenOntbreekt) mis(item.id, item.label);
    a.doelVraag = FB.besluiten.doelVraag(a);
    a.doel = null;
    if (a.doelVraag) {
      const waarde = keuze(f, "doelBesluit");
      const besluit = waarde.startsWith("b:") ? a.besluiten.find((b) => `b:${b.id}` === waarde && b.telt) : null;
      a.doel = besluit ? { soort: "besluit", besluit } : { soort: ["meerdere", "geen"].includes(waarde) ? waarde : "onduidelijk" };
      if (!besluit && !["meerdere", "geen"].includes(waarde)) mis("doelBesluit", "Op welk besluit het ontvangen document betrekking heeft");
    } else if (a.doelAnderBesluit) {
      // Alleen een geregistreerd ander besluit dat (nog) geldt.
      const besluit = a.besluiten.find((b) => b.id === a.doelAnderBesluit && b.telt);
      if (besluit) a.doel = { soort: "besluit", besluit };
    }
  }

  // ── Eerder verzoek en eerdere procedure (vraag 2, termijnsignalering) ──────────
  //
  // Wordt een OWR, verzoek, aanvulling of brief ná de reguliere vijfjaarsgrens
  // ontvangen ('context'), dan stelt de tool eerst de juridische status van een
  // eerder verzoek en de bedoeling van het nieuwe document vast. Twee kortsluitingen
  // worden zo voorkomen:
  //   - eerder tijdig verzoek  ⇒ nieuw document automatisch tijdig;
  //   - eerder verzoek afgehandeld ⇒ nieuw document automatisch te laat.
  // Uitkomst: `route`, een voorlopige kwalificatie (regels/eerdere-procedure.js).
  const VERZOEKACHTIG = ["owr", "verzoek", "aanvulling", "brief"];
  // Routes waarbij de eerdere procedure de toets bepaalt in plaats van de vijfjaarsgrens.
  const ROUTES_EIGEN_TOETS = [
    "BEZWAAR_TIJDIG", "BEZWAAR_TE_LAAT", "MOGELIJK_BEZWAAR", "AANVULLING_BEZWAAR",
    "GERECHTELIJK", "BEROEP_MOGELIJK", "ONDERZOEK_TOEGEWEZEN", "ONDERZOEK_INGETROKKEN", "UITNODIGING",
  ];
  const EERDER_STATUS = ["behandeling", "toegewezen", "deels", "afgewezen", "ingetrokken"];

  function bepaalEerder(f, a, mis) {
    const leeg = { context: false, vraag: false, gemeld: "nvt", status: "nvt", doel: "nvt", route: null, notities: [] };
    if (!a.jaar) return leeg;
    const grens = `${a.jaar + 5}-12-31`;
    const doc = a.document;
    const context = Boolean(doc?.aanwezig && VERZOEKACHTIG.includes(a.stuk)
      && a.documentsoort !== "herziening-voorlopige-aanslag" && doc.ontvangst && doc.ontvangst > grens
      // Loopt nog een bezwaar of beroep tegen de aanslag, dan hoort het document in die procedure.
      && !(a.onherroepelijk.status === "lopend" && ["bezwaar", "beroep"].includes(a.onherroepelijk.lopendReden)));
    // Buiten die context blijft de vraag naar een eerder verzoek van belang als er geen
    // (tijdig) document ligt en de aanslag vaststaat of kan vaststaan.
    const legacy = !context && a.definitief && a.onherroepelijk.status !== "lopend"
      && !(doc?.aanwezig && doc.ontvangst && doc.ontvangst <= grens);
    const e = { ...leeg, context, vraag: context || legacy, grens, datum: null, tijdig: null, beschikking: null, bezwaar: "nvt", uitspraak: null, beroep: "nvt", beroepTermijn: null, afgesloten: null, bezwaarTijdigheid: null, uitnodiging: null };
    if (!e.vraag) return e;

    // A. Eerder verzoek
    e.gemeld = keuze(f, "eerderVerzoek");
    if (e.gemeld === "onbekend") mis("eerderVerzoek", "Of eerder een verzoek om ambtshalve vermindering over dit jaar is ingediend");
    if (e.gemeld === "ja") {
      // B. Ontvangstdatum eerder verzoek, vergeleken met de reguliere vijfjaarsgrens
      e.datum = datum(f, "eerderVerzoekDatum");
      if (e.datum) e.tijdig = e.datum <= grens;
      else mis("eerderVerzoekDatum", "Ontvangstdatum van het eerdere verzoek om ambtshalve vermindering");
      // C. Status eerder verzoek (oude dossiers kennen alleen 'eerderVerzoekBeslist')
      e.status = keuze(f, "eerderVerzoekStatus");
      if (e.status === "onbekend" && keuze(f, "eerderVerzoekBeslist") === "nee") e.status = "behandeling";
      if (!EERDER_STATUS.includes(e.status)) {
        e.status = "onbekend";
        mis("eerderVerzoekStatus", "Huidige status van het eerdere verzoek");
      }
      if (["afgewezen", "deels"].includes(e.status)) bepaalBeschikking(f, a, e, mis);
    }

    if (!context) return e;
    // G. Bedoeling van het nieuwe document
    if (e.gemeld !== "nee") {
      e.doel = keuze(f, "nieuwDoel");
      if (e.doel === "onbekend") mis("nieuwDoel", "Wat de belastingplichtige met het nieuwe document wil bereiken");
    }
    // H. Uitnodiging om werkelijk rendement door te geven
    e.uitnodiging = { gemeld: keuze(f, "uitnodiging") };
    if (e.uitnodiging.gemeld === "onbekend") mis("uitnodiging", "Of de Belastingdienst heeft uitgenodigd om werkelijk rendement door te geven");
    if (e.uitnodiging.gemeld === "ja") {
      const u = e.uitnodiging;
      u.datum = datum(f, "uitnodigingDatum");
      u.uiterste = datum(f, "uitnodigingUiterste");
      u.uitstel = keuze(f, "uitnodigingUitstel");
      u.uitstelTot = u.uitstel === "ja" ? datum(f, "uitnodigingUitstelTot") : null;
      u.grondslag = String(f.uitnodigingGrondslag || "").trim();
      u.reactieEinde = u.uitstelTot || u.uiterste;
      u.binnen = u.reactieEinde ? doc.ontvangst <= u.reactieEinde : null;
    }
    e.route = bepaalRoute(e, a, f, mis);
    return e;
  }

  // D–F. Beschikking op het eerdere verzoek (art. 9.6 lid 5 Wet IB 2001), bezwaar en beroep.
  function bepaalBeschikking(f, a, e, mis) {
    const dag = datum(f, "beschikkingDagtekening");
    if (!dag) mis("beschikkingDagtekening", "Dagtekening van de beschikking op het eerdere verzoek");
    const later = keuze(f, "beschikkingLater");
    let start = dag;
    let startBron = "dagtekening";
    if (dag && later === "ja") {
      const bekendmaking = datum(f, "beschikkingBekendmaking");
      if (!bekendmaking) {
        start = null;
        mis("beschikkingBekendmaking", "Datum waarop de beschikking is bekendgemaakt");
      } else if (bekendmaking > dag) {
        start = bekendmaking;
        startBron = "bekendmaking";
      }
    } else if (dag && later === "onbekend") {
      a.aannames.push("Aangenomen dat de beschikking op de dagtekening is bekendgemaakt (art. 22j onderdeel a AWR). Een latere bekendmaking verlengt de bezwaartermijn.");
    }
    // Bezwaartermijn: zes weken (art. 6:7 Awb), vanaf de dag na dagtekening, of na de
    // latere bekendmaking (art. 22j onderdeel a AWR), verlengd volgens de Algemene termijnenwet.
    const termijn = start ? D.zesWekenNa(start) : null;
    e.beschikking = { dagtekening: dag, later, start, startBron, termijn };

    e.bezwaar = keuze(f, "beschikkingBezwaar");
    if (e.bezwaar === "onbekend") mis("beschikkingBezwaar", "Of bezwaar is gemaakt tegen de beschikking op het eerdere verzoek");
    if (e.bezwaar === "nee" && termijn) e.afgesloten = a.peildatum > termijn.einde;
    if (e.bezwaar === "uitspraak") {
      e.uitspraak = datum(f, "beschikkingUitspraak");
      if (e.uitspraak) e.beroepTermijn = D.zesWekenNa(e.uitspraak); // art. 6:7 Awb, art. 26c AWR
      else mis("beschikkingUitspraak", "Dagtekening van de uitspraak op bezwaar tegen de beschikking");
      e.beroep = keuze(f, "beschikkingBeroep");
      if (e.beroep === "onbekend") mis("beschikkingBeroep", "Of een gerechtelijke procedure loopt tegen de uitspraak op bezwaar");
      if (e.beroep === "afgerond") e.afgesloten = true;
      else if (e.beroep === "loopt") e.afgesloten = false;
      else if (e.beroep === "nee" && e.beroepTermijn) e.afgesloten = a.peildatum > e.beroepTermijn.einde;
    }
    if (e.bezwaar === "loopt") e.afgesloten = false;
  }

  function bepaalRoute(e, a, f, mis) {
    const doc = a.document;
    let route = null;
    if (e.gemeld === "onbekend") route = "ONVOLDOENDE";
    else if (e.gemeld === "ja") {
      if (!e.datum) route = "ONVOLDOENDE";
      else if (e.tijdig === false) route = null; // ook het eerdere verzoek is na de grens: gewone vijfjaarstoets
      else if (e.status === "behandeling") route = "AANVULLING_VERZOEK";
      else if (e.status === "toegewezen") route = "ONDERZOEK_TOEGEWEZEN";
      else if (e.status === "ingetrokken") route = "ONDERZOEK_INGETROKKEN";
      else if (e.status === "afgewezen" || e.status === "deels") route = routeBeschikking(e, a, f, mis);
      else route = "ONVOLDOENDE";
    }
    if (e.uitnodiging?.gemeld === "ja" && (route === null || route === "HERHAALD_VERZOEK" || e.doel === "uitnodiging")) route = "UITNODIGING";
    // Opgegeven bedoeling die niet past bij de status van de eerdere procedure.
    const past = {
      "aanvullen-verzoek": ["behandeling"],
      beschikking: ["afgewezen", "deels"],
      "aanvullen-bezwaar": e.bezwaar === "loopt" ? ["afgewezen", "deels"] : [],
      "aanvullen-rechter": e.beroep === "loopt" ? ["afgewezen", "deels"] : [],
    }[e.doel];
    if (past && e.gemeld === "ja" && e.status !== "onbekend" && !past.includes(e.status)) {
      e.notities.push("De opgegeven bedoeling van het document past niet bij de status van de eerdere procedure. Stel de bedoeling vast aan de hand van de inhoud van het document.");
    }
    if (e.doel === "uitnodiging" && e.uitnodiging?.gemeld === "nee") {
      e.notities.push("Het document zou een reactie op een uitnodiging zijn, maar er is geen uitnodiging bekend. Controleer het dossier.");
    }
    if (doc.ontvangst && e.datum && doc.ontvangst < e.datum) {
      e.notities.push("Het nieuwe document is eerder ontvangen dan het 'eerdere' verzoek. Controleer de datums.");
    }
    return route;
  }

  // Afgewezen of gedeeltelijk toegewezen: route via de beschikking.
  function routeBeschikking(e, a, f, mis) {
    const doc = a.document;
    const termijn = e.beschikking?.termijn;
    if (e.bezwaar === "loopt") return "AANVULLING_BEZWAAR";
    if (e.bezwaar === "onbekend") return "ONVOLDOENDE";
    if (e.bezwaar === "uitspraak") {
      if (e.beroep === "loopt") return "GERECHTELIJK";
      if (e.beroep === "afgerond") return "HERHAALD_VERZOEK";
      if (e.beroep === "onbekend" || !e.beroepTermijn) return "ONVOLDOENDE";
      return doc.ontvangst <= e.beroepTermijn.einde ? "BEROEP_MOGELIJK" : "HERHAALD_VERZOEK";
    }
    // Geen bezwaar gemaakt: is het nieuwe document (mogelijk) een bezwaar tegen de beschikking?
    if (!termijn) return "ONVOLDOENDE";
    if (e.doel === "beschikking") {
      const t = tijdigheid(f, doc, doc.indiening, termijn.einde, mis);
      e.bezwaarTijdigheid = { ...t, einde: termijn.einde, laatsteDag: doc.indiening === termijn.einde };
      if (t.tijdig === true) return "BEZWAAR_TIJDIG";
      if (t.tijdig === false) return "BEZWAAR_TE_LAAT";
      return "ONVOLDOENDE";
    }
    // Binnen de bezwaartermijn ontvangen: naar inhoud mogelijk een bezwaarschrift (art. 6:5 Awb).
    if (doc.indiening <= termijn.einde) return "MOGELIJK_BEZWAAR";
    return "HERHAALD_VERZOEK";
  }

  // Aanwijzingen dat een document na de vijfjaarsgrens toch tijdig kan zijn.
  function uitzonderingenGrens(doc, einde) {
    if (!doc?.aanwezig) return [];
    const redenen = [];
    if (["ja", "onbekend"].includes(doc.aanvulling)) redenen.push("EERDERE_INDIENING");
    if ((doc.verzendDatum && doc.verzendDatum <= einde) || (["post", "overig"].includes(doc.kanaal) && doc.verzendStatus === "onbekend") || doc.kanaal === "onbekend") redenen.push("VERZENDDATUM");
    if (doc.elders === "ja" || doc.elders === "onbekend") redenen.push("DOORZENDING");
    return redenen;
  }

  // Achtergrondcontrole van de ontvangstdatum tegen de reguliere vijfjaarsgrens
  // (art. 45aa onderdeel a URIB 2001). Voorlopig oordeel, geen eindconclusie:
  //   BINNEN_GRENS, BUITEN_GRENS, EERDERE_INDIENING, VERZENDDATUM, DOORZENDING,
  //   ONTVANGST_ONBEKEND, ONVOLDOENDE_GEGEVENS, NVT
  // `extra` bevat aanvullende aandachtspunten; `urgent` de resterende dagen als de
  // grens binnen 60 dagen verloopt.
  function termijnoordeel(a, f) {
    const doc = a.document;
    const uit = (code, extra = []) => ({ code, extra, grens: a.av?.einde || null, urgent: null });
    if (!doc?.soort) return null;
    if (!doc.aanwezig || ["aanvulling", "ingebrekestelling", "intrekking", "beroep"].includes(a.stuk) || ["geen", "voorlopig"].includes(a.aanslag)) return uit("NVT");
    if (a.stuk === "overig" || !a.jaar || !a.av) return uit("ONVOLDOENDE_GEGEVENS");
    if (!doc.ontvangst) return uit("ONTVANGST_ONBEKEND");
    const einde = a.av.einde;
    if (doc.ontvangst <= einde) {
      const r = uit("BINNEN_GRENS");
      if (a.av.dagenResterend >= 0 && a.av.dagenResterend <= 60) r.urgent = a.av.dagenResterend;
      return r;
    }
    const redenen = uitzonderingenGrens(doc, einde);
    const e = a.eerder;
    if (e?.context && e.route) {
      // De eerdere procedure is vastgesteld: die bepaalt het voorlopige oordeel.
      const code = { AANVULLING_VERZOEK: "EERDERE_INDIENING", ONVOLDOENDE: "EERDERE_INDIENING", HERHAALD_VERZOEK: "BUITEN_GRENS", UITNODIGING: "UITNODIGING" }[e.route] || "EERDERE_PROCEDURE";
      const extra = redenen.filter((reden) => reden !== "EERDERE_INDIENING" && reden !== code);
      if (e.uitnodiging?.gemeld === "ja" && code !== "UITNODIGING") extra.push("UITNODIGING");
      return uit(code, extra);
    }
    const eerder = e?.gemeld === "ja" || e?.gemeld === "onbekend";
    if (eerder && !redenen.includes("EERDERE_INDIENING")) redenen.unshift("EERDERE_INDIENING");
    if (!redenen.length) return uit("BUITEN_GRENS");
    return uit(redenen[0], redenen.slice(1));
  }

  // Tijdigheid van een document ten opzichte van een termijneinde (art. 6:9 Awb).
  // Ontvangen binnen de termijn: tijdig. Daarna alleen tijdig als het per post is
  // verzonden vóór het einde van de termijn en uiterlijk een week later is ontvangen.
  // Het kanaal bepaalt of een verzenddatum (poststempel) relevant is.
  // Met `postregel: false` wordt de zevendagenregel niet toegepast; een verzenddatum
  // vóór het einde leidt dan alleen tot 'verzenddatum onderzoeken'.
  function tijdigheid(f, doc, ontvangst, einde, mis, { postregel = true } = {}) {
    const uit = { tijdig: null, viaPost: false, nietAantoonbaar: false, anderKanaalOptijd: false, verzendOnderzoeken: false };
    if (ontvangst <= einde) return { ...uit, tijdig: true };
    if (!postregel) return { ...uit, tijdig: false, verzendOnderzoeken: Boolean(doc.verzendDatum && doc.verzendDatum <= einde) };
    if (doc.kanaal === "onbekend") {
      mis("kanaal", "Via welk kanaal het document is ontvangen");
      return uit;
    }
    if (doc.kanaal === "digitaal" || doc.kanaal === "persoonlijk") return { ...uit, tijdig: false };
    if (doc.verzendStatus === "nvt") return { ...uit, tijdig: false };
    if (doc.verzendStatus === "onbekend") {
      mis("verzendStatus", "Verzenddatum van het document");
      return uit;
    }
    if (!doc.verzendDatum) {
      mis("verzendDatum", "Verzenddatum van het document");
      return uit;
    }
    const optijd = doc.verzendDatum <= einde && ontvangst <= D.plusDagen(einde, 7);
    if (doc.kanaal === "overig") return { ...uit, tijdig: false, anderKanaalOptijd: optijd };
    return { ...uit, tijdig: optijd, viaPost: optijd, nietAantoonbaar: optijd && doc.verzendAantoonbaar === "nee" };
  }

  // Stand van de onherroepelijkheid op de beoordelingsdatum.
  //   status 'datum'    : onherroepelijk sinds `vanaf`
  //   status 'lopend'   : nog niet onherroepelijk; `lopendReden` zegt waarom
  //   status 'onbekend' : feiten ontbreken
  //   status 'nvt'      : geen definitieve aanslag
  function bepaalOnherroepelijkheid(f, a, mis) {
    if (a.aanslag === "onbekend") return { status: "onbekend", bron: "berekend" };
    if (!a.definitief) return { status: "nvt", bron: "berekend" };
    const berekend = { ...berekenOnherroepelijkheid(f, a, mis), bron: "berekend" };
    const correctie = datum(f, "onherroepelijkCorrectie");
    const motivering = String(f.onherroepelijkMotivering || "").trim();
    if (correctie && motivering) {
      return {
        status: correctie <= a.peildatum ? "datum" : "lopend",
        vanaf: correctie,
        lopendReden: correctie <= a.peildatum ? undefined : "correctie",
        bron: "handmatig",
        motivering,
        berekend,
      };
    }
    return berekend;
  }

  function berekenOnherroepelijkheid(f, a, mis) {
    if (!a.bezwaarTermijn) return { status: "onbekend" };
    const einde = a.bezwaarTermijn.einde;
    const termijnLoopt = a.peildatum <= einde;
    const b = a.bezwaar;
    if (b.aanwezig === "onbekend") {
      if (termijnLoopt) return { status: "lopend", lopendReden: "bezwaartermijn" };
      mis("bezwaar", "Of bezwaar is gemaakt");
      return { status: "onbekend" };
    }
    if (b.aanwezig === "nee" || b.ontvankelijk === false) {
      if (termijnLoopt) return { status: "lopend", lopendReden: "bezwaartermijn" };
      return { status: "datum", vanaf: D.plusDagen(einde, 1) };
    }
    if (b.ontvankelijk === null) return { status: "onbekend" };
    if (b.viaKwalificatie || b.viaDocument) return { status: "lopend", lopendReden: "bezwaar" };

    const afloop = keuze(f, "bezwaarAfloop");
    if (afloop === "loopt") return { status: "lopend", lopendReden: "bezwaar" };
    if (afloop === "onbekend") {
      mis("bezwaarAfloop", "Stand van het bezwaar (loopt, uitspraak gedaan of ingetrokken)");
      return { status: "onbekend" };
    }
    if (afloop === "ingetrokken") {
      // Is het ontvangen document de intrekking, dan is de ontvangstdatum de datum van intrekking.
      const intrekking = datum(f, "intrekkingDatum") || (a.stuk === "intrekking" ? a.stukOntvangst : null);
      if (!intrekking) {
        mis("intrekkingDatum", "Datum van intrekking van het bezwaar");
        return { status: "onbekend" };
      }
      const vanaf = D.maxDatum(intrekking, D.plusDagen(einde, 1));
      return vanaf <= a.peildatum ? { status: "datum", vanaf } : { status: "lopend", lopendReden: "bezwaartermijn" };
    }
    const uitspraak = datum(f, "uitspraakDatum");
    if (!uitspraak) {
      mis("uitspraakDatum", "Dagtekening van de uitspraak op bezwaar");
      return { status: "onbekend" };
    }
    a.beroepTermijn = D.zesWekenNa(uitspraak);
    const beroepstermijnLoopt = a.peildatum <= a.beroepTermijn.einde;
    const beroep = keuze(f, "beroep");
    if (beroep === "nee" || (beroep === "onbekend" && beroepstermijnLoopt)) {
      return beroepstermijnLoopt
        ? { status: "lopend", lopendReden: "beroepstermijn" }
        : { status: "datum", vanaf: D.plusDagen(a.beroepTermijn.einde, 1) };
    }
    if (beroep === "onbekend") {
      mis("beroep", "Of beroep is ingesteld tegen de uitspraak op bezwaar");
      return { status: "onbekend" };
    }
    const stand = keuze(f, "beroepStatus");
    if (stand === "loopt") return { status: "lopend", lopendReden: "beroep" };
    if (stand === "afgerond") {
      const afgerond = datum(f, "beroepAfgerondDatum");
      if (!afgerond) {
        mis("beroepAfgerondDatum", "Datum waarop de gerechtelijke procedure onherroepelijk eindigde");
        return { status: "onbekend" };
      }
      return afgerond <= a.peildatum ? { status: "datum", vanaf: afgerond } : { status: "lopend", lopendReden: "beroep" };
    }
    mis("beroepStatus", "Stand van de gerechtelijke procedure");
    return { status: "onbekend" };
  }

  // Stond de aanslag op `dag` onherroepelijk vast? 'ja' | 'nee' | 'onbekend'.
  function statusOp(a, dag) {
    if (a.aanslag === "onbekend") return "onbekend";
    if (!a.definitief) return "nee";
    const o = a.onherroepelijk;
    if (o.bron === "handmatig") return o.vanaf <= dag ? "ja" : "nee";
    if (a.dagtekening && a.dagtekening > dag) return "nee";
    if (a.termijnStart && a.termijnStart > dag) return "nee";
    if (a.bezwaarTermijn && a.bezwaarTermijn.einde >= dag) return "nee";
    const b = a.bezwaar;
    // Een tijdig bezwaar: de uitspraak kan niet vóór ontvangst liggen, dus de
    // beroepstermijn loopt in elk geval tot zes weken na ontvangst.
    if (b.aanwezig === "ja" && b.ontvankelijk === true && b.ontvangst && D.zesWekenNa(b.ontvangst).einde >= dag) return "nee";
    if (o.status === "datum") return o.vanaf <= dag ? "ja" : "nee";
    if (o.status === "lopend") return dag <= a.peildatum ? "nee" : "onbekend";
    return "onbekend";
  }

  // Invoercontrole. Fouten blokkeren de beoordeling niet, maar voorkomen een eindconclusie.
  function valideer(f, a) {
    const fouten = [];
    const fout = (id, melding) => fouten.push({ id, melding });
    const datumVelden = [
      ["dagtekening", "Dagtekening"], ["uitreikingDatum", "Datum uitreiking"], ["bezwaarOntvangst", "Ontvangst bezwaar"],
      ["bezwaarVerzonden", "Verzending bezwaar"], ["intrekkingDatum", "Intrekking bezwaar"], ["uitspraakDatum", "Uitspraak op bezwaar"],
      ["beroepAfgerondDatum", "Einde gerechtelijke procedure"], ["stukOntvangst", "Ontvangst stuk"],
      ["eerderVerzoekDatum", "Eerder verzoek"], ["motiveringsbriefDatum", "Motiveringsbrief"],
      ["verzendDatum", "Verzenddatum document"], ["eldersDatum", "Ontvangst elders"],
      ["beschikkingDagtekening", "Dagtekening beschikking"], ["beschikkingBekendmaking", "Bekendmaking beschikking"],
      ["beschikkingUitspraak", "Uitspraak op bezwaar tegen beschikking"], ["uitnodigingDatum", "Dagtekening uitnodiging"],
      ["aangifteOntvangst", "Ontvangst aangifte"], ["voorlopigDagtekening", "Dagtekening voorlopige aanslag"],
      ["navDagtekening", "Dagtekening navorderingsaanslag"], ["navBekendmaking", "Bekendmaking navorderingsaanslag"],
      ["verminderingDagtekening", "Dagtekening verminderingsbeschikking"],
    ];
    for (const [id, label] of datumVelden) {
      if (f[id] && f[id] !== ONBEKEND && !D.isDatum(f[id])) fout(id, `${label}: ongeldige datum.`);
      if (D.isDatum(f[id]) && f[id] > a.peildatum) fout(id, `${label} (${D.formatteer(f[id])}) ligt na de beoordelingsdatum (${D.formatteer(a.peildatum)}).`);
    }
    if (a.jaar && a.dagtekening && a.definitief && a.dagtekening < `${a.jaar + 1}-01-01`) {
      fout("dagtekening", `Een definitieve aanslag ${a.jaar} kan niet vóór afloop van het belastingjaar zijn gedagtekend.`);
    }
    if (a.jaar && a.definitief && a.peildatum < `${a.jaar + 1}-01-01`) {
      fout("aanslag", `Op ${D.formatteer(a.peildatum)} kan nog geen definitieve aanslag ${a.jaar} bestaan.`);
    }
    if (D.isDatum(f.uitreikingDatum) && a.dagtekening && f.uitreikingDatum < a.dagtekening) {
      fout("uitreikingDatum", "De uitreiking ligt vóór de dagtekening.");
    }
    if (D.isDatum(f.uitspraakDatum) && a.bezwaar.ontvangst && f.uitspraakDatum < a.bezwaar.ontvangst) {
      fout("uitspraakDatum", "De uitspraak op bezwaar ligt vóór de ontvangst van het bezwaarschrift.");
    }
    if (a.document?.verzendDatum && a.document.ontvangst && a.document.verzendDatum > a.document.ontvangst) {
      fout("verzendDatum", "De verzenddatum ligt na de ontvangstdatum van het document.");
    }
    const e = a.eerder;
    if (e?.datum && a.jaar && e.datum < `${a.jaar + 1}-01-01`) {
      fout("eerderVerzoekDatum", `Een verzoek om ambtshalve vermindering over ${a.jaar} kan niet vóór afloop van dat jaar zijn ontvangen.`);
    }
    if (e?.beschikking?.dagtekening && e.datum && e.beschikking.dagtekening < e.datum) {
      fout("beschikkingDagtekening", "De beschikking ligt vóór de ontvangst van het verzoek waarop zij beslist.");
    }
    const bekendmaking = e?.beschikking?.later === "ja" ? f.beschikkingBekendmaking : null;
    if (D.isDatum(bekendmaking) && e.beschikking.dagtekening && bekendmaking < e.beschikking.dagtekening) {
      fout("beschikkingBekendmaking", "De bekendmaking ligt vóór de dagtekening van de beschikking.");
    }
    if (e?.uitspraak && e.beschikking?.dagtekening && e.uitspraak < e.beschikking.dagtekening) {
      fout("beschikkingUitspraak", "De uitspraak op bezwaar ligt vóór de dagtekening van de beschikking.");
    }
    const g = a.aanslaggegevens || {};
    if (g.ontvangst && !g.ontvangstUitDocument && a.jaar && g.ontvangst < `${a.jaar + 1}-01-01`) {
      fout("aangifteOntvangst", `Een aangifte over ${a.jaar} kan niet vóór afloop van dat jaar zijn ontvangen.`);
    }
    if (g.status === "navordering" && g.dagtekening && a.dagtekening && g.dagtekening < a.dagtekening) {
      fout("navDagtekening", "De navorderingsaanslag ligt vóór de dagtekening van de oorspronkelijke aanslag.");
    }
    if (g.status === "navordering" && FB.feiten.keuze(f, "navLater") === "ja" && D.isDatum(f.navBekendmaking) && g.dagtekening && f.navBekendmaking < g.dagtekening) {
      fout("navBekendmaking", "De bekendmaking ligt vóór de dagtekening van de navorderingsaanslag.");
    }
    if (g.verminderingDagtekening && a.dagtekening && g.verminderingDagtekening < a.dagtekening) {
      fout("verminderingDagtekening", "De verminderingsbeschikking ligt vóór de dagtekening van de oorspronkelijke aanslag.");
    }
    if (D.isDatum(f.onherroepelijkCorrectie) && !String(f.onherroepelijkMotivering || "").trim()) {
      fout("onherroepelijkMotivering", "Een handmatige datum van onherroepelijkheid vereist een motivering; de correctie wordt genegeerd.");
    }
    return fouten;
  }

  FB.feiten = { AANLEIDING, ONBEKEND, KERSTARREST, DOCUMENTSOORTEN, DOCUMENT, keuze, datum, afleiden, valideer, tijdigheid, termijnoordeel };
})(window.FB = window.FB || {});
