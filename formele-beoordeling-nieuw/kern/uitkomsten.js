"use strict";

// Uitkomstcategorieën van de formele beoordeling. Een beoordeling levert vijf
// assen op (procedure, ontvankelijkheid, inhoudelijke behandeling, vermindering,
// toegang 2017-2020) plus een of meer markeringen. Elke waarde heeft een label,
// een korte uitleg en een icoon: kleur is nooit de enige drager van informatie.

(function (FB) {
  const PROCEDURE = {
    AANSLAGREGELING: { label: "Aanslagregeling", uitleg: "Definitieve aanslag moet nog worden vastgesteld.", icoon: "◷", toon: "neutraal" },
    BEZWAAR_MOGELIJK: { label: "Bezwaar mogelijk", uitleg: "De reguliere bezwaartermijn loopt nog.", icoon: "◷", toon: "neutraal" },
    BEZWAAR_IN_BEHANDELING: { label: "Bezwaar in behandeling", uitleg: "Er loopt een bezwaarprocedure.", icoon: "▶", toon: "neutraal" },
    BEROEP_MOGELIJK: { label: "Beroep mogelijk", uitleg: "Uitspraak op bezwaar is gedaan; de beroepstermijn loopt nog.", icoon: "◷", toon: "neutraal" },
    BEROEP_IN_BEHANDELING: { label: "Beroep in behandeling", uitleg: "Er loopt een gerechtelijke procedure.", icoon: "⚖", toon: "neutraal" },
    BEZWAAR_BESCHIKKING: { label: "Bezwaar tegen beschikking ambtshalve vermindering", uitleg: "Het document hoort (mogelijk) bij een bezwaar tegen de beschikking op een eerder verzoek (art. 9.6 lid 5 Wet IB 2001).", icoon: "▶", toon: "neutraal" },
    BESLUIT_ROUTE: { label: "Route via afzonderlijk besluit", uitleg: "Het document is gericht tegen een ander besluit dan de oorspronkelijke definitieve aanslag (bijv. een navorderingsaanslag of verminderingsbeschikking). Zie de termijnsignalering per besluit; de kwalificatie is voorlopig.", icoon: "▶", toon: "let-op" },
    AMBTSHALVE_BEOORDELING: { label: "Ambtshalve beoordeling", uitleg: "Het verzoek moet worden beoordeeld als verzoek om ambtshalve vermindering (art. 9.6 Wet IB 2001).", icoon: "▶", toon: "neutraal" },
    GEEN_OPEN_PROCEDURE: { label: "Geen open procedure", uitleg: "Aanslag staat vast en er ligt geen verzoek.", icoon: "■", toon: "neutraal" },
    ONZEKER: { label: "Procedure onzeker", uitleg: "De procedure hangt af van een nog te nemen juridisch oordeel.", icoon: "?", toon: "let-op" },
    ONBEKEND: { label: "Procedure onbekend", uitleg: "Er ontbreken feiten om de procedure vast te stellen.", icoon: "?", toon: "let-op" },
  };

  const ONTVANKELIJKHEID = {
    JA: { label: "Ontvankelijk", icoon: "✓", toon: "positief" },
    NEE: { label: "Niet-ontvankelijk", icoon: "✕", toon: "negatief" },
    ONZEKER: { label: "Ontvankelijkheid onzeker", icoon: "?", toon: "let-op" },
    NVT: { label: "Niet van toepassing", icoon: "–", toon: "neutraal" },
  };

  const INHOUDELIJK = {
    MATERIELE_BEOORDELING_MOGELIJK: { label: "Materiële beoordeling mogelijk", uitleg: "De formele beoordeling staat inhoudelijke beoordeling niet in de weg.", icoon: "✓", toon: "positief" },
    ALLEEN_INFORMATIEF: { label: "Berekening alleen informatief", uitleg: "Een materiële berekening mag worden gemaakt, maar leidt formeel niet tot vermindering.", icoon: "ℹ", toon: "neutraal" },
    ONZEKER: { label: "Inhoudelijke behandeling onzeker", icoon: "?", toon: "let-op" },
  };

  const VERMINDERING = {
    MOGELIJK: { label: "Vermindering formeel mogelijk", uitleg: "Er is geen formele belemmering; de uitkomst hangt af van de materiële toets.", icoon: "✓", toon: "positief" },
    VERMINDERING_FORMEEL_NIET_MOGELIJK: { label: "Vermindering formeel niet mogelijk", uitleg: "Er bestaat een vastgestelde formele belemmering.", icoon: "✕", toon: "negatief" },
    ONZEKER: { label: "Vermindering onzeker", uitleg: "Nog niet vast te stellen.", icoon: "?", toon: "let-op" },
  };

  // Toegang tot de Wet rechtsherstel box 3 voor 2017-2020. Dezelfde codes als
  // de bestaande hoofdtool (data-relief-access-status), zodat de materiële
  // module ongewijzigd kan blijven.
  const TOEGANG = {
    TOEGANG_RECHTSHERSTEL: { label: "Wel toegang Wet rechtsherstel", icoon: "✓", toon: "positief" },
    GEEN_TOEGANG_RECHTSHERSTEL: { label: "Geen toegang Wet rechtsherstel", icoon: "✕", toon: "negatief" },
    NADER_ONDERZOEK: { label: "Toegang: nader onderzoek", icoon: "?", toon: "let-op" },
  };

  const MARKERING = {
    AANVULLENDE_INFORMATIE_NODIG: { label: "Aanvullende informatie nodig", uitleg: "Feiten ontbreken; er wordt geen eindconclusie getrokken.", icoon: "?", toon: "let-op" },
    JURIDISCHE_CONTROLE_VEREIST: { label: "Juridische controle vereist", uitleg: "De rechtsvraag is onvoldoende zeker voor automatische afhandeling.", icoon: "⚑", toon: "let-op" },
    RECHTSHERSTEL_ONDERZOEK: { label: "Rechtsherstel onderzoeken", uitleg: "Bijzondere box 3-rechtsherstelregels moeten worden nagegaan.", icoon: "⚑", toon: "neutraal" },
    VOORLOPIG_OORDEEL: { label: "Voorlopig oordeel", uitleg: "In deze fase geeft de tool geen definitieve afwijzing, niet-ontvankelijkverklaring of juridische kwalificatie. De behandelaar stelt die vast.", icoon: "◷", toon: "let-op" },
    VAKTECHNISCHE_VALIDATIE: { label: "Vaktechnische validatie vereist", uitleg: "Bijzondere box 3-regel die nog niet vaktechnisch is gevalideerd.", icoon: "⚑", toon: "let-op" },
    URGENT: { label: "Termijn verloopt binnenkort", uitleg: "Een fatale termijn verloopt binnen 60 dagen.", icoon: "!", toon: "negatief" },
  };

  // Voorlopig termijnoordeel van de ontvangstdatum (achtergrondcontrole vijfjaarsgrens).
  const TERMIJN = {
    BINNEN_GRENS: { label: "Ontvangstdatum binnen reguliere vijfjaarsgrens", icoon: "✓", toon: "positief" },
    BUITEN_GRENS: { label: "Ontvangstdatum buiten reguliere vijfjaarsgrens; uitzonderingen onderzoeken", icoon: "!", toon: "negatief" },
    EERDERE_INDIENING: { label: "Eerdere indiening onderzoeken", icoon: "?", toon: "let-op" },
    VERZENDDATUM: { label: "Verzenddatum onderzoeken", icoon: "?", toon: "let-op" },
    DOORZENDING: { label: "Mogelijke doorzendplicht onderzoeken", icoon: "?", toon: "let-op" },
    EERDERE_PROCEDURE: { label: "Eerdere procedure bepalend; vijfjaarsgrens niet de enige toets", icoon: "?", toon: "let-op" },
    UITNODIGING: { label: "Uitnodiging OWR: bijzondere box 3-route onderzoeken", icoon: "?", toon: "let-op" },
    ONTVANGST_ONBEKEND: { label: "Ontvangstdatum onbekend", icoon: "–", toon: "neutraal" },
    ONVOLDOENDE_GEGEVENS: { label: "Onvoldoende gegevens voor termijnbeoordeling", icoon: "–", toon: "neutraal" },
    NVT: { label: "Termijn niet van toepassing", icoon: "–", toon: "neutraal" },
  };

  // Voorlopige kwalificatie na een eerder verzoek (regels/eerdere-procedure.js).
  const EERDER_ROUTE = {
    AANVULLING_VERZOEK: "Mogelijke aanvulling op bestaand verzoek",
    BEZWAAR_TIJDIG: "Mogelijk tijdig bezwaar tegen beschikking",
    BEZWAAR_TE_LAAT: "Bezwaartermijn verstreken; postverzending, verschoonbaarheid en overige uitzonderingen onderzoeken",
    MOGELIJK_BEZWAAR: "Binnen bezwaartermijn beschikking; kwalificatie naar inhoud onderzoeken",
    AANVULLING_BEZWAAR: "Mogelijke aanvulling op bestaand bezwaar",
    GERECHTELIJK: "Samenhang met gerechtelijke procedure onderzoeken",
    BEROEP_MOGELIJK: "Beroepstermijn loopt; mogelijk beroepschrift, doorzending onderzoeken",
    HERHAALD_VERZOEK: "Mogelijk nieuw of herhaald verzoek buiten de vijfjaarsgrens; uitzonderingen onderzoeken",
    ONDERZOEK_TOEGEWEZEN: "Onderzoeken welk aanvullend verzoek of geschil bestaat",
    ONDERZOEK_INGETROKKEN: "Rechtsgevolgen van intrekking en nieuwe rechtsingang onderzoeken",
    UITNODIGING: "Bijzondere box 3-behandelroute onderzoeken (vaktechnische validatie vereist)",
    ONVOLDOENDE: "Geen definitief oordeel; aanvullende dossiercontrole noodzakelijk",
  };

  // Herkomst van elke uitspraak in beslispad en rapport.
  const HERKOMST = {
    FEIT: "Ingevoerd feit",
    VERKLARING: "Verklaring belastingplichtige",
    BEREKEND: "Berekend",
    CONCLUSIE: "Juridische conclusie",
    AANNAME: "Aanname (te verifiëren)",
    NIET_GEVRAAGD: "Niet gevraagd (snelle route)",
  };

  FB.uitkomsten = { PROCEDURE, ONTVANKELIJKHEID, INHOUDELIJK, VERMINDERING, TOEGANG, MARKERING, TERMIJN, EERDER_ROUTE, HERKOMST };
})(window.FB = window.FB || {});
