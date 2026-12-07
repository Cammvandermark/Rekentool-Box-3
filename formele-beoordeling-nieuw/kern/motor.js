"use strict";

// Regelmotor van de formele beoordeling.
//
// Een regel is een controleerbaar object (zie `regel()` voor de velden) met:
//   als(ctx)  -> boolean : is de regel van toepassing op deze feiten?
//   dan(ctx)  -> effect  : uitkomst per as, markeringen, signalen, acties,
//                          aannames en de stap in het beslispad.
//   sluitUit             : regel-ID's die vervallen als deze regel geldt
//                          (uitzondering gaat voor hoofdregel).
//
// De motor:
//   - past alleen regels toe die gelden voor het belastingjaar;
//   - signaleert conflicten (twee regels, verschillende uitkomst op dezelfde as);
//   - laat een afwijzing nooit steunen op uitsluitend niet-geverifieerde bronnen;
//   - geeft geen eindconclusie als feiten ontbreken of de invoer fouten bevat;
//   - legt regelsetversie en beoordelingsdatum vast, zodat de uitkomst
//     reproduceerbaar is.

(function (FB) {
  const REGELSET_VERSIE = "2026.12-2";
  const ASSEN = ["procedure", "ontvankelijkheid", "inhoudelijk", "vermindering", "toegang"];
  const regels = [];
  const jaren = new Map();
  const blokken = new Map();

  function regel(definitie) {
    const verplicht = ["rule_id", "onderwerp", "belastingjaar_vanaf", "belastingjaar_tot", "uitkomst", "motivering", "als", "dan"];
    for (const veld of verplicht) {
      if (definitie[veld] === undefined) throw new Error(`Regel ${definitie.rule_id || "?"} mist veld ${veld}`);
    }
    for (const id of definitie.bronverwijzingen || []) FB.bronnen.bron(id); // gooit bij onbekende bron
    return {
      voorwaarden: [],
      uitzonderingen: [],
      juridische_grondslag: [],
      bronverwijzingen: [],
      ingangsdatum_regel: null,
      einddatum_regel: null,
      laatst_gecontroleerd: "2026-11-21",
      sluitUit: [],
      volgorde: 50,
      ...definitie,
    };
  }

  function registreerRegels(lijst) {
    for (const item of lijst) {
      const nieuw = regel(item);
      if (regels.some((bestaand) => bestaand.rule_id === nieuw.rule_id)) throw new Error(`Dubbele regel ${nieuw.rule_id}`);
      regels.push(nieuw);
    }
  }

  function registreerBlok(naam, definitie) {
    blokken.set(naam, { naam, ...definitie });
  }

  function registreerJaar(config) {
    if (!blokken.has(config.blok)) throw new Error(`Jaar ${config.jaar}: onbekend blok ${config.blok}`);
    jaren.set(config.jaar, config);
    if (config.regels?.length) registreerRegels(config.regels);
  }

  // `volgorde` bepaalt de plaats in het beslispad: aanslag (10), termijnen en
  // kwalificatie (20), procedurestatus (30), jaarblok (35), ambtshalve
  // vermindering (50), toelichting (55), signalen (60).
  function regelsVoorJaar(jaar) {
    return regels
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => jaar >= item.belastingjaar_vanaf && jaar <= item.belastingjaar_tot)
      .sort((x, y) => (x.item.volgorde - y.item.volgorde) || (x.index - y.index))
      .map(({ item }) => item);
  }

  function beoordeel(invoer) {
    const f = { ...invoer };
    const a = FB.feiten.afleiden(f);
    const fouten = FB.feiten.valideer(f, a);
    const config = jaren.get(a.jaar) || null;
    const blok = config ? blokken.get(config.blok) : null;
    const ctx = { f, a, jaar: a.jaar, config, blok, D: FB.datum };
    const r = {
      regelsetVersie: REGELSET_VERSIE,
      berekendOp: new Date().toISOString(),
      peildatum: a.peildatum,
      jaar: a.jaar,
      feiten: f,
      afgeleid: a,
      config,
      assen: {},
      assenBron: {},
      markeringen: new Set(),
      signalen: [],
      acties: [],
      aannames: a.aannames.map((tekst) => ({ tekst, regel: "afleiding" })),
      ontbreekt: [...a.ontbreekt],
      fouten,
      pad: [],
      toegepast: [],
      nietVanToepassing: [],
      uitgesloten: [],
      conflicten: [],
    };

    if (!config) {
      r.markeringen.add("AANVULLENDE_INFORMATIE_NODIG");
      return afronden(r, ctx);
    }

    const actief = regelsVoorJaar(a.jaar);
    const gevuurd = [];
    for (const item of actief) {
      let geldt = false;
      try {
        geldt = Boolean(item.als(ctx));
      } catch (fout) {
        r.fouten.push({ id: item.rule_id, melding: `Regel ${item.rule_id} kon niet worden toegepast: ${fout.message}` });
      }
      (geldt ? gevuurd : r.nietVanToepassing).push(item);
    }

    const uitgeslotenDoor = new Map();
    for (const item of gevuurd) {
      for (const id of item.sluitUit) {
        if (gevuurd.some((ander) => ander.rule_id === id) && !uitgeslotenDoor.has(id)) uitgeslotenDoor.set(id, item.rule_id);
      }
    }

    for (const item of gevuurd) {
      if (uitgeslotenDoor.has(item.rule_id)) {
        r.uitgesloten.push({ regel: item, door: uitgeslotenDoor.get(item.rule_id) });
        continue;
      }
      const effect = item.dan(ctx) || {};
      toepassen(r, item, effect);
    }

    if (r.conflicten.length) {
      r.markeringen.add("JURIDISCHE_CONTROLE_VEREIST");
      for (const conflict of r.conflicten) {
        r.signalen.push({ niveau: "let-op", regel: conflict.regels.join(" / "), tekst: `Conflicterende regels op '${conflict.as}': ${conflict.regels.join(" en ")} geven ${conflict.waarden.join(" en ")}. Eerste uitkomst aangehouden; juridische controle nodig.` });
      }
    }
    return afronden(r, ctx);
  }

  function toepassen(r, item, effect) {
    if (effect.vermindering === "VERMINDERING_FORMEEL_NIET_MOGELIJK" && !item.bronverwijzingen.some(FB.bronnen.isDragend)) {
      effect.vermindering = "ONZEKER";
      (effect.markeringen ||= []).push("JURIDISCHE_CONTROLE_VEREIST");
      (effect.signalen ||= []).push({ niveau: "let-op", tekst: `Regel ${item.rule_id} zou tot afwijzing leiden, maar steunt alleen op niet-geverifieerde bronnen. Uitkomst omgezet naar 'onzeker'.` });
    }
    for (const as of ASSEN) {
      if (effect[as] === undefined) continue;
      if (r.assen[as] !== undefined && r.assen[as] !== effect[as]) {
        r.conflicten.push({ as, regels: [r.assenBron[as], item.rule_id], waarden: [r.assen[as], effect[as]] });
        continue;
      }
      if (r.assen[as] === undefined) {
        r.assen[as] = effect[as];
        r.assenBron[as] = item.rule_id;
      }
    }
    for (const markering of effect.markeringen || []) r.markeringen.add(markering);
    for (const signaal of effect.signalen || []) r.signalen.push({ niveau: "info", ...signaal, regel: item.rule_id });
    for (const actie of effect.acties || []) r.acties.push({ tekst: actie, regel: item.rule_id });
    for (const aanname of effect.aannames || []) r.aannames.push({ tekst: aanname, regel: item.rule_id });
    for (const ontbrekend of effect.ontbreekt || []) {
      if (!r.ontbreekt.some((bestaand) => bestaand.id === ontbrekend.id)) r.ontbreekt.push(ontbrekend);
    }
    if (effect.stap !== null) {
      r.pad.push({ regel: item.rule_id, tekst: effect.stap || item.motivering, herkomst: effect.herkomst || "CONCLUSIE" });
    }
    r.toegepast.push({ regel: item, effect });
  }

  function afronden(r, ctx) {
    if (r.ontbreekt.length) r.markeringen.add("AANVULLENDE_INFORMATIE_NODIG");
    if (r.fouten.length) {
      r.markeringen.add("AANVULLENDE_INFORMATIE_NODIG");
      r.signalen.unshift({ niveau: "let-op", regel: "invoer", tekst: "De invoer bevat fouten (zie hieronder). Er wordt geen eindconclusie getrokken." });
    }
    if (r.assen.procedure === undefined) r.assen.procedure = "ONBEKEND";
    if (r.assen.ontvankelijkheid === undefined) r.assen.ontvankelijkheid = "ONZEKER";
    if (r.assen.inhoudelijk === undefined) r.assen.inhoudelijk = "ONZEKER";
    if (r.assen.vermindering === undefined) r.assen.vermindering = "ONZEKER";
    if (ctx.jaar && ctx.jaar <= 2020 && r.assen.toegang === undefined) r.assen.toegang = "NADER_ONDERZOEK";
    // Bij ontbrekende feiten of fouten nooit een stellige positieve uitkomst.
    const onvolledig = r.markeringen.has("AANVULLENDE_INFORMATIE_NODIG");
    if (onvolledig && ["ONBEKEND", "ONZEKER"].includes(r.assen.procedure) && r.assen.vermindering === "MOGELIJK") {
      r.assen.vermindering = "ONZEKER";
    }
    if (r.fouten.length && r.assen.vermindering !== "ONZEKER") {
      r.assen.vermindering = "ONZEKER";
      r.assenBron.vermindering = "invoer";
    }
    // In deze fase nooit een definitieve afwijzing of niet-ontvankelijkverklaring:
    // de behandelaar stelt die vast na controle van uitzonderingen en eerdere procedures.
    if (r.assen.vermindering === "VERMINDERING_FORMEEL_NIET_MOGELIJK" || r.assen.ontvankelijkheid === "NEE") {
      r.markeringen.add("VOORLOPIG_OORDEEL");
      r.signalen.push({ niveau: "let-op", regel: "fase", tekst: "Voorlopig oordeel: de tool geeft in deze fase geen definitieve afwijzing of niet-ontvankelijkverklaring. Controleer uitzonderingen en eerdere procedures voordat u beslist." });
    }
    r.definitief = !onvolledig && !r.markeringen.has("JURIDISCHE_CONTROLE_VEREIST") && !r.markeringen.has("VOORLOPIG_OORDEEL");
    r.markeringen = [...r.markeringen];
    r.owr = FB.owr ? FB.owr.beoordeel(ctx, r) : null;
    r.conclusie = conclusie(r);
    return r;
  }

  function conclusie(r) {
    const U = FB.uitkomsten;
    const procedure = U.PROCEDURE[r.assen.procedure]?.label || r.assen.procedure;
    const vermindering = U.VERMINDERING[r.assen.vermindering]?.label || r.assen.vermindering;
    const voorvoegsel = r.definitief ? "" : "Voorlopig — ";
    let tekst = `${voorvoegsel}${procedure}. ${vermindering}.`;
    if (r.markeringen.includes("AANVULLENDE_INFORMATIE_NODIG")) tekst += " Er ontbreken gegevens; dit is geen eindconclusie.";
    if (r.markeringen.includes("JURIDISCHE_CONTROLE_VEREIST")) tekst += " Juridische controle is vereist.";
    return tekst;
  }

  function jaarConfig(jaar) {
    return jaren.get(Number(jaar)) || null;
  }

  FB.motor = {
    REGELSET_VERSIE, ASSEN, regel, registreerRegels, registreerBlok, registreerJaar,
    regelsVoorJaar, beoordeel, jaarConfig,
    get regels() { return [...regels]; },
    get jaren() { return [...jaren.values()]; },
    get blokken() { return [...blokken.values()]; },
  };
})(window.FB = window.FB || {});
