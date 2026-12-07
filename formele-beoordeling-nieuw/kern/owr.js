"use strict";

// Afzonderlijke OWR-beoordeling. Vier vragen die bewust niet tot één ja/nee
// worden samengevoegd:
//   A. Mag een OWR worden ingediend?
//   B. In welke procedure wordt de OWR betrokken?
//   C. Kan de aanslag op basis daarvan worden verminderd?
//   D. Welke aanvullende formele voorwaarden gelden?
// Vraag A is per blok van jaren geregeld (registreerBlok → owrMagIndienen).

(function (FB) {
  const PROCEDURE_ROUTE = {
    AANSLAGREGELING: "In de aanslagregeling: het werkelijk rendement wordt betrokken bij het vaststellen van de (definitieve) aanslag.",
    BEZWAAR_MOGELIJK: "Via bezwaar, zolang de bezwaartermijn loopt; daarna via een verzoek om ambtshalve vermindering.",
    BEZWAAR_IN_BEHANDELING: "In de lopende bezwaarprocedure (heroverweging, art. 7:11 Awb).",
    BEROEP_MOGELIJK: "Via beroep bij de rechtbank, zolang de beroepstermijn loopt.",
    BEROEP_IN_BEHANDELING: "In de gerechtelijke procedure; niet als zelfstandig verzoek naast die procedure.",
    BEZWAAR_BESCHIKKING: "In (een bezwaar tegen) de beschikking op het eerdere verzoek om ambtshalve vermindering; de kwalificatie is voorlopig.",
    AMBTSHALVE_BEOORDELING: "Als verzoek om ambtshalve vermindering (art. 9.6 Wet IB 2001), af te doen bij voor bezwaar vatbare beschikking.",
    GEEN_OPEN_PROCEDURE: "Geen: er ligt geen verzoek en de aanslag staat vast.",
    ONZEKER: "Nog niet vast te stellen: hangt af van een juridisch oordeel (zie markeringen).",
    ONBEKEND: "Nog niet vast te stellen: er ontbreken feiten.",
  };

  function beoordeel(ctx, r) {
    const { a, blok, jaar } = ctx;
    if (!blok) return null;
    const A = blok.owrMagIndienen(ctx, r);
    const B = { tekst: PROCEDURE_ROUTE[r.assen.procedure] || PROCEDURE_ROUTE.ONBEKEND };
    const C = {
      antwoord: { MOGELIJK: "ja, formeel", VERMINDERING_FORMEEL_NIET_MOGELIJK: "nee", ONZEKER: "onzeker" }[r.assen.vermindering],
      tekst: FB.uitkomsten.VERMINDERING[r.assen.vermindering]?.uitleg || "",
    };
    if (r.assen.vermindering === "MOGELIJK") C.tekst += " Of er daadwerkelijk wordt verminderd, volgt uit de materiële toets (werkelijk rendement lager dan het forfaitaire rendement, art. 5.25 Wet IB 2001 / art. 6a Wet rechtsherstel box 3).";

    const voorwaarden = [];
    if (blok.formulierVerplicht(jaar)) {
      voorwaarden.push({ tekst: "Het werkelijk rendement moet met het door de inspecteur vastgestelde formulier worden aangetoond (art. 5.25 lid 6 Wet IB 2001; art. 6a lid 5 Wet rechtsherstel box 3).", bron: "wib-5.25" });
      voorwaarden.push({ tekst: "Nadere stukken kunnen tot zes weken na verzending van het formulier worden ingediend (art. 5.25 lid 7).", bron: "wib-5.25" });
    } else {
      voorwaarden.push({ tekst: "Voor dit jaar wordt het werkelijk rendement via de aangifte uitgevraagd; dan gelden lid 6 en 7 van art. 5.25 niet (lid 8).", bron: "wib-5.25" });
    }
    if (a.motivering?.einde) {
      voorwaarden.push({ tekst: `Motiveringsbrief van ${FB.datum.formatteer(a.motivering.datum)}: motivering binnen twaalf weken, tot en met ${FB.datum.formatteer(a.motivering.einde)} (uitvoeringspraktijk).`, bron: "owr-termijnen-secundair" });
    }
    if (jaar <= 2020) {
      voorwaarden.push({ tekst: "Voor 2017–2020 geldt geen generaal uitstel; uitstel moet per bezwaar of verzoek schriftelijk en gemotiveerd worden gevraagd.", bron: "owr-termijnen-secundair" });
    } else if (jaar <= 2024) {
      voorwaarden.push({ tekst: "Generaal uitstel voor indiening na een motiveringsbrief liep tot 1 oktober 2026, alleen bij een fiscaal dienstverlener of rechtsbijstandverlener.", bron: "owr-termijnen-secundair" });
    }
    if (FB.feiten.keuze(ctx.f, "partner") === "ja") {
      voorwaarden.push({ tekst: "Fiscale partners vullen elk afzonderlijk een opgaaf in.", bron: "bd-faq-owr" });
    }
    if (a.aanslag !== "definitief" && jaar >= 2021) {
      voorwaarden.push({ tekst: "Belastingrente: volgens de uitvoeringspraktijk alleen als de opgaaf vóór de dagtekening van de definitieve aanslag is ontvangen.", bron: "belastingrente-owr" });
    }

    return {
      ontvangen: a.stuk === "owr",
      A,
      B,
      C,
      D: { voorwaarden },
    };
  }

  // Vraag A voor 2021 en later: iedere belastingplichtige mag tegenbewijs
  // leveren; bezwaar is niet vereist (Belastingdienst-FAQ). Na de aanslag loopt
  // het via bezwaar of, bij een onherroepelijke aanslag, via een verzoek om
  // ambtshalve vermindering binnen vijf jaar.
  function standaardMagIndienen({ a }, r, { viaAangifte = false, bronNietGeverifieerd = false } = {}) {
    const fmt = FB.datum.formatteer;
    const vorm = viaAangifte ? "het werkelijk rendement (via de aangifte, geen apart formulier)" : "een OWR (formulier)";
    const bronnen = viaAangifte ? ["wib-5.25", "bd-faq-owr"] : ["bd-faq-owr", "wib-5.25"];
    const voetnoot = bronNietGeverifieerd ? " (Route voor dit jaar niet geverifieerd.)" : "";
    if (r.assen.procedure === "AANSLAGREGELING") {
      return { antwoord: "ja", tekst: `Ja: ${vorm} in de aanslagregeling. Bezwaar is niet vereist.${voetnoot}`, bronnen };
    }
    if (a.onherroepelijkNu === "ja") {
      if (a.av?.doorEerdereProcedure) return { antwoord: "onzeker", tekst: "Hangt af van de eerdere procedure over dit jaar (zie het beslispad); de kwalificatie is voorlopig.", bronnen: ["wib-9.6"] };
      if (a.av?.tijdig === true) return { antwoord: "ja", tekst: `Ja: ${vorm}, aangemerkt als verzoek om ambtshalve vermindering, binnen de vijfjaarstermijn (tot en met ${fmt(a.av.einde)}).${voetnoot}`, bronnen: [...bronnen, "wib-9.6"] };
      if (a.av?.tijdig === false || (a.av?.verstreken && !a.av.heeftVerzoek)) return { antwoord: "nee", tekst: `Nee: de vijfjaarstermijn voor ambtshalve vermindering eindigde op ${fmt(a.av.einde)}.`, bronnen: ["wib-9.6", "mvt-36706-3.2"] };
      if (a.av && !a.av.heeftVerzoek) return { antwoord: "ja", tekst: `Ja, als verzoek om ambtshalve vermindering, uiterlijk ${fmt(a.av.einde)}.${voetnoot}`, bronnen: [...bronnen, "wib-9.6"] };
      return { antwoord: "onzeker", tekst: "Hangt af van de ontvangstdatum van het verzoek." };
    }
    if (["BEZWAAR_MOGELIJK", "BEZWAAR_IN_BEHANDELING", "BEZWAAR_BESCHIKKING", "BEROEP_MOGELIJK", "BEROEP_IN_BEHANDELING"].includes(r.assen.procedure)) {
      return { antwoord: "ja", tekst: `Ja: ${vorm} binnen de lopende procedure.${voetnoot}`, bronnen };
    }
    if (r.assen.procedure === "ONZEKER" && r.assen.vermindering === "MOGELIJK") {
      return { antwoord: "ja", tekst: `Ja: ${vorm} in het bezwaar (als de termijnoverschrijding verschoonbaar is) of anders bij het verzoek om ambtshalve vermindering. De route hangt af van het oordeel over de verschoonbaarheid.${voetnoot}`, bronnen: [...bronnen, "awb-6:11"] };
    }
    return { antwoord: "onzeker", tekst: "Nog niet vast te stellen; zie de ontbrekende gegevens." };
  }

  FB.owr = { beoordeel, standaardMagIndienen, PROCEDURE_ROUTE };
})(window.FB = window.FB || {});
