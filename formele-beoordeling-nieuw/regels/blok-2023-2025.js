"use strict";

// Blok 2023–2025: Overbruggingswet box 3 met tegenbewijs volgens art. 5.25 e.v.
// Wet IB 2001 (Wet tegenbewijsregeling, terugwerkende kracht tot 1-1-2023).
// 2023–2024: OWR-formulier. 2025: werkelijk rendement via de aangifte (art. 5.25
// lid 8). Na de aanslag: reguliere regels voor bezwaar en ambtshalve vermindering.

(function (FB) {
  const BLOK = { belastingjaar_vanaf: 2023, belastingjaar_tot: 2025 };

  FB.motor.registreerBlok("2023-2025", {
    titel: "2023–2025 — Overbruggingswet box 3 en tegenbewijsregeling",
    formulierVerplicht: (jaar) => jaar <= 2024,
    owrMagIndienen: (ctx, r) => FB.owr.standaardMagIndienen(ctx, r, { viaAangifte: ctx.a.jaar >= 2025 }),
  });

  FB.motor.registreerRegels([
    {
      ...BLOK,
      rule_id: "F23-001",
      volgorde: 35,
      onderwerp: "Overbruggingswet en tegenbewijsregeling",
      voorwaarden: ["Belastingjaar 2023–2025"],
      juridische_grondslag: ["Overbruggingswet box 3", "Art. 5.25 e.v. Wet IB 2001"],
      bronverwijzingen: ["stb-2025-195", "wib-5.25"],
      uitkomst: "uitleg",
      motivering: "Voor dit jaar geldt de Overbruggingswet box 3; tegenbewijs volgens art. 5.25 e.v. Wet IB 2001.",
      als: () => true,
      dan: ({ a }) => ({
        stap: `Voor ${a.jaar} geldt de Overbruggingswet box 3. Tegenbewijs: art. 5.25 e.v. Wet IB 2001 (Wet tegenbewijsregeling, terugwerkende kracht tot 1 januari 2023), ${a.jaar <= 2024 ? "met het OWR-formulier" : "via de aangifte, zonder apart formulier"}.`,
      }),
    },
    {
      ...BLOK,
      belastingjaar_vanaf: 2025,
      rule_id: "F23-002",
      volgorde: 60,
      onderwerp: "2025: geen apart OWR-formulier",
      voorwaarden: ["Belastingjaar 2025", "Er is een OWR of los formulier ontvangen"],
      juridische_grondslag: ["Art. 5.25 lid 8 Wet IB 2001", "Art. 9.6 lid 4 Wet IB 2001"],
      bronverwijzingen: ["wib-5.25", "wib-9.6", "bd-faq-owr"],
      uitkomst: "signaal",
      motivering: "Voor 2025 wordt het werkelijk rendement via de aangifte uitgevraagd.",
      als: ({ a }) => a.stuk === "owr",
      dan: ({ a }) => ({
        stap: null,
        signalen: [{
          niveau: "let-op",
          tekst: a.aanslag === "definitief"
            ? "Voor 2025 is er geen apart OWR-formulier. Behandel de ontvangen opgaaf naar strekking: als bezwaar (binnen de termijn) of als verzoek om ambtshalve vermindering. Gegevens die na de aanslag op dezelfde wijze als bij de aangifte worden verstrekt, gelden als verzoek om ambtshalve vermindering (art. 9.6 lid 4 Wet IB 2001)."
            : "Voor 2025 is er geen apart OWR-formulier: het werkelijk rendement hoort in de aangifte (art. 5.25 lid 8). Behandel de opgaaf als aanvulling op of correctie van de aangifte.",
        }],
      }),
    },
    {
      ...BLOK,
      rule_id: "F23-003",
      volgorde: 55,
      onderwerp: "Geen bijzondere regel voor OWR na onherroepelijkheid",
      voorwaarden: ["Aanslag onherroepelijk", "Tijdig verzoek"],
      bronverwijzingen: ["wib-9.6", "urib-45aa", "mvt-36706-3.5.4"],
      uitkomst: "aanname",
      motivering: "Er is geen bijzondere regel gevonden; de reguliere regels voor ambtshalve vermindering worden toegepast.",
      als: ({ a }) => a.onherroepelijkNu === "ja" && a.av?.tijdig === true,
      dan: () => ({
        stap: "Voor een OWR na onherroepelijkheid is geen bijzondere regel gevonden; de reguliere regels voor ambtshalve vermindering (art. 9.6 Wet IB 2001; art. 45aa URIB 2001) zijn toegepast.",
        herkomst: "AANNAME",
        aannames: ["Er geldt geen bijzondere regel voor een OWR die na onherroepelijkheid wordt ingediend; 'niet gevonden' is iets anders dan 'bestaat niet'."],
      }),
    },
  ]);
})(window.FB = window.FB || {});
