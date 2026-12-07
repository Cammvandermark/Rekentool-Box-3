"use strict";

// Blok 2017–2020: oorspronkelijk forfaitair stelsel, Kerstarrest, Wet
// rechtsherstel box 3, niet-bezwaarmakers, massaal bezwaar (plus) en
// tegenbewijs via art. 6a Wet rechtsherstel box 3.
//
// Kern: de peildatum 24 december 2021. Stond de aanslag toen onherroepelijk
// vast, dan geen rechtsherstel en geen tegenbewijs (HR 25-06-2026; Stcrt. 2026,
// 25867). Zo niet, dan valt de aanslag in de doelgroep (art. 1 lid 2 WRB3), maar
// tegenbewijs vergt een lopende procedure of een tijdig verzoek binnen vijf jaar.

(function (FB) {
  const fmt = FB.datum.formatteer;
  const BLOK = { belastingjaar_vanaf: 2017, belastingjaar_tot: 2020 };
  const OPEN = ["AANSLAGREGELING", "BEZWAAR_MOGELIJK", "BEZWAAR_IN_BEHANDELING", "BEROEP_MOGELIJK", "BEROEP_IN_BEHANDELING"];

  function redenNietOnherroepelijk(a) {
    if (!a.definitief) return "de definitieve aanslag was toen nog niet vastgesteld";
    if (a.dagtekening && a.dagtekening > FB.feiten.KERSTARREST) return `de aanslag is na het Kerstarrest opgelegd (dagtekening ${fmt(a.dagtekening)})`;
    if (a.bezwaarTermijn && a.bezwaarTermijn.einde >= FB.feiten.KERSTARREST) return `de bezwaartermijn liep toen nog (tot en met ${fmt(a.bezwaarTermijn.einde)})`;
    if (a.onherroepelijk.bron === "handmatig") return "handmatig vastgestelde datum van onherroepelijkheid";
    return "er liep toen een bezwaar- of beroepsprocedure";
  }

  FB.motor.registreerBlok("2017-2020", {
    titel: "2017–2020 — oorspronkelijk stelsel en Wet rechtsherstel box 3",
    formulierVerplicht: () => true,
    owrMagIndienen: ({ a }, r) => {
      if (a.kerst === "ja") {
        return { antwoord: "nee", tekst: "Nee. De aanslag stond op 24 december 2021 onherroepelijk vast (niet-bezwaarmaker). Voor 2017–2020 laat de Belastingdienst het formulier dan niet toe; HR 25-06-2026 bevestigt dat er geen recht op vermindering is.", bronnen: ["bd-faq-owr", "hr-2026-907"] };
      }
      if (a.kerst === "onbekend") {
        return { antwoord: "onzeker", tekst: "Hangt af van de vraag of de aanslag op 24 december 2021 al onherroepelijk vaststond; die is nog niet vast te stellen." };
      }
      if (OPEN.includes(r.assen.procedure)) {
        return { antwoord: "ja", tekst: "Ja. De aanslag stond op 24 december 2021 nog niet vast en er loopt een procedure waarin de opgaaf kan worden betrokken.", bronnen: ["bd-faq-owr", "wrb3-6a"] };
      }
      if (a.av?.tijdig === true) {
        return { antwoord: "ja", tekst: `Ja. De aanslag stond op 24 december 2021 nog niet vast en er ligt een tijdig verzoek om ambtshalve vermindering (${fmt(a.av.verzoek.datum)}).`, bronnen: ["bd-faq-owr", "wrb3-6a"] };
      }
      if (a.av?.doorEerdereProcedure) {
        return { antwoord: "onzeker", tekst: "Hangt af van de eerdere procedure over dit jaar (zie het beslispad); de kwalificatie is voorlopig.", bronnen: ["bd-faq-owr", "wib-9.6"] };
      }
      if (a.av && (a.av.tijdig === false || (a.av.verstreken && !a.av.heeftVerzoek))) {
        return { antwoord: "nee", tekst: `Nee. Voor 2017–2020 alleen bij tijdig bezwaar of een verzoek om ambtshalve vermindering uiterlijk ${fmt(a.av.einde)}; die termijn is verstreken.`, bronnen: ["bd-faq-owr", "mvt-36706-3.2"] };
      }
      return { antwoord: "onzeker", tekst: "Nog niet vast te stellen; zie de ontbrekende gegevens." };
    },
  });

  FB.motor.registreerRegels([
    {
      ...BLOK,
      rule_id: "F17-001",
      volgorde: 35,
      onderwerp: "Niet-bezwaarmaker: aanslag onherroepelijk op 24 december 2021",
      voorwaarden: ["Aanslag stond op 24-12-2021 onherroepelijk vast (in de praktijk: dagtekening vóór 12-11-2021 en geen tijdig bezwaar)"],
      uitzonderingen: ["Verschoonbare termijnoverschrijding (art. 6:11 Awb): dan was de aanslag niet onherroepelijk — zie ALG-012", "Andere gronden dan box 3 worden afzonderlijk beoordeeld"],
      juridische_grondslag: ["Art. 1 lid 2 Wet rechtsherstel box 3", "Art. 45aa onderdeel b URIB 2001", "HR 20-05-2022", "HR 25-06-2026"],
      bronverwijzingen: ["hr-2026-907", "stcrt-2026-25867", "hr-2022-720", "urib-45aa", "wrb3-1", "wib-9.7", "hr-2021-1963", "bd-massaal-bezwaar-plus"],
      uitkomst: "VERMINDERING_FORMEEL_NIET_MOGELIJK + GEEN_TOEGANG_RECHTSHERSTEL",
      motivering: "Het Kerstarrest is nieuwe jurisprudentie; voor een aanslag die toen al vaststond, volgt geen ambtshalve vermindering. Massaal bezwaar plus is collectief afgewezen zonder rechtsmiddel.",
      sluitUit: ["ALG-030", "ALG-032", "ALG-035"],
      als: ({ a }) => a.kerst === "ja",
      dan: ({ a }) => {
        const metVerzoek = a.av?.heeftVerzoek;
        const detail = a.onherroepelijk.bron === "handmatig"
          ? `handmatig vastgesteld per ${fmt(a.onherroepelijk.vanaf)}`
          : `dagtekening ${fmt(a.dagtekening)}, bezwaartermijn tot en met ${fmt(a.bezwaarTermijn?.einde)}`;
        return {
          procedure: metVerzoek ? "AMBTSHALVE_BEOORDELING" : "GEEN_OPEN_PROCEDURE",
          ontvankelijkheid: metVerzoek ? "JA" : "NVT",
          inhoudelijk: "ALLEEN_INFORMATIEF",
          vermindering: "VERMINDERING_FORMEEL_NIET_MOGELIJK",
          toegang: "GEEN_TOEGANG_RECHTSHERSTEL",
          stap: `De aanslag stond op 24 december 2021 onherroepelijk vast (${detail}): niet-bezwaarmaker. Het Kerstarrest geldt als nieuwe jurisprudentie (art. 45aa onderdeel b URIB 2001); geen rechtsherstel en geen tegenbewijs. Bevestigd door HR 25-06-2026 (ECLI:NL:HR:2026:907); massaal bezwaar plus is op 17-07-2026 collectief afgewezen, zonder bezwaar of beroep (Stcrt. 2026, 25867).`,
          acties: metVerzoek
            ? ["Wijs het verzoek op box 3-gronden af bij voor bezwaar vatbare beschikking, met verwijzing naar HR 25-06-2026 en art. 45aa URIB 2001.", "Beoordeel eventuele andere gronden afzonderlijk."]
            : ["Geen actie op box 3-gronden mogelijk."],
        };
      },
    },
    {
      ...BLOK,
      rule_id: "F17-002",
      volgorde: 35,
      onderwerp: "Doelgroep Wet rechtsherstel box 3",
      voorwaarden: ["Aanslag stond op 24-12-2021 nog niet onherroepelijk vast of was nog niet vastgesteld"],
      juridische_grondslag: ["Art. 1 lid 2 Wet rechtsherstel box 3"],
      bronverwijzingen: ["wrb3-1", "mvt-36706-3.2", "hr-2021-1963"],
      uitkomst: "TOEGANG_RECHTSHERSTEL",
      motivering: "De aanslag valt in de doelgroep van de Wet rechtsherstel box 3.",
      als: ({ a }) => a.kerst === "nee",
      dan: ({ a }) => ({
        toegang: "TOEGANG_RECHTSHERSTEL",
        markeringen: ["RECHTSHERSTEL_ONDERZOEK"],
        stap: `De aanslag stond op 24 december 2021 nog niet onherroepelijk vast: ${redenNietOnherroepelijk(a)}. De aanslag valt in de doelgroep van de Wet rechtsherstel box 3 (art. 1 lid 2).`,
        acties: ["Ga na of het rechtsherstel (forfaitaire spaarvariant) al is verleend."],
      }),
    },
    {
      ...BLOK,
      rule_id: "F17-003",
      volgorde: 35,
      onderwerp: "Stand op 24 december 2021 onbekend",
      voorwaarden: ["Niet vast te stellen of de aanslag op 24-12-2021 onherroepelijk vaststond"],
      bronverwijzingen: ["wrb3-1"],
      uitkomst: "NADER_ONDERZOEK + AANVULLENDE_INFORMATIE_NODIG",
      motivering: "De toegang tot het rechtsherstel hangt af van de stand op 24 december 2021.",
      als: ({ a }) => a.kerst === "onbekend",
      dan: () => ({
        toegang: "NADER_ONDERZOEK",
        markeringen: ["AANVULLENDE_INFORMATIE_NODIG"],
        stap: "Niet vast te stellen of de aanslag op 24 december 2021 onherroepelijk vaststond; de toegang tot het rechtsherstel is daarom nog onbekend.",
      }),
    },
    {
      ...BLOK,
      rule_id: "F17-004",
      volgorde: 35,
      onderwerp: "Massaal bezwaar",
      voorwaarden: ["Bezwaar valt onder de massaal bezwaarprocedure"],
      bronverwijzingen: ["massaal-bezwaar-2022"],
      uitkomst: "signaal",
      motivering: "Collectieve uitspraak op 4 februari 2022; rechtsherstel via de forfaitaire spaarvariant automatisch verleend.",
      als: ({ f, a }) => a.bezwaar.aanwezig === "ja" && FB.feiten.keuze(f, "massaalBezwaar") === "ja",
      dan: () => ({
        stap: "Het bezwaar valt onder de massaal bezwaarprocedure: collectieve uitspraak op 4 februari 2022, rechtsherstel via de forfaitaire spaarvariant automatisch verleend (vóór 4 augustus 2022). Tegenbewijs daarna via een tijdig verzoek om ambtshalve vermindering.",
        herkomst: "CONCLUSIE",
      }),
    },
    {
      ...BLOK,
      rule_id: "F17-005",
      volgorde: 55,
      onderwerp: "Tegenbewijs: vijfjaarstermijn verstreken",
      voorwaarden: ["Aanslag niet onherroepelijk op 24-12-2021", "Nu wel onherroepelijk", "Geen tijdig verzoek om ambtshalve vermindering"],
      bronverwijzingen: ["bd-faq-owr", "mvt-36706-3.2", "wib-9.6"],
      uitkomst: "uitleg",
      motivering: "Voor 2017–2020 is tegenbewijs alleen mogelijk bij een lopende procedure of een tijdig verzoek binnen vijf jaar; uitzonderingen op die termijn zijn er niet.",
      als: ({ a }) => a.kerst === "nee" && a.onherroepelijkNu === "ja" && a.av?.verstreken && (a.av.tijdig === false || !a.av.heeftVerzoek),
      dan: ({ a }) => ({
        stap: `Toegang tot het rechtsherstel betekent niet dat nu nog tegenbewijs kan worden geleverd: daarvoor was een tijdig verzoek nodig, uiterlijk ${fmt(a.av.einde)}. De wetgever maakt op die termijn geen uitzonderingen (MvT 36 706, nr. 3, par. 3.2).`,
      }),
    },
    {
      ...BLOK,
      rule_id: "F17-006",
      volgorde: 60,
      onderwerp: "Geen generaal uitstel 2017–2020",
      voorwaarden: ["Motiveringsbrief verstuurd"],
      bronverwijzingen: ["owr-termijnen-secundair"],
      uitkomst: "signaal",
      motivering: "Het generaal uitstel geldt niet voor 2017–2020.",
      als: ({ a }) => Boolean(a.motivering),
      dan: () => ({ stap: null, signalen: [{ niveau: "let-op", tekst: "Voor 2017–2020 geldt geen generaal uitstel: uitstel moet per bezwaar of verzoek schriftelijk en gemotiveerd worden gevraagd (uitvoeringspraktijk)." }] }),
    },
  ]);
})(window.FB = window.FB || {});
