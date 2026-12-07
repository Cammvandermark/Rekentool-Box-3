"use strict";

// Scherm van de formele beoordeling (testpagina formele-beoordeling.html).
// Alle juridische logica zit in kern/ en regels/; dit bestand toont alleen.

(function (FB) {
  const D = FB.datum;
  const U = FB.uitkomsten;
  const esc = FB.rapport.esc;
  const fmt = D.formatteer;
  const SLEUTEL = "box3-formeel-v2";
  const SLEUTEL_VASTGELEGD = "box3-formeel-v2-vastgelegd";
  const $ = (selector) => document.querySelector(selector);

  let feiten = {};
  let geopend = null;
  // Besluitenregister: welk besluit wordt bewerkt ('nieuw' of een id) en de conceptwaarden.
  let besluitStaat = { bewerk: null, concept: null };
  let vorigeVolgende = null;
  // Snelle route (stap 1): schermkeuzes, geen feiten. `alle` zet de snelle route uit;
  // `open` bevat overgeslagen vragen die de behandelaar toch wil invullen.
  const snelle = { alle: false, open: new Set() };

  // ── Opslag ──────────────────────────────────────────────────────────────
  function laad() {
    try {
      const opgeslagen = JSON.parse(localStorage.getItem(SLEUTEL) || "{}");
      feiten = opgeslagen && typeof opgeslagen === "object" && !Array.isArray(opgeslagen) ? opgeslagen : {};
    } catch {
      feiten = {};
    }
    // De beoordelingsdatum is altijd vandaag; alleen een geopende vastgelegde
    // beoordeling gebruikt (tijdelijk) haar eigen datum.
    delete feiten.peildatum;
  }
  function bewaar() {
    try {
      localStorage.setItem(SLEUTEL, JSON.stringify(feiten));
    } catch {
      // Opslag niet beschikbaar: de invoer geldt tot herladen.
    }
  }
  function vastgelegd() {
    try {
      const lijst = JSON.parse(localStorage.getItem(SLEUTEL_VASTGELEGD) || "[]");
      return Array.isArray(lijst) ? lijst : [];
    } catch {
      return [];
    }
  }
  function bewaarVastgelegd(lijst) {
    try {
      localStorage.setItem(SLEUTEL_VASTGELEGD, JSON.stringify(lijst));
    } catch {
      window.alert("Vastleggen is niet gelukt: de browseropslag is niet beschikbaar.");
    }
  }

  // ── Bouwstenen ─────────────────────────────────────────────────────────
  function status(tabel, code, klasse) {
    const item = tabel[code];
    if (!item) return "";
    return `<span class="fb-status ${klasse || item.toon}" title="${esc(item.uitleg || "")}"><span class="icoon" aria-hidden="true">${item.icoon}</span>${esc(item.label)}</span>`;
  }
  // Compacte statusregel van de achtergrondcontrole op de vijfjaarsgrens.
  function termijnRegel(t) {
    if (!t) return "";
    const delen = [status(U.TERMIJN, t.code), ...t.extra.map((code) => status(U.TERMIJN, code))];
    if (t.urgent !== null) delen.push(`<span class="fb-status negatief"><span class="icoon" aria-hidden="true">!</span>Grens over ${t.urgent} dagen</span>`);
    const grens = t.grens && t.code !== "NVT" ? `<span class="fb-termijn-grens">grens ${esc(fmt(t.grens))}</span>` : "";
    return `<div class="fb-termijn" aria-live="polite">${delen.join("")}${grens}</div>`;
  }
  const blok = (titel, inhoud) => `<div class="fb-blok"><h3>${esc(titel)}</h3>${inhoud}</div>`;
  const ul = (items, leeg = "Geen.") => (items.length ? `<ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>` : `<p class="fb-leeg">${esc(leeg)}</p>`);

  // ── Vragen ─────────────────────────────────────────────────────────────
  function invoer(vraag, waarde, na = "") {
    const id = vraag.id;
    if (vraag.type === "keuze") {
      const opties = vraag.geenOnbekend ? vraag.opties.filter((optie) => optie.waarde !== "?") : vraag.opties;
      return `<div class="choice-list" role="radiogroup" aria-labelledby="lbl-${id}">${opties.map((optie) => `<label class="choice"><input type="radio" name="${id}" value="${esc(optie.waarde)}"${String(waarde) === optie.waarde ? " checked" : ""}> ${esc(optie.label)}</label>`).join("")}</div>`;
    }
    if (vraag.type === "datum") {
      if (waarde === "?" && !vraag.geenOnbekend) {
        return `<div class="fb-datumrij"><span class="fb-onbekend-label">? Onbekend</span><button type="button" class="secondary-button fb-klein" data-wis="${id}">Datum invullen</button></div>`;
      }
      const knoppen = vraag.optioneel
        ? (waarde ? `<button type="button" class="secondary-button fb-klein" data-wis="${id}">Wissen</button>` : "")
        : vraag.geenOnbekend ? "" : `<button type="button" class="secondary-button fb-klein" data-onbekend="${id}">Onbekend</button>`;
      return `<div class="fb-datumrij"><input type="date" id="in-${id}" name="${id}" value="${esc(D.isDatum(waarde) ? waarde : "")}" aria-labelledby="lbl-${id}" min="2010-01-01" max="2040-12-31">${knoppen}${na ? `<span class="fb-na fb-na-inline">${esc(na)}</span>` : ""}</div>`;
    }
    return `<input type="text" id="in-${id}" name="${id}" value="${esc(waarde || "")}" aria-labelledby="lbl-${id}" autocomplete="off">`;
  }

  // Voor het rapport: welke vragen de snelle route niet heeft gesteld en waarom.
  function beschrijfOvergeslagen(lijst, schoon, a) {
    return lijst.map((vraag) => ({ id: vraag.id, vraag: FB.vragen.tekstVan(vraag, schoon, a), reden: FB.vragen.SNELLE_REDEN[vraag.uitstelbaar] }));
  }

  function renderVragen(schoon, r) {
    const a = r.afgeleid;
    const { lijst, volgende, compleet, overgeslagen } = FB.vragen.zichtbareVragen(schoon, a, snelle);
    r.overgeslagen = beschrijfOvergeslagen(overgeslagen, schoon, a);
    const ontbreekt = new Set(r.ontbreekt.map((item) => item.id));
    const fouten = new Map(r.fouten.map((fout) => [fout.id, fout.melding]));
    const html = [`<label class="fb-snelle-schakel"><input type="checkbox" data-alle-vragen${snelle.alle ? " checked" : ""}> Alle vragen tonen <small>(snelle route uit: ook vragen die de uitkomst niet kunnen wijzigen)</small></label>`];
    let groep = null;
    for (const { vraag: definitie, beantwoord, uitgesteld, overgeslagen: niet } of lijst) {
      // Vraagtekst en keuzes kunnen afhangen van eerdere antwoorden (bijv. de besluiten).
      const vraag = { ...definitie, vraag: FB.vragen.tekstVan(definitie, schoon, a), opties: FB.vragen.optiesVan(definitie, schoon, a) };
      if (vraag.groep !== groep) {
        groep = vraag.groep;
        if (!["Dossier", "Aanslag", "Ontvangen stuk"].includes(groep)) html.push(`<h3 class="fb-groep">${esc(groep)}</h3>`);
      }
      if (uitgesteld) {
        html.push(`<div class="fb-vraag fb-uitgesteld" data-vraag="${vraag.id}"><span>${esc(vraag.vraag)}</span><small>Wordt alleen gevraagd als de uitkomst ervan afhangt.</small></div>`);
        continue;
      }
      if (niet) {
        html.push(`<div class="fb-vraag fb-overgeslagen" data-vraag="${vraag.id}"><div class="fb-vraag-kop"><span>${esc(vraag.vraag)}</span><span class="fb-niet-nodig">Niet nodig voor de uitkomst</span></div>`
          + `<p class="fb-hulp">${esc(FB.vragen.SNELLE_REDEN[definitie.uitstelbaar])}</p>`
          + `<button type="button" class="secondary-button fb-klein" data-toch="${vraag.id}">Toch invullen</button></div>`);
        continue;
      }
      const klassen = ["fb-vraag"];
      if (definitie === volgende) klassen.push("fb-volgende");
      if (ontbreekt.has(vraag.id)) klassen.push("fb-ontbreekt");
      if (fouten.has(vraag.id)) klassen.push("fb-fout");
      const na = beantwoord && vraag.na ? vraag.na(a) : "";
      const hulp = (typeof vraag.hulp === "function" ? vraag.hulp(schoon, a) : vraag.hulp) || "";
      if (vraag.weergave === "lijst") {
        // Keuzelijst direct achter de vraag (uitklapbaar), in plaats van losse knoppen.
        const waarde = String(feiten[vraag.id] ?? "");
        const opties = `<option value=""${waarde ? "" : " selected"} disabled>${esc(vraag.plaatshouder || "Kies…")}</option>`
          + vraag.opties.map((optie) => `<option value="${esc(optie.waarde)}"${waarde === optie.waarde ? " selected" : ""}>${esc(optie.label)}</option>`).join("");
        html.push(`<div class="${klassen.join(" ")} fb-vraag-lijst" data-vraag="${vraag.id}">`
          + `<label class="fb-vraag-kop" for="in-${vraag.id}"><span id="lbl-${vraag.id}">${esc(vraag.vraag)}</span>`
          + `<select id="in-${vraag.id}" name="${vraag.id}">${opties}</select></label>`
          + (fouten.has(vraag.id) ? `<p class="fb-melding fout" role="alert">✕ ${esc(fouten.get(vraag.id))}</p>` : "")
          + "</div>");
        continue;
      }
      html.push(`<div class="${klassen.join(" ")}" data-vraag="${vraag.id}">`
        + `<div class="fb-vraag-kop"><span id="lbl-${vraag.id}">${esc(vraag.vraag)}</span>${vraag.optioneel ? '<span class="fb-optioneel">optioneel</span>' : ""}</div>`
        + (hulp ? `<p class="fb-hulp">${esc(hulp)}</p>` : "")
        + invoer(vraag, feiten[vraag.id], vraag.type === "datum" ? na : "")
        + (na && vraag.type !== "datum" ? `<p class="fb-na">${esc(na)}</p>` : "")
        + (vraag.id === "stukOntvangst" && beantwoord ? termijnRegel(a.termijnoordeel) : "")
        + (fouten.has(vraag.id) ? `<p class="fb-melding fout" role="alert">✕ ${esc(fouten.get(vraag.id))}</p>` : "")
        + (ontbreekt.has(vraag.id) && beantwoord ? '<p class="fb-melding ontbreekt">? Onbekend — nodig voor een eindconclusie.</p>' : "")
        + "</div>");
    }
    html.push(`<p class="fb-voortgang">${compleet ? "✓ Alle verplichte vragen zijn beantwoord. Optionele bijzonderheden kunt u hierboven aanvullen." : "Beantwoord de gemarkeerde vraag om verder te gaan."}</p>`);
    $("#fb-vragenlijst").innerHTML = html.join("");
    return volgende;
  }

  // ── Dossieroverzicht ───────────────────────────────────────────────────
  function renderDossier(r) {
    const a = r.afgeleid;
    const o = a.onherroepelijk;
    const rijen = [];
    const rij = (label, waarde, klein = "") => rijen.push(`<dt>${esc(label)}</dt><dd>${esc(waarde)}${klein ? `<small>${esc(klein)}</small>` : ""}</dd>`);
    rij("Belastingjaar", r.jaar || "—");
    rij("Aanslag", { "geen-aangifte": a.ambtshalveAanslag ? "ambtshalve vastgesteld" : "nog geen aangifte", aangifte: "aangifte ingediend, nog geen aanslag", geen: "nog geen", voorlopig: "voorlopig", definitief: "definitief", navordering: "navorderingsaanslag", verminderd: "verminderd", onbekend: "onbekend" }[a.aanslagStatus]);
    const telt = (a.besluiten || []).filter((b) => b.telt);
    if (telt.length > 1) rij("Besluiten", `${telt.length} geregistreerd`, "zie Aanslaggegevens en termijnen");
    if (a.definitief) {
      rij("Dagtekening", fmt(a.dagtekening));
      if (a.bezwaarTermijn) rij("Bezwaartermijn", `t/m ${fmt(a.bezwaarTermijn.einde)}`, a.bekendmakingAangenomen ? "berekend; bekendmaking op de dagtekening aangenomen" : "berekend");
      const b = a.bezwaar;
      const bezwaarKlein = b.viaKwalificatie ? "ontvangen stuk aangemerkt als bezwaar" : b.viaDocument && b.tijdig === true ? "ontvangen bezwaarschrift, tijdig" : b.tijdig === true ? "tijdig" : b.tijdig === false ? (b.verschoonbaar ? "te laat, verschoonbaar" : "te laat") : "";
      rij("Bezwaar", { ja: "ja", nee: "nee", onbekend: "onbekend" }[b.aanwezig], bezwaarKlein);
      const reden = { bezwaartermijn: "bezwaartermijn loopt", bezwaar: "bezwaar loopt", beroepstermijn: "beroepstermijn loopt", beroep: "procedure bij de rechter loopt", correctie: "handmatige datum ligt later" }[o.lopendReden];
      if (o.status === "datum") rij("Onherroepelijk", "ja", `sinds ${fmt(o.vanaf)} (${o.bron === "handmatig" ? "handmatig" : "berekend"})`);
      else if (o.status === "lopend") rij("Onherroepelijk", "nee", reden);
      else rij("Onherroepelijk", "onbekend");
    }
    if (a.kerst !== "nvt") rij("Stand 24-12-2021", { ja: "onherroepelijk", nee: "niet onherroepelijk", onbekend: "onbekend" }[a.kerst], "berekend");
    if (a.document?.aanwezig) {
      const d = a.document;
      const klein = [d.ontvangst ? fmt(d.ontvangst) : "datum onbekend", d.kanaalLabel, d.viaElders ? `elders ontvangen ${fmt(d.eldersDatum)}` : ""].filter(Boolean).join(" · ");
      rij("Ontvangen", d.label, klein);
    }
    if (a.av) rij("Ambtshalve vermindering", `t/m ${fmt(a.av.einde)}`, a.av.verstreken ? "termijn verstreken" : `nog ${a.av.dagenResterend} dagen`);

    const assen = [
      ["Formele status", status(U.PROCEDURE, r.assen.procedure)],
      ["Ontvankelijkheid", status(U.ONTVANKELIJKHEID, r.assen.ontvankelijkheid)],
      ["Inhoudelijke behandeling", status(U.INHOUDELIJK, r.assen.inhoudelijk)],
      ["Vermindering", status(U.VERMINDERING, r.assen.vermindering)],
    ];
    if (r.assen.toegang) assen.push(["Toegang Wet rechtsherstel", status(U.TOEGANG, r.assen.toegang)]);
    if (a.termijnoordeel && a.termijnoordeel.code !== "NVT") assen.push(["Ontvangstdatum", status(U.TERMIJN, a.termijnoordeel.code)]);
    const markeringen = r.markeringen.map((m) => status(U.MARKERING, m, m === "URGENT" ? "urgent" : undefined)).join("");

    $("#fb-dossier").innerHTML = `<h2>Dossieroverzicht</h2>`
      + `<dl class="fb-feiten">${rijen.join("")}</dl>`
      + `<div class="fb-assen">${assen.map(([label, waarde]) => `<div class="fb-as"><span>${esc(label)}</span><span>${waarde}</span></div>`).join("")}</div>`
      + (markeringen ? `<div class="fb-markeringen" aria-label="Markeringen">${markeringen}</div>` : "")
      + `<p class="fb-conclusie" aria-live="polite">${esc(r.conclusie)}</p>`;
  }

  // ── Beslispad ──────────────────────────────────────────────────────────
  function keten(r) {
    const a = r.afgeleid;
    const delen = [];
    if (r.jaar) delen.push(`Belastingjaar ${r.jaar}`);
    delen.push({ "geen-aangifte": a.ambtshalveAanslag ? "ambtshalve aanslag" : "nog geen aangifte", aangifte: "aangifte, nog geen aanslag", geen: "nog geen aanslag", voorlopig: "voorlopige aanslag", definitief: "definitieve aanslag", navordering: "navorderingsaanslag", verminderd: "aanslag verminderd", onbekend: "aanslag onbekend" }[a.aanslagStatus]);
    if (a.definitief) {
      if (a.bezwaar.viaKwalificatie) delen.push("stuk binnen de termijn = bezwaar");
      else if (a.bezwaar.viaDocument) delen.push(a.bezwaar.tijdig === false ? "te laat bezwaarschrift ontvangen" : "bezwaarschrift ontvangen");
      else delen.push({ ja: a.bezwaar.tijdig === false ? "te laat bezwaar" : "bezwaar", nee: "geen bezwaar", onbekend: "bezwaar onbekend" }[a.bezwaar.aanwezig]);
      const o = a.onherroepelijk;
      if (a.bezwaar.verschoonbaarheidOpen) delen.push("verschoonbaarheid nog te beoordelen");
      else delen.push(o.status === "datum" ? `onherroepelijk in ${o.vanaf.slice(0, 4)}` : o.status === "lopend" ? "nog niet onherroepelijk" : "onherroepelijkheid onbekend");
      if (a.kerst === "ja") delen.push("al vast op 24-12-2021");
    }
    if (a.document?.aanwezig && !a.bezwaar.viaDocument) delen.push(`${a.stukLabel} ontvangen${a.stukOntvangst ? ` in ${a.stukOntvangst.slice(0, 4)}` : ""}`);
    if (a.onherroepelijkNu === "ja" && a.av) {
      delen.push(a.av.tijdig === true ? "binnen de vijfjaarstermijn" : a.av.tijdig === false || a.av.verstreken ? "vijfjaarstermijn verstreken" : "vijfjaarstermijn loopt");
    }
    delen.push(`${U.PROCEDURE[r.assen.procedure].label.toLowerCase()}; ${U.VERMINDERING[r.assen.vermindering].label.toLowerCase()}`);
    return delen.map(esc).join(' <span class="pijl" aria-hidden="true">→</span> ');
  }

  function regelDetail(id) {
    const regel = FB.motor.regels.find((item) => item.rule_id === id);
    if (!regel) return "";
    const bronnen = regel.bronverwijzingen.map((bronId) => {
      const bron = FB.bronnen.bron(bronId);
      return `<li><a href="${esc(bron.url)}" target="_blank" rel="noopener noreferrer">${esc(bron.titel)}</a> <span class="fb-bronstatus ${bron.status}">${esc(bron.status.replaceAll("_", " ").toLowerCase())}</span></li>`;
    });
    return `<p><strong>${esc(regel.rule_id)} — ${esc(regel.onderwerp)}</strong></p>`
      + `<p>${esc(regel.motivering)}</p>`
      + (regel.voorwaarden.length ? `<p>Voorwaarden: ${esc(regel.voorwaarden.join("; "))}</p>` : "")
      + (regel.uitzonderingen.length ? `<p>Uitzonderingen: ${esc(regel.uitzonderingen.join("; "))}</p>` : "")
      + (regel.juridische_grondslag.length ? `<p>Grondslag: ${esc(regel.juridische_grondslag.join("; "))}</p>` : "")
      + (bronnen.length ? `<ul>${bronnen.join("")}</ul>` : "")
      + `<p class="fb-leeg">Laatst gecontroleerd: ${esc(fmt(regel.laatst_gecontroleerd))}</p>`;
  }

  function renderPad(r) {
    const stappen = r.pad.map((stap) => `<li><div class="fb-stapkop"><button type="button" class="fb-regel-id" data-regel="${esc(stap.regel)}" aria-expanded="false">${esc(stap.regel)}</button><span class="fb-herkomst ${stap.herkomst}">${esc(U.HERKOMST[stap.herkomst])}</span></div><div>${esc(stap.tekst)}</div><div class="fb-regeldetail" hidden>${regelDetail(stap.regel)}</div></li>`);
    $("#fb-pad").innerHTML = `<h2>Juridische redenering</h2><p class="fb-keten">${keten(r)}</p>`
      + (stappen.length ? `<ol class="fb-pad">${stappen.join("")}</ol>` : '<p class="fb-leeg">Nog geen stappen: kies eerst een belastingjaar.</p>');
  }

  // ── Samenvatting ───────────────────────────────────────────────────────
  function renderSamenvatting(r) {
    const grondslag = new Set();
    for (const { regel, effect } of r.toegepast) {
      if (["procedure", "vermindering", "toegang", "ontvankelijkheid"].some((as) => effect[as] !== undefined)) regel.juridische_grondslag.forEach((item) => grondslag.add(item));
    }
    const ontbrekend = [...r.ontbreekt.map((item) => `<a href="#" data-naar="${esc(item.id)}">${esc(item.label)}</a>`), ...r.fouten.map((fout) => `Invoerfout: ${esc(fout.melding)}`)];
    const belemmeringen = r.toegepast.filter(({ effect }) => effect.vermindering === "VERMINDERING_FORMEEL_NIET_MOGELIJK").map(({ regel }) => `${esc(regel.motivering)} <small>(${esc(regel.rule_id)})</small>`);
    let koppeling = esc(U.INHOUDELIJK[r.assen.inhoudelijk]?.uitleg || U.INHOUDELIJK[r.assen.inhoudelijk]?.label || "");
    if (r.assen.toegang) {
      const hoofdtool = { TOEGANG_RECHTSHERSTEL: "Wel toegang: oude methode en Wet rechtsherstel worden vergeleken; tegenbewijsregeling van toepassing", GEEN_TOEGANG_RECHTSHERSTEL: "Geen toegang: alleen de oude methode", NADER_ONDERZOEK: "Nader onderzoek: de berekening is indicatief" }[r.assen.toegang];
      koppeling += ` In de hoofdtool wordt dit: ${esc(hoofdtool)}. Een snelle keuze in de hoofdtool gaat hiervoor.`;
    }
    const signalen = r.signalen.map((s) => `<p class="fb-signaal ${esc(s.niveau)}">${s.niveau === "urgent" ? "! " : s.niveau === "let-op" ? "⚑ " : "ℹ "}${esc(s.tekst)} <small>(${esc(s.regel)})</small></p>`).join("");

    let afwijking = "";
    if (geopend) {
      const zelfde = JSON.stringify(geopend.assen) === JSON.stringify(r.assen);
      afwijking = `<p class="fb-afwijking">Geopend: vastgelegde beoordeling van ${esc(new Date(geopend.vastgelegdOp).toLocaleString("nl-NL"))} (regelset ${esc(geopend.regelsetVersie)}). `
        + (geopend.regelsetVersie !== r.regelsetVersie ? `De huidige regelset is ${esc(r.regelsetVersie)}. ` : "")
        + (zelfde ? "✓ De uitkomst is gelijk aan de vastgelegde uitkomst." : `⚑ De uitkomst wijkt af van de vastgelegde uitkomst: toen "${esc(geopend.conclusie)}"`)
        + "</p>";
    }

    $("#fb-samenvatting").innerHTML = "<h2>Samenvatting</h2>" + afwijking
      + `<div class="fb-blokken">`
      + blok("Formele conclusie", `<p>${esc(r.conclusie)}</p>`)
      + blok("Juridische grondslag", ul([...grondslag].map(esc)))
      + blok("Ontbrekende gegevens", ul(ontbrekend))
      + blok("Aanbevolen vervolgactie", ul(r.acties.map((actie) => `${esc(actie.tekst)} <small>(${esc(actie.regel)})</small>`)))
      + blok("Formele belemmeringen", ul(belemmeringen, r.assen.vermindering === "ONZEKER" ? "Nog niet vast te stellen." : "Geen vastgestelde formele belemmering."))
      + blok("Koppeling met materiële beoordeling", `<p>${koppeling}</p>`)
      + blok("Aannames (te verifiëren)", ul(r.aannames.map((item) => esc(item.tekst))))
      + `</div>`
      + (signalen ? `<h3 class="fb-groep" style="margin-top:16px">Signalen</h3>${signalen}` : "");
  }

  // ── OWR ────────────────────────────────────────────────────────────────
  function renderOwr(r) {
    const el = $("#fb-owr");
    if (!r.owr) {
      el.innerHTML = '<h2>OWR-beoordeling</h2><p class="fb-leeg">Kies eerst een belastingjaar.</p>';
      return;
    }
    const { A, B, C, D: voorwaarden } = r.owr;
    const vraag = (letter, titel, inhoud) => `<div class="fb-owr-vraag"><b>${letter}</b><div><h3>${esc(titel)}</h3>${inhoud}</div></div>`;
    el.innerHTML = `<h2>OWR-beoordeling</h2><p class="fb-hulp">${r.owr.ontvangen ? "Er is een OWR ontvangen." : "Er is geen OWR ontvangen; de beoordeling laat zien wat zou gelden."} Vier afzonderlijke vragen, bewust niet samengevoegd.</p><div class="fb-owr">`
      + vraag("A", "Mag een OWR worden ingediend?", `<p><strong>${esc(A.antwoord)}</strong> — ${esc(A.tekst)}</p>`)
      + vraag("B", "In welke procedure wordt de OWR betrokken?", `<p>${esc(B.tekst)}</p>`)
      + vraag("C", "Kan de aanslag op basis daarvan worden verminderd?", `<p><strong>${esc(C.antwoord)}</strong> — ${esc(C.tekst)}</p>`)
      + vraag("D", "Aanvullende formele voorwaarden", ul(voorwaarden.voorwaarden.map((v) => `${esc(v.tekst)} <span class="fb-bronstatus ${FB.bronnen.bron(v.bron).status}">${FB.bronnen.isDragend(v.bron) ? "" : "niet geverifieerd"}</span>`)))
      + "</div>";
  }

  // ── Regels en bronnen ──────────────────────────────────────────────────
  function bronLabels(regel) {
    return regel.bronverwijzingen.map((id) => {
      const bron = FB.bronnen.bron(id);
      return `<span class="fb-bronstatus ${bron.status}" title="${esc(bron.titel)}">${esc(id)}</span>`;
    }).join(" ");
  }

  function renderRegels(r) {
    const toegepast = r.toegepast.map(({ regel }) => `<tr><td><button type="button" class="fb-regel-id" data-regel-tabel="${esc(regel.rule_id)}">${esc(regel.rule_id)}</button></td><td>${esc(regel.onderwerp)}</td><td>${esc(regel.uitkomst)}</td><td>${esc(regel.juridische_grondslag.join("; "))}</td><td>${bronLabels(regel)}</td></tr>`).join("");
    const uitgesloten = r.uitgesloten.map(({ regel, door }) => `<li>${esc(regel.rule_id)} — ${esc(regel.onderwerp)}: uitgesloten door ${esc(door)}</li>`).join("");
    const niet = r.nietVanToepassing.map((regel) => `<li>${esc(regel.rule_id)} — ${esc(regel.onderwerp)}</li>`).join("");
    $("#fb-regels").innerHTML = `<details class="fb-details"><summary>Toegepaste regels (${r.toegepast.length}), uitzonderingen (${r.uitgesloten.length}) en niet van toepassing (${r.nietVanToepassing.length})</summary>`
      + `<div class="fb-tabelwrap"><table class="fb-tabel"><thead><tr><th>Regel</th><th>Onderwerp</th><th>Uitkomst</th><th>Grondslag</th><th>Bronnen</th></tr></thead><tbody>${toegepast || '<tr><td colspan="5">Geen.</td></tr>'}</tbody></table></div>`
      + `<h3 class="fb-groep">Uitgesloten door een uitzondering</h3>${uitgesloten ? `<ul>${uitgesloten}</ul>` : '<p class="fb-leeg">Geen.</p>'}`
      + (r.conflicten.length ? `<h3 class="fb-groep">Conflicten</h3><ul>${r.conflicten.map((c) => `<li>${esc(c.regels.join(" ↔ "))} op ${esc(c.as)}: ${esc(c.waarden.join(" ↔ "))}</li>`).join("")}</ul>` : "")
      + `<h3 class="fb-groep">Niet van toepassing op deze feiten</h3>${niet ? `<ul>${niet}</ul>` : '<p class="fb-leeg">Geen.</p>'}`
      + `<p class="fb-leeg">Regelset ${esc(r.regelsetVersie)} · beoordelingsdatum ${esc(fmt(r.peildatum))}</p></details>`;
  }

  function renderBronnen() {
    const rijen = FB.bronnen.lijst.map((bron) => `<tr><td>${esc(bron.id)}</td><td><a href="${esc(bron.url)}" target="_blank" rel="noopener noreferrer">${esc(bron.titel)}</a>${bron.noot ? `<br><small>${esc(bron.noot)}</small>` : ""}</td><td><span class="fb-bronstatus ${bron.status}">${esc(bron.status.replaceAll("_", " ").toLowerCase())}</span></td><td>${esc(fmt(bron.laatst_gecontroleerd))}</td></tr>`).join("");
    $("#fb-bronnen").innerHTML = `<details class="fb-details"><summary>Bronnenlijst (${FB.bronnen.lijst.length}) met verificatiestatus</summary><p class="fb-hulp">Een regel die tot afwijzing leidt, moet steunen op een geverifieerde of inhoudelijk bevestigde bron. Anders wordt de uitkomst 'onzeker' met juridische controle.</p><div class="fb-tabelwrap"><table class="fb-tabel"><thead><tr><th>ID</th><th>Bron</th><th>Status</th><th>Gecontroleerd</th></tr></thead><tbody>${rijen}</tbody></table></div></details>`;
  }

  function renderVastgelegd() {
    const lijst = vastgelegd();
    const items = lijst.slice().reverse().map((item) => `<tr><td>${esc(new Date(item.vastgelegdOp).toLocaleString("nl-NL"))}</td><td>${esc(item.kenmerk || "—")}</td><td>${esc(item.jaar || "—")}</td><td>${esc(item.conclusie)}</td><td>${esc(item.regelsetVersie)}${item.regelsetVersie !== FB.motor.REGELSET_VERSIE ? " ⚑" : ""}</td><td><button type="button" class="secondary-button fb-klein" data-open="${item.id}">Openen</button> <button type="button" class="secondary-button fb-klein" data-verwijder="${item.id}">Verwijderen</button></td></tr>`).join("");
    $("#fb-vastgelegd").innerHTML = `<details class="fb-details"${lijst.length ? "" : ""}><summary>Vastgelegde beoordelingen (${lijst.length})</summary><p class="fb-hulp">Een vastgelegde beoordeling bewaart feiten, beoordelingsdatum, regelsetversie en uitkomst. Bij openen wordt opnieuw beoordeeld en ziet u of de uitkomst afwijkt. Alleen in deze browser bewaard.</p>`
      + (items ? `<div class="fb-tabelwrap"><table class="fb-tabel"><thead><tr><th>Vastgelegd</th><th>Casus</th><th>Jaar</th><th>Conclusie</th><th>Regelset</th><th></th></tr></thead><tbody>${items}</tbody></table></div>` : '<p class="fb-leeg">Nog niets vastgelegd.</p>')
      + "</details>";
  }

  // ── Hoofdlus ───────────────────────────────────────────────────────────
  let laatste = null;
  // Alles behalve de vragenlijst bijwerken (gebruikt tijdens het typen in een datumveld).
  function renderBesluiten(r) {
    $("#fb-besluiten").innerHTML = FB.besluitenScherm.html(r, besluitStaat);
  }

  function renderUitkomst(r) {
    renderDossier(r);
    if (!besluitStaat.bewerk) renderBesluiten(r);
    renderPad(r);
    renderSamenvatting(r);
    renderOwr(r);
    renderRegels(r);
    $("#fb-rapport").innerHTML = FB.rapport.bouw(r);
  }

  // Tijdens het typen in een datumveld: de berekende datum ernaast (bijv. einde
  // bezwaartermijn) en de uitkomst direct bijwerken, zonder het veld opnieuw op te
  // bouwen, zodat de cursor blijft staan.
  function werkDatumLiveBij(veld) {
    const waarde = veld.value;
    if (waarde && (!D.isDatum(waarde) || waarde < "1900-01-01")) return;
    if (waarde) feiten[veld.name] = waarde;
    else delete feiten[veld.name];
    bewaar();
    const schoon = FB.vragen.opschonen(feiten);
    const r = FB.motor.beoordeel(schoon);
    r.overgeslagen = beschrijfOvergeslagen(FB.vragen.zichtbareVragen(schoon, r.afgeleid, snelle).overgeslagen, schoon, r.afgeleid);
    laatste = r;
    const vraag = FB.vragen.VRAGEN.find((item) => item.id === veld.name);
    const tekst = vraag?.na && waarde ? vraag.na(r.afgeleid) : "";
    let hint = veld.parentElement.querySelector(".fb-na-inline");
    if (tekst && !hint) {
      hint = document.createElement("span");
      hint.className = "fb-na fb-na-inline";
      veld.parentElement.append(hint);
    }
    if (hint) hint.textContent = tekst;
    renderUitkomst(r);
  }

  let laatstOpgebouwd = "";
  function render({ focusVolgende = false } = {}) {
    laatstOpgebouwd = JSON.stringify(feiten);
    const schoon = FB.vragen.opschonen(feiten);
    const r = FB.motor.beoordeel(schoon);
    laatste = r;
    const volgende = renderVragen(schoon, r);
    renderDossier(r);
    renderBesluiten(r);
    renderPad(r);
    renderSamenvatting(r);
    renderOwr(r);
    renderRegels(r);
    renderVastgelegd();
    $("#fb-rapport").innerHTML = FB.rapport.bouw(r);
    if (focusVolgende && volgende && volgende.id !== vorigeVolgende) {
      const veld = document.querySelector(`[data-vraag="${volgende.id}"] input, [data-vraag="${volgende.id}"] select`);
      if (veld) veld.focus({ preventScroll: true });
    }
    vorigeVolgende = volgende?.id || null;
  }

  function wijzig(id, waarde) {
    if (waarde === "" || waarde === undefined) delete feiten[id];
    else feiten[id] = waarde;
    bewaar();
    render({ focusVolgende: true });
  }

  function koppelGebeurtenissen() {
    const vragen = $("#fb-vragenlijst");
    vragen.addEventListener("input", (event) => {
      if (event.target.type === "date" && event.target.name) werkDatumLiveBij(event.target);
    });
    vragen.addEventListener("change", (event) => {
      const veld = event.target;
      if (veld.matches("[data-alle-vragen]")) {
        snelle.alle = veld.checked;
        render({ focusVolgende: true });
        return;
      }
      if (!veld.name) return;
      if (veld.type === "date") {
        // Bijwerken zonder het veld te vervangen; de vragenlijst volgt bij het verlaten van het veld.
        werkDatumLiveBij(veld);
        if (document.activeElement !== veld) render({ focusVolgende: true });
        return;
      }
      wijzig(veld.name, veld.type === "text" ? veld.value.trim() : veld.value);
    });
    vragen.addEventListener("focusout", (event) => {
      const veld = event.target;
      if (veld.type !== "date" || !veld.name) return;
      // Pas na het verlaten van een datumveld de vragenlijst opnieuw opbouwen
      // (bijvoorbeeld om de volgende vraag te tonen). Gaat de focus naar een ander
      // veld in de vragenlijst, dan niet nu: dat zou de klik onderbreken; het
      // antwoord daar zorgt zelf voor de opbouw.
      if (event.relatedTarget && vragen.contains(event.relatedTarget)) return;
      if (JSON.stringify(feiten) === laatstOpgebouwd) return;
      setTimeout(() => render({ focusVolgende: !event.relatedTarget }), 0);
    });
    vragen.addEventListener("click", (event) => {
      const onbekend = event.target.closest("[data-onbekend]");
      const wis = event.target.closest("[data-wis]");
      const toch = event.target.closest("[data-toch]");
      if (onbekend) wijzig(onbekend.dataset.onbekend, "?");
      if (wis) wijzig(wis.dataset.wis, "");
      if (toch) {
        snelle.open.add(toch.dataset.toch);
        render({ focusVolgende: true });
      }
    });

    document.addEventListener("click", (event) => {
      const knop = event.target.closest(".fb-regel-id[data-regel]");
      if (knop) {
        const detail = knop.closest("li").querySelector(".fb-regeldetail");
        detail.hidden = !detail.hidden;
        knop.setAttribute("aria-expanded", String(!detail.hidden));
      }
      const tabelKnop = event.target.closest("[data-regel-tabel]");
      if (tabelKnop) {
        const stap = document.querySelector(`.fb-regel-id[data-regel="${tabelKnop.dataset.regelTabel}"]`);
        if (stap) {
          stap.click();
          stap.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }
      const naar = event.target.closest("[data-naar]");
      if (naar) {
        event.preventDefault();
        const vraag = document.querySelector(`[data-vraag="${naar.dataset.naar}"]`);
        if (vraag) {
          vraag.scrollIntoView({ behavior: "smooth", block: "center" });
          vraag.querySelector("input, select")?.focus({ preventScroll: true });
        }
      }
      const open = event.target.closest("[data-open]");
      if (open) {
        const item = vastgelegd().find((v) => String(v.id) === open.dataset.open);
        if (item) {
          feiten = { ...item.feiten };
          geopend = item;
          bewaar();
          render();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }
      const verwijder = event.target.closest("[data-verwijder]");
      if (verwijder && window.confirm("Deze vastgelegde beoordeling verwijderen?")) {
        bewaarVastgelegd(vastgelegd().filter((v) => String(v.id) !== verwijder.dataset.verwijder));
        if (geopend && String(geopend.id) === verwijder.dataset.verwijder) geopend = null;
        render();
      }
    });

    // ── Besluitenregister ──
    $("#fb-besluiten").addEventListener("click", (event) => {
      const doel = event.target;
      if (doel.closest("[data-besluit-toevoegen]")) {
        besluitStaat = { bewerk: "nieuw", concept: FB.besluiten.leegBesluit(Number(feiten.jaar) || "") };
        render();
        document.querySelector("[data-besluit-form] select")?.focus();
        return;
      }
      const bewerk = doel.closest("[data-besluit-bewerk]");
      if (bewerk) {
        const item = (feiten.besluiten || []).find((b) => b.id === bewerk.dataset.besluitBewerk);
        if (item) {
          besluitStaat = { bewerk: item.id, concept: { ...item } };
          render();
        }
        return;
      }
      const verwijder = doel.closest("[data-besluit-verwijder]");
      if (verwijder) {
        if (!window.confirm("Dit besluit verwijderen? De bijbehorende termijnsignalering vervalt.")) return;
        feiten.besluiten = (feiten.besluiten || []).filter((b) => b.id !== verwijder.dataset.besluitVerwijder);
        if (!feiten.besluiten.length) delete feiten.besluiten;
        besluitStaat = { bewerk: null, concept: null };
        bewaar();
        render();
        return;
      }
      if (doel.closest("[data-besluit-annuleer]")) {
        besluitStaat = { bewerk: null, concept: null };
        render();
        return;
      }
      if (doel.closest("[data-besluit-opslaan]")) {
        const form = doel.closest("[data-besluit-form]");
        const waarden = { ...besluitStaat.concept, ...FB.besluitenScherm.lees(form) };
        const lijst = (feiten.besluiten || []).filter((b) => b.id !== waarden.id);
        feiten.besluiten = [...lijst, waarden];
        besluitStaat = { bewerk: null, concept: null };
        bewaar();
        render();
      }
    });

    $("#fb-nieuw").addEventListener("click", () => {
      if (Object.keys(feiten).length && !window.confirm("De huidige invoer wissen en een nieuw dossier beginnen?")) return;
      feiten = {};
      geopend = null;
      besluitStaat = { bewerk: null, concept: null };
      snelle.alle = false;
      snelle.open.clear();
      bewaar();
      render();
    });

    $("#fb-vastleggen").addEventListener("click", () => {
      const r = laatste;
      if (!r?.jaar) {
        window.alert("Kies eerst een belastingjaar.");
        return;
      }
      const item = {
        id: Date.now(),
        vastgelegdOp: new Date().toISOString(),
        kenmerk: feiten.kenmerk || "",
        jaar: r.jaar,
        peildatum: r.peildatum,
        regelsetVersie: r.regelsetVersie,
        feiten: { ...FB.vragen.opschonen(feiten), peildatum: r.peildatum },
        assen: r.assen,
        markeringen: r.markeringen,
        conclusie: r.conclusie,
      };
      bewaarVastgelegd([...vastgelegd(), item]);
      geopend = item;
      render();
    });

    $("#fb-afdrukken").addEventListener("click", () => window.print());
  }

  function start() {
    laad();
    koppelGebeurtenissen();
    renderBronnen();
    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})(window.FB = window.FB || {});
