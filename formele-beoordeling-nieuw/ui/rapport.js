"use strict";

// Formeel beoordelingsrapport (intern werkdocument, afdrukbaar).
// Elke uitspraak krijgt een herkomstlabel: ingevoerd feit, verklaring
// belastingplichtige, berekend, juridische conclusie of aanname.

(function (FB) {
  const D = FB.datum;
  const U = FB.uitkomsten;
  const fmt = D.formatteer;

  function esc(waarde) {
    return String(waarde ?? "").replace(/[&<>"']/g, (teken) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[teken]);
  }

  const tag = (herkomst) => `<span class="tag ${herkomst}">${esc(U.HERKOMST[herkomst])}</span>`;
  const rij = (label, waarde, herkomst) => `<tr><th>${esc(label)}</th><td>${herkomst ? tag(herkomst) : ""}${waarde}</td></tr>`;
  const lijst = (items, leeg = "Geen.") => (items.length ? `<ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>` : `<p>${esc(leeg)}</p>`);
  const keuzeTekst = (f, id, labels = {}) => {
    const waarde = FB.feiten.keuze(f, id);
    return esc(labels[waarde] || { ja: "ja", nee: "nee", onbekend: "onbekend" }[waarde] || waarde);
  };

  function stappenVan(r, ids) {
    return r.pad.filter((stap) => ids.some((id) => stap.regel.startsWith(id))).map((stap) => `${tag(stap.herkomst)}${esc(stap.tekst)} <small>(${esc(stap.regel)})</small>`);
  }

  function gebruikteBronnen(r) {
    const ids = new Set();
    for (const { regel } of r.toegepast) regel.bronverwijzingen.forEach((id) => ids.add(id));
    return [...ids].map((id) => FB.bronnen.bron(id));
  }

  function bouw(r) {
    const { feiten: f, afgeleid: a, config } = r;
    const o = a.onherroepelijk || {};
    const delen = [];

    delen.push(`<h1>Formele beoordeling box 3 — ${esc(r.jaar || "jaar onbekend")}</h1>`);
    delen.push(`<p>Intern werkdocument. ${r.definitief ? "" : "<strong>Geen eindconclusie: zie onderdeel 11.</strong>"}</p>`);

    // 1. Dossiergegevens
    delen.push("<h2>1. Dossiergegevens</h2><table>"
      + rij("Casus", esc(f.kenmerk || "—"), "FEIT")
      + rij("Beoordelingsdatum", esc(fmt(r.peildatum)), "FEIT")
      + rij("Regelset", esc(r.regelsetVersie), "BEREKEND")
      + rij("Belastingplicht", keuzeTekst(f, "belastingplicht") + (f.woonland ? ` (${esc(f.woonland)})` : ""), "FEIT")
      + rij("Fiscale partner", keuzeTekst(f, "partner"), "FEIT")
      + "</table>");

    // 2. Belastingjaar
    delen.push("<h2>2. Belastingjaar</h2><table>"
      + rij("Belastingjaar", esc(r.jaar || "onbekend"), "FEIT")
      + (config ? rij("Materieel stelsel", esc(config.materieelStelsel), "CONCLUSIE") + rij("Route tegenbewijs", esc(config.tegenbewijsRoute), "CONCLUSIE") : "")
      + "</table>"
      + (config?.bijzonderheden?.length ? lijst(config.bijzonderheden.map(esc)) : ""));

    // 3. Aanslagdata
    const onherroepelijkTekst = o.status === "datum" ? `ja, sinds ${fmt(o.vanaf)}` : o.status === "lopend" ? "nee" : o.status === "nvt" ? "n.v.t." : "onbekend";
    delen.push("<h2>3. Relevante aanslagdata</h2><table>"
      + rij("Aanslagstatus", keuzeTekst(f, "aanslag", { "geen-aangifte": a.ambtshalveAanslag ? "geen aangifte; ambtshalve vastgestelde aanslag" : "nog geen aangifte ingediend", aangifte: "aangifte ingediend, nog geen aanslag", geen: "nog geen aanslag", voorlopig: "alleen voorlopige aanslag", definitief: "definitieve aanslag", navordering: "navorderingsaanslag opgelegd", verminderd: "aanslag reeds verminderd" }), "FEIT")
      + (a.definitief ? rij("Dagtekening", esc(fmt(a.dagtekening)), "FEIT") : "")
      + (a.termijnStartBron === "uitreiking" ? rij("Uitreiking", esc(fmt(a.termijnStart)), "FEIT") : "")
      + (a.bezwaarTermijn ? rij("Einde bezwaartermijn", esc(fmt(a.bezwaarTermijn.einde)) + (a.bezwaarTermijn.verschoven ? ` (${esc(a.bezwaarTermijn.reden)})` : ""), "BEREKEND") : "")
      + (a.definitief ? rij("Onherroepelijk", esc(onherroepelijkTekst) + (o.bron === "handmatig" ? ` — handmatig: ${esc(o.motivering)}` : ""), o.bron === "handmatig" ? "FEIT" : "BEREKEND") : "")
      + (a.kerst !== "nvt" ? rij("Stand op 24-12-2021", esc({ ja: "onherroepelijk", nee: "niet onherroepelijk", onbekend: "onbekend" }[a.kerst]), "BEREKEND") : "")
      + (a.av ? rij("Vijfjaarstermijn ambtshalve vermindering", `t/m ${esc(fmt(a.av.einde))}`, "BEREKEND") : "")
      + "</table>");
    // 3a. Besluiten per jaar met afzonderlijke termijnsignalering (vraag 3)
    const besluiten = (a.besluiten || []).map((b) => rij(
      `${b.label}${b.kenmerk ? ` (${b.kenmerk})` : ""}`,
      `dagtekening ${esc(fmt(b.dagtekening))}${b.bekendmaking ? `, bekendgemaakt ${esc(fmt(b.bekendmaking))}` : ""}${b.termijn?.einde ? `; ${b.termijn.soort === "beroep" ? "beroepstermijn" : "bezwaartermijn"} ${esc(fmt(b.termijn.aanvang))} t/m ${esc(fmt(b.termijn.einde))}${b.termijn.verschoven ? " (Algemene termijnenwet)" : ""}` : ""}<br>${esc(b.signaal.tekst)} (${esc(b.signaal.regel)}, voorlopig)`,
      "BEREKEND"));
    if (besluiten.length) delen.push(`<h3>Besluiten en termijnsignalering</h3><table>${besluiten.join("")}</table>`);

    // 4. Procedureverloop
    const proc = [];
    if (a.definitief) {
      proc.push(rij("Bezwaar (eerder)", keuzeTekst(f, "bezwaar") + (a.bezwaar.gemeld === "ja" ? `, ontvangen ${esc(fmt(a.bezwaar.ontvangst))}` : ""), "FEIT"));
      if (FB.feiten.keuze(f, "bijzondereOmstandigheden") === "ja") proc.push(rij("Beroep op bijzondere omstandigheden", "ja", "VERKLARING"));
      if (f.bezwaarAfloop) proc.push(rij("Stand bezwaar", keuzeTekst(f, "bezwaarAfloop", { loopt: "loopt", uitspraak: `uitspraak ${fmt(f.uitspraakDatum)}`, ingetrokken: `ingetrokken ${fmt(f.intrekkingDatum)}` }), "FEIT"));
      if (f.beroep) proc.push(rij("Beroep", keuzeTekst(f, "beroep") + (f.beroepStatus ? `, ${keuzeTekst(f, "beroepStatus", { loopt: "loopt", afgerond: `afgerond ${fmt(f.beroepAfgerondDatum)}` })}` : ""), "FEIT"));
    }
    const d = a.document;
    if (d?.aanwezig) {
      proc.push(rij("Ontvangen document", `${esc(d.label)}, ontvangen ${esc(fmt(d.ontvangst))}${d.kanaalLabel ? ` (${esc(d.kanaalLabel)})` : ""}`, "FEIT"));
      if (d.verzendDatum) proc.push(rij("Verzenddatum", `${esc(fmt(d.verzendDatum))}${d.verzendAantoonbaar === "nee" ? " (niet aantoonbaar)" : d.verzendAantoonbaar === "ja" ? " (aantoonbaar)" : ""}`, "FEIT"));
      if (d.elders === "ja") proc.push(rij("Eerder elders ingediend", d.eldersDatum ? `ja, ontvangen ${esc(fmt(d.eldersDatum))}` : "ja", "FEIT"));
      if (d.aanvulling === "ja") proc.push(rij("Aanvulling op eerdere procedure", "ja", "FEIT"));
      const t = a.termijnoordeel;
      if (t && t.code !== "NVT") proc.push(rij("Voorlopig termijnoordeel", [t.code, ...t.extra].map((code) => esc(FB.uitkomsten.TERMIJN[code].label)).join("; ") + (t.grens ? ` (grens ${esc(fmt(t.grens))})` : ""), "BEREKEND"));
    } else {
      proc.push(rij("Ontvangen document", d?.soort ? "geen" : "onbekend", "FEIT"));
    }
    const e = a.eerder;
    if (e?.vraag && e.gemeld !== "nvt") {
      const STATUS = { behandeling: "nog in behandeling", toegewezen: "volledig toegewezen", deels: "gedeeltelijk toegewezen", afgewezen: "afgewezen", ingetrokken: "ingetrokken", onbekend: "status onbekend" };
      proc.push(rij("Eerder verzoek om ambtshalve vermindering", e.gemeld === "ja" ? `ja, ontvangen ${esc(fmt(e.datum))}${e.tijdig === true ? " (binnen de vijfjaarsgrens)" : e.tijdig === false ? " (na de vijfjaarsgrens)" : ""}; ${esc(STATUS[e.status] || "")}` : e.gemeld === "nee" ? "nee" : "onbekend", "FEIT"));
      const b = e.beschikking;
      if (b) {
        proc.push(rij("Beschikking op eerder verzoek", `dagtekening ${esc(fmt(b.dagtekening))}${b.startBron === "bekendmaking" ? `, bekendgemaakt ${esc(fmt(b.start))}` : ""}`, "FEIT"));
        if (b.termijn) proc.push(rij("Einde bezwaartermijn beschikking", `${esc(fmt(b.termijn.einde))}${b.termijn.verschoven ? " (Algemene termijnenwet)" : ""}`, "BEREKEND"));
        proc.push(rij("Bezwaar tegen beschikking", keuzeTekst(f, "beschikkingBezwaar", { nee: "nee", loopt: "loopt", uitspraak: `uitspraak ${fmt(e.uitspraak)}` }) + (e.beroepTermijn ? `; beroepstermijn t/m ${esc(fmt(e.beroepTermijn.einde))}, ${keuzeTekst(f, "beschikkingBeroep", { loopt: "gerechtelijke procedure loopt", afgerond: "gerechtelijke procedure afgerond", nee: "geen beroep" })}` : ""), "FEIT"));
      }
      if (e.context && e.doel !== "nvt") proc.push(rij("Bedoeling nieuw document", keuzeTekst(f, "nieuwDoel", { "aanvullen-verzoek": "aanvullen lopend verzoek", beschikking: "opkomen tegen beschikking", "aanvullen-bezwaar": "aanvullen lopend bezwaar", "aanvullen-rechter": "aanvullen gerechtelijke procedure", opnieuw: "opnieuw verzoeken", uitnodiging: "reactie op uitnodiging", anders: "anders" }), "VERKLARING"));
      if (e.uitnodiging?.gemeld === "ja") proc.push(rij("Uitnodiging werkelijk rendement", `brief ${esc(fmt(e.uitnodiging.datum))}, reactie uiterlijk ${esc(fmt(e.uitnodiging.reactieEinde))}`, "FEIT"));
      if (e.route) proc.push(rij("Voorlopige kwalificatie", esc(U.EERDER_ROUTE[e.route]), "CONCLUSIE"));
    }
    delen.push(`<h2>4. Procedureverloop</h2><table>${proc.join("")}</table>`);

    // 5. Ontvankelijkheid
    const ontv = stappenVan(r, ["ALG-011", "ALG-012", "ALG-013", "ALG-014", "ALG-016"]);
    ontv.push(`${tag("CONCLUSIE")}${esc(U.ONTVANKELIJKHEID[r.assen.ontvankelijkheid]?.label)}`);
    delen.push(`<h2>5. Ontvankelijkheidsbeoordeling</h2>${lijst(ontv)}`);

    // 6. Wetgeving
    const grondslag = new Set();
    for (const { regel } of r.toegepast) regel.juridische_grondslag.forEach((item) => grondslag.add(item));
    delen.push(`<h2>6. Toepasselijke wetgeving</h2>${lijst([...grondslag].map(esc))}`);

    // 7. Jurisprudentie
    const bronnen = gebruikteBronnen(r);
    delen.push(`<h2>7. Relevante jurisprudentie</h2>${lijst(bronnen.filter((b) => b.soort === "rechtspraak").map((b) => `${esc(b.titel)}${b.status === FB.bronnen.NIET_GEVERIFIEERD ? " <em>(bron niet geverifieerd)</em>" : ""}`))}`);

    // 8. Ambtshalve vermindering
    const av = stappenVan(r, ["ALG-03", "F17-001", "F17-005", "F21-002", "F21-003", "F23-003"]);
    if (a.av?.verzoek) av.unshift(`${tag("BEREKEND")}Verzoek: ${esc(a.av.verzoek.bron)}, ${esc(fmt(a.av.verzoek.datum))}; termijn t/m ${esc(fmt(a.av.einde))}.`);
    delen.push(`<h2>8. Beoordeling ambtshalve vermindering</h2>${lijst(av, "Niet aan de orde.")}`);

    // 9. OWR
    if (r.owr) {
      delen.push("<h2>9. Beoordeling OWR</h2><table>"
        + rij("A. Mag een OWR worden ingediend?", `${esc(r.owr.A.antwoord)} — ${esc(r.owr.A.tekst)}`, "CONCLUSIE")
        + rij("B. In welke procedure?", esc(r.owr.B.tekst), "CONCLUSIE")
        + rij("C. Vermindering op basis van de OWR?", `${esc(r.owr.C.antwoord)} — ${esc(r.owr.C.tekst)}`, "CONCLUSIE")
        + rij("D. Aanvullende formele voorwaarden", lijst(r.owr.D.voorwaarden.map((v) => esc(v.tekst))), "CONCLUSIE")
        + "</table>");
    }

    // 10. Conclusie
    delen.push("<h2>10. Formeelrechtelijke conclusie</h2><table>"
      + rij("Procedurestatus", esc(U.PROCEDURE[r.assen.procedure]?.label), "CONCLUSIE")
      + rij("Ontvankelijkheid", esc(U.ONTVANKELIJKHEID[r.assen.ontvankelijkheid]?.label), "CONCLUSIE")
      + rij("Inhoudelijke behandeling", esc(U.INHOUDELIJK[r.assen.inhoudelijk]?.label), "CONCLUSIE")
      + rij("Vermindering", esc(U.VERMINDERING[r.assen.vermindering]?.label), "CONCLUSIE")
      + (r.assen.toegang ? rij("Toegang Wet rechtsherstel", esc(U.TOEGANG[r.assen.toegang]?.label), "CONCLUSIE") : "")
      + rij("Samenvatting", esc(r.conclusie), "CONCLUSIE")
      + "</table>");

    // 11. Onzekerheden
    const onzeker = [
      ...r.markeringen.filter((m) => m !== "URGENT").map((m) => `${tag("CONCLUSIE")}${esc(U.MARKERING[m]?.label)}`),
      ...r.ontbreekt.map((item) => `Ontbreekt: ${esc(item.label)}`),
      ...r.fouten.map((fout) => `Invoerfout: ${esc(fout.melding)}`),
      ...r.aannames.map((item) => `${tag("AANNAME")}${esc(item.tekst)}`),
      // Snelle route: vragen die niet zijn gesteld omdat het antwoord de uitkomst niet kan wijzigen.
      // De aanname bij een niet gevraagde latere bekendmaking staat al hierboven (afleiding).
      ...(r.overgeslagen || []).map((item) => `${tag("NIET_GEVRAAGD")}${esc(item.vraag)} ${esc(item.reden)}`),
      ...r.signalen.filter((s) => s.niveau !== "info").map((s) => esc(s.tekst)),
      ...bronnen.filter((b) => b.status === FB.bronnen.NIET_GEVERIFIEERD).map((b) => `Bron niet geverifieerd: ${esc(b.titel)}`),
    ];
    delen.push(`<h2>11. Onzekerheden en nog te verifiëren aannames</h2>${lijst(onzeker)}`);

    // 12. Vervolgacties
    delen.push(`<h2>12. Vervolgacties</h2>${lijst(r.acties.map((actie) => `${esc(actie.tekst)} <small>(${esc(actie.regel)})</small>`))}`);

    // Bijlage: beslispad
    delen.push(`<h2>Bijlage — beslispad</h2><ol>${r.pad.map((stap) => `<li>${tag(stap.herkomst)}${esc(stap.tekst)} <small>(${esc(stap.regel)})</small></li>`).join("")}</ol>`);
    delen.push(`<p class="voorbehoud">Beslisondersteunend instrument; geen juridische zekerheid. Regelset ${esc(r.regelsetVersie)}, beoordeeld op ${esc(fmt(r.peildatum))}, aangemaakt ${esc(new Date(r.berekendOp).toLocaleString("nl-NL"))}.</p>`);
    return `<div class="fb-rapport">${delen.join("")}</div>`;
  }

  FB.rapport = { bouw, esc };
})(window.FB = window.FB || {});
