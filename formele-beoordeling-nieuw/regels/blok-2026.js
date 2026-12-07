"use strict";

// Blok 2026: Overbruggingswet box 3 (laatste jaren vóór de Wet werkelijk
// rendement box 3, verwacht per 2028). Vóór 1 januari 2027 bestaat alleen een
// voorlopige aanslag. Tegenbewijs naar verwachting via de aangifte IB 2026
// (niet geverifieerd). Vijfjaarstermijn: tot en met 31-12-2031.

(function (FB) {
  const BLOK = { belastingjaar_vanaf: 2026, belastingjaar_tot: 2026 };

  FB.motor.registreerBlok("2026", {
    titel: "2026 — Overbruggingswet box 3",
    formulierVerplicht: () => false,
    owrMagIndienen: (ctx, r) => FB.owr.standaardMagIndienen(ctx, r, { viaAangifte: true, bronNietGeverifieerd: true }),
  });

  FB.motor.registreerRegels([
    {
      ...BLOK,
      rule_id: "F26-001",
      volgorde: 35,
      onderwerp: "Belastingjaar 2026",
      voorwaarden: ["Belastingjaar 2026"],
      juridische_grondslag: ["Overbruggingswet box 3", "Art. 5.25 e.v. Wet IB 2001"],
      bronverwijzingen: ["wib-5.25"],
      uitkomst: "uitleg",
      motivering: "Voor 2026 geldt de Overbruggingswet box 3 met tegenbewijsregeling.",
      als: () => true,
      dan: ({ a }) => ({
        stap: a.peildatum < "2027-01-01"
          ? "Belastingjaar 2026 is nog niet afgelopen; er kan alleen een voorlopige aanslag zijn. Het werkelijk rendement komt aan de orde bij de aangifte en de definitieve aanslag."
          : "Voor 2026 geldt de Overbruggingswet box 3; tegenbewijs volgens art. 5.25 e.v. Wet IB 2001.",
      }),
    },
    {
      ...BLOK,
      rule_id: "F26-002",
      volgorde: 60,
      onderwerp: "Tegenbewijs 2026 via de aangifte",
      voorwaarden: ["Belastingjaar 2026"],
      bronverwijzingen: ["wib-5.25"],
      uitkomst: "aanname",
      motivering: "Aangenomen dat het werkelijk rendement over 2026, net als over 2025, via de aangifte wordt uitgevraagd.",
      als: () => true,
      dan: () => ({
        stap: null,
        aannames: ["Tegenbewijs over 2026 loopt via de aangifte IB 2026 (art. 5.25 lid 8), net als over 2025. Niet geverifieerd."],
      }),
    },
  ]);
})(window.FB = window.FB || {});
