"use strict";

// Blok 2021–2022: Wet rechtsherstel box 3 voor alle aanslagen, tegenbewijs via
// art. 6a Wet rechtsherstel box 3 (Wet tegenbewijsregeling, Stb. 2025, 195).
//
// Kern: 6 juni 2024 is géén formele scheidslijn (MvT 36 706, nr. 3, par. 3.2:
// "Een nieuwe opsplitsing in doelgroepen … per 6 juni 2024 is dan ook niet aan
// de orde"). Bij een onherroepelijke aanslag loopt tegenbewijs via een verzoek om
// ambtshalve vermindering binnen vijf jaar: 2021 t/m 31-12-2026, 2022 t/m 31-12-2027.

(function (FB) {
  const fmt = FB.datum.formatteer;
  const BLOK = { belastingjaar_vanaf: 2021, belastingjaar_tot: 2022 };
  const JUNI_ARRESTEN = "2024-06-06";

  FB.motor.registreerBlok("2021-2022", {
    titel: "2021–2022 — Wet rechtsherstel box 3 en tegenbewijs",
    formulierVerplicht: () => true,
    owrMagIndienen: (ctx, r) => {
      if (ctx.a.jaar === 2021 && ctx.a.kerst === "ja") {
        return { antwoord: "onzeker", tekst: "De aanslag 2021 stond op 24 december 2021 al onherroepelijk vast; dat is uitzonderlijk en vraagt juridische controle." };
      }
      return FB.owr.standaardMagIndienen(ctx, r);
    },
  });

  FB.motor.registreerRegels([
    {
      ...BLOK,
      rule_id: "F21-001",
      volgorde: 35,
      onderwerp: "Wet rechtsherstel box 3 van toepassing",
      voorwaarden: ["Aanslag 2021 of 2022 die op 24-12-2021 nog niet onherroepelijk vaststond of nog niet was vastgesteld"],
      juridische_grondslag: ["Art. 1 lid 2 Wet rechtsherstel box 3", "Art. 6a Wet rechtsherstel box 3"],
      bronverwijzingen: ["wrb3-1", "wrb3-6a", "bd-faq-owr"],
      uitkomst: "uitleg",
      motivering: "De Wet rechtsherstel box 3 geldt; tegenbewijs is mogelijk voor alle belastingplichtigen. Bezwaar was niet vereist.",
      als: ({ a }) => !(a.jaar === 2021 && a.kerst === "ja"),
      dan: ({ a }) => ({
        stap: `Voor ${a.jaar} geldt de Wet rechtsherstel box 3. Tegenbewijs (art. 6a) staat open voor iedere belastingplichtige; bezwaar was daarvoor niet vereist.`,
      }),
    },
    {
      ...BLOK,
      rule_id: "F21-002",
      volgorde: 36,
      onderwerp: "Datum 6 juni 2024 niet relevant",
      voorwaarden: ["Aanslag onherroepelijk"],
      juridische_grondslag: ["MvT Wet tegenbewijsregeling box 3, par. 3.2"],
      bronverwijzingen: ["mvt-36706-3.2", "hr-2024-704-705"],
      uitkomst: "uitleg",
      motivering: "De wetgever maakt geen onderscheid naar onherroepelijkheid vóór of na de arresten van 6 juni 2024.",
      als: ({ a }) => a.onherroepelijkNu === "ja",
      dan: ({ a }) => ({
        stap: `De aanslag werd onherroepelijk op ${fmt(a.onherroepelijk.vanaf)}, ${a.onherroepelijk.vanaf < JUNI_ARRESTEN ? "vóór" : "na"} de arresten van 6 juni 2024. Dat verschil is formeel niet relevant: de wetgever ziet af van een nieuwe opsplitsing in doelgroepen per 6 juni 2024 (MvT 36 706, nr. 3, par. 3.2). Beslissend is de vijfjaarstermijn.`,
      }),
    },
    {
      ...BLOK,
      rule_id: "F21-003",
      volgorde: 55,
      onderwerp: "Art. 45aa onderdeel b URIB 2001 geen belemmering",
      voorwaarden: ["Aanslag onherroepelijk", "Tijdig verzoek om ambtshalve vermindering"],
      juridische_grondslag: ["Art. 6a Wet rechtsherstel box 3", "MvT par. 3.5.4"],
      bronverwijzingen: ["mvt-36706-3.5.4", "mvt-36706-3.2", "bd-massaal-bezwaar-plus", "bd-faq-owr", "wrb3-6a"],
      uitkomst: "uitleg",
      motivering: "Volgens het kabinet is met het arrest van 6 juni 2024 geen ander juridisch oordeel gegeven dan met het Kerstarrest; de aanslagen 2021 en 2022 vallen onder de Wet rechtsherstel en de Belastingdienst laat de OWR voor 2021–2024 altijd toe.",
      als: ({ a }) => a.onherroepelijkNu === "ja" && a.av?.tijdig === true,
      dan: () => ({
        stap: "Art. 45aa onderdeel b URIB 2001 (nieuwe jurisprudentie) staat niet in de weg. Volgens het kabinet is met het arrest van 6 juni 2024 'geen ander juridisch oordeel gegeven dan met het Kerstarrest' (MvT 36 706, nr. 3, par. 3.2), en tegenbewijs loopt via een tijdig verzoek om ambtshalve vermindering. De Belastingdienst laat de OWR voor 2021–2024 altijd toe, ook zonder bezwaar.",
      }),
    },
    {
      ...BLOK,
      belastingjaar_vanaf: 2021,
      belastingjaar_tot: 2021,
      rule_id: "F21-009",
      volgorde: 35,
      onderwerp: "Aanslag 2021 al onherroepelijk op 24 december 2021",
      voorwaarden: ["Aanslag 2021 stond op 24-12-2021 onherroepelijk vast"],
      bronverwijzingen: ["wrb3-1", "hr-2022-720"],
      uitkomst: "JURIDISCHE_CONTROLE_VEREIST",
      motivering: "Uitzonderlijk geval; mogelijk geldt dezelfde lijn als voor niet-bezwaarmakers 2017–2020.",
      sluitUit: ["F21-001", "F21-003"],
      als: ({ a }) => a.kerst === "ja",
      dan: () => ({
        toegang: undefined,
        markeringen: ["JURIDISCHE_CONTROLE_VEREIST", "RECHTSHERSTEL_ONDERZOEK"],
        stap: "De aanslag 2021 stond op 24 december 2021 al onherroepelijk vast. Dat is uitzonderlijk: ga na of de aanslag onder art. 1 lid 2 Wet rechtsherstel box 3 valt en of de lijn voor niet-bezwaarmakers (art. 45aa onderdeel b URIB 2001) ook hier geldt.",
      }),
    },
  ]);
})(window.FB = window.FB || {});
