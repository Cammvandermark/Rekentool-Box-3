"use strict";

// Scherm: informatiepaneel aanslaggegevens en besluitenregister (vraag 3).
// Alleen weergave en formulier; berekening en signalering zitten in
// kern/besluiten.js en regels/aanslagstatus.js.

(function (FB) {
  const D = FB.datum;
  const fmt = D.formatteer;
  const esc = (waarde) => FB.rapport.esc(waarde);
  const B = () => FB.besluiten;

  const STATUS_LABEL = {
    "geen-aangifte": "Nog geen aangifte ingediend", aangifte: "Aangifte ingediend, nog geen aanslag", geen: "Nog geen aanslag",
    voorlopig: "Alleen voorlopige aanslag", definitief: "Definitieve aanslag", navordering: "Navorderingsaanslag opgelegd",
    verminderd: "Aanslag reeds verminderd", onbekend: "Onbekend",
  };

  function chip(kleur, tekst) {
    const k = B().KLEUR[kleur];
    return `<span class="fb-status ${k.toon}" title="${esc(k.label)}"><span class="icoon" aria-hidden="true">${k.icoon}</span>${esc(tekst)}</span>`;
  }

  function aanslagLabel(a) {
    if (a.ambtshalveAanslag) return "Geen aangifte; ambtshalve vastgestelde definitieve aanslag";
    return STATUS_LABEL[a.aanslagStatus] || "Onbekend";
  }

  function doelTekst(a) {
    if (!a.doel) return a.doelVraag ? "nog niet vastgesteld" : "";
    if (a.doel.soort === "besluit") return a.doel.besluit.label;
    return { meerdere: "meerdere besluiten", geen: "geen specifiek besluit", onduidelijk: "onduidelijk" }[a.doel.soort];
  }

  // Overzicht 'Gegeven / Waarde' (algemeen) plus één kaart per besluit.
  function overzicht(r) {
    const a = r.afgeleid;
    const d = a.document;
    const rij = (label, waarde) => `<tr><th scope="row">${esc(label)}</th><td>${waarde}</td></tr>`;
    const rijen = [
      rij("Belastingjaar", esc(r.jaar || "—")),
      rij("Documentsoort", esc(d?.soort ? d.label : "—")),
      rij("Aanslagstatus", esc(aanslagLabel(a))),
    ];
    if (d?.aanwezig) {
      rijen.push(rij("Ontvangstdatum document", esc(fmt(d.ontvangst))));
      if (d.verzendDatum) rijen.push(rij("Verzenddatum document", esc(fmt(d.verzendDatum))));
      if (d.viaElders) rijen.push(rij("Indieningsdatum (elders)", esc(fmt(d.indiening))));
    }
    if (a.av) rijen.push(rij("Reguliere vijfjaarsgrens", esc(fmt(a.av.einde))));
    const doel = doelTekst(a);
    if (doel) rijen.push(rij("Document gericht tegen", esc(doel)));
    return `<table class="fb-tabel fb-gegevens"><thead><tr><th>Gegeven</th><th>Waarde</th></tr></thead><tbody>${rijen.join("")}</tbody></table>`;
  }

  function kaart(b, staat) {
    const t = b.termijn;
    const s = b.signaal;
    const naam = t?.soort === "beroep" ? "beroepstermijn" : "bezwaartermijn";
    const rij = (label, waarde) => (waarde ? `<dt>${esc(label)}</dt><dd>${waarde}</dd>` : "");
    const vatbaar = { ja: "ja", nee: "nee", onbekend: "onbekend", nader: "nader te beoordelen" }[b.vatbaar];
    const proc = B().PROCEDURESTATUS.find((p) => p.waarde === b.procedurestatus)?.label || "";
    const relatie = b.relatie ? (b.relatie === "aanslag" ? "oorspronkelijke aanslag" : b.relatie) : "";
    const knoppen = b.herkomst === "register"
      ? `<button type="button" class="secondary-button fb-klein" data-besluit-bewerk="${esc(b.id)}">Wijzigen</button> <button type="button" class="secondary-button fb-klein" data-besluit-verwijder="${esc(b.id)}">Verwijderen</button>`
      : `<span class="fb-herkomstlabel">uit de vragen</span>`;
    if (staat.bewerk === b.id) return formulier(staat.concept, staat);
    return `<div class="fb-besluit${b.telt ? "" : " fb-besluit-telt-niet"}${b.doelwit ? " fb-besluit-doel" : ""}" data-besluit="${esc(b.id)}">`
      + `<div class="fb-besluit-kop"><strong>${esc(b.label)}</strong>${b.kenmerk ? `<span class="fb-kenmerk">${esc(b.kenmerk)}</span>` : ""}<span class="spacer"></span>${knoppen}</div>`
      + `<div class="fb-besluit-signaal">${chip(s.kleur, s.label)}</div>`
      + `<dl class="fb-feiten fb-besluit-feiten">`
      + (b.soortLabel !== b.label ? rij("Besluitsoort", esc(b.soortLabel)) : "")
      + rij("Belastingjaar", esc(b.jaar || "—"))
      + rij("Dagtekening", esc(fmt(b.dagtekening)))
      + rij("Bekendmaking", esc(b.bekendmaking ? fmt(b.bekendmaking) : b.dagtekening ? `${fmt(b.dagtekening)} (op de dagtekening${b.bekendmakingOnbekend || b.herkomst === "register" ? ", aangenomen" : ""})` : "onbekend"))
      + rij("Voor bezwaar vatbaar", esc(vatbaar))
      + (t?.einde ? rij(`Aanvang ${naam}`, esc(fmt(t.aanvang))) + rij("Reguliere termijn", `zes weken, t/m ${esc(fmt(t.nominaal))}`) + rij("Uiterste datum", `<b>${esc(D.formatteerMetDag(t.einde))}</b>${t.verschoven ? ` <small>verlengd: ${esc(t.reden)} (Algemene termijnenwet)</small>` : ""}`) : rij("Termijn", esc(t?.ontbreekt ? "niet te berekenen" : "geen termijn toegepast")))
      + rij("Procedurestatus", esc(proc))
      + rij("Eerder rechtsmiddel ontvangen", b.eerderRechtsmiddel ? esc(fmt(b.eerderRechtsmiddel)) : "")
      + rij("Relatie", esc(relatie))
      + `</dl>`
      + `<details class="fb-herleiding"><summary>Herleiding (${esc(s.regel)})</summary>`
      + (s.feiten.length ? `<p>Feiten:</p><ul>${s.feiten.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>` : "")
      + `<p>Grondslag: ${esc(s.grondslag.join("; "))}</p><p>Beslisregel: ${esc(s.regel)}. Voorlopige signalering, geen juridisch oordeel.</p></details>`
      + `</div>`;
  }

  function select(veld, opties, waarde, leeg) {
    return `<select name="${veld}" data-besluit-veld="${veld}">${leeg ? `<option value="">${esc(leeg)}</option>` : ""}${opties.map((o) => `<option value="${esc(o.waarde)}"${String(waarde) === String(o.waarde) ? " selected" : ""}>${esc(o.label)}</option>`).join("")}</select>`;
  }

  function formulier(c, staat) {
    const jaren = [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026].map((jaar) => ({ waarde: jaar, label: String(jaar) }));
    const relaties = [{ waarde: "aanslag", label: "Oorspronkelijke aanslag" }, ...(staat.anderen || []).map((b) => ({ waarde: b.id, label: `${b.label}${b.dagtekening ? ` (${fmt(b.dagtekening)})` : ""}` }))];
    const veld = (label, invoer, hulp = "") => `<label class="fb-veld"><span>${esc(label)}</span>${invoer}${hulp ? `<small>${esc(hulp)}</small>` : ""}</label>`;
    const datumVeld = (naam) => `<input type="date" name="${naam}" data-besluit-veld="${naam}" value="${esc(D.isDatum(c[naam]) ? c[naam] : "")}" min="2010-01-01" max="2040-12-31">`;
    return `<form class="fb-besluit fb-besluit-form" data-besluit-form="${esc(c.id)}" onsubmit="return false">`
      + `<div class="fb-besluit-kop"><strong>${staat.bewerk === "nieuw" ? "Besluit toevoegen" : "Besluit wijzigen"}</strong></div>`
      + `<div class="fb-velden">`
      + veld("Besluitsoort", select("soort", B().SOORTEN.map((s) => ({ waarde: s.waarde, label: s.label })), c.soort))
      + veld("Belastingjaar", select("jaar", jaren, c.jaar))
      + veld("Aanslagnummer of kenmerk", `<input type="text" name="kenmerk" data-besluit-veld="kenmerk" value="${esc(c.kenmerk || "")}" autocomplete="off">`, "Indien beschikbaar")
      + veld("Dagtekening", datumVeld("dagtekening"), "Leeg = onbekend")
      + veld("Bekendmaking", datumVeld("bekendmaking"), "Leeg = op de dagtekening aangenomen")
      + veld("Ontvangst eerder rechtsmiddel", datumVeld("eerderRechtsmiddel"), "Indien van toepassing")
      + veld("Procedurestatus", select("procedurestatus", B().PROCEDURESTATUS, c.procedurestatus))
      + veld("Relatie met ander besluit", select("relatie", relaties, c.relatie, "Geen"))
      + veld("Voor bezwaar vatbaar", select("bezwaarVatbaar", B().VATBAAR, c.bezwaarVatbaar, "Standaard voor deze soort"))
      + `</div><div class="fb-besluit-kop"><span class="spacer"></span><button type="button" class="secondary-button fb-klein" data-besluit-annuleer>Annuleren</button> <button type="button" class="secondary-button fb-klein fb-primair" data-besluit-opslaan>Opslaan</button></div></form>`;
  }

  function lees(form) {
    const uit = {};
    form.querySelectorAll("[data-besluit-veld]").forEach((el) => {
      uit[el.dataset.besluitVeld] = el.value.trim();
    });
    uit.jaar = Number(uit.jaar) || "";
    return uit;
  }

  function html(r, staat) {
    const a = r.afgeleid;
    if (!r.jaar) return '<h2>Aanslaggegevens en termijnen</h2><p class="fb-leeg">Kies eerst een belastingjaar.</p>';
    const besluiten = a.besluiten || [];
    const anderen = besluiten.filter((b) => b.id !== staat.bewerk);
    const kaarten = besluiten.map((b) => kaart(b, { ...staat, anderen }));
    if (staat.bewerk === "nieuw") kaarten.push(formulier(staat.concept, { ...staat, anderen }));
    const meerdere = besluiten.filter((b) => b.telt).length > 1;
    return `<h2>Aanslaggegevens en termijnen</h2>`
      + `<p class="fb-hulp">Voorlopige termijnsignalering per besluit; geen juridisch oordeel. Kleur: groen = binnen reguliere termijn, oranje = reguliere termijn verstreken (uitzonderingen onderzoeken), geel = aanvullende informatie of dossieronderzoek nodig, grijs = onbekend of niet van toepassing.</p>`
      + overzicht(r)
      + `<div class="fb-besluiten-kop"><h3 class="fb-groep">Besluiten ${esc(r.jaar)}${meerdere ? " — per besluit een afzonderlijke termijnsignalering" : ""}</h3><span class="spacer"></span>`
      + (staat.bewerk ? "" : '<button type="button" class="secondary-button fb-klein" data-besluit-toevoegen>Besluit toevoegen</button>') + `</div>`
      + (kaarten.length ? `<div class="fb-besluiten">${kaarten.join("")}</div>` : '<p class="fb-leeg">Nog geen besluiten. Beantwoord vraag 3 of voeg een besluit toe.</p>');
  }

  FB.besluitenScherm = { html, lees };
})(window.FB = window.FB || {});
