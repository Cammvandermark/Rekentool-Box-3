"use strict";

// Datum- en termijnberekening voor de formele beoordeling.
// Alle datums zijn ISO-strings (jjjj-mm-dd) en worden in UTC gerekend, zodat
// zomertijd en tijdzones geen dag kunnen verschuiven. Geen externe bibliotheek:
// de regels zijn beperkt en volledig getest in tests/formele-beoordeling.js.

(function (FB) {
  const DAG_MS = 86400000;
  const MAANDEN = [
    "januari", "februari", "maart", "april", "mei", "juni",
    "juli", "augustus", "september", "oktober", "november", "december",
  ];

  function parse(waarde) {
    if (typeof waarde !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(waarde)) return null;
    const [jaar, maand, dag] = waarde.split("-").map(Number);
    const tijd = Date.UTC(jaar, maand - 1, dag);
    const datum = new Date(tijd);
    if (datum.getUTCFullYear() !== jaar || datum.getUTCMonth() !== maand - 1 || datum.getUTCDate() !== dag) return null;
    return tijd;
  }

  function iso(tijd) {
    return new Date(tijd).toISOString().slice(0, 10);
  }

  function isDatum(waarde) {
    return parse(waarde) !== null;
  }

  function plusDagen(datum, dagen) {
    return iso(parse(datum) + dagen * DAG_MS);
  }

  // Aantal dagen van `van` tot `tot` (positief als `tot` later is).
  function verschilDagen(van, tot) {
    return Math.round((parse(tot) - parse(van)) / DAG_MS);
  }

  function weekdag(datum) {
    return new Date(parse(datum)).getUTCDay(); // 0 = zondag
  }

  function maxDatum(...datums) {
    return datums.filter(isDatum).sort().pop() || null;
  }

  function minDatum(...datums) {
    return datums.filter(isDatum).sort()[0] || null;
  }

  // Paaszondag (gregoriaanse kalender, anonieme algoritme van Meeus/Jones/Butcher).
  function paaszondag(jaar) {
    const a = jaar % 19;
    const b = Math.floor(jaar / 100);
    const c = jaar % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const maand = Math.floor((h + l - 7 * m + 114) / 31);
    const dag = ((h + l - 7 * m + 114) % 31) + 1;
    return `${jaar}-${String(maand).padStart(2, "0")}-${String(dag).padStart(2, "0")}`;
  }

  // Algemeen erkende feestdagen, artikel 3 Algemene termijnenwet.
  // Goede Vrijdag is voor de Algemene termijnenwet gelijkgesteld (art. 3 lid 2).
  function feestdagen(jaar) {
    const pasen = paaszondag(jaar);
    let koningsdag = `${jaar}-04-27`;
    if (jaar < 2014) koningsdag = `${jaar}-04-30`;
    if (weekdag(koningsdag) === 0) koningsdag = plusDagen(koningsdag, -1);
    return new Map([
      [`${jaar}-01-01`, "Nieuwjaarsdag"],
      [plusDagen(pasen, -2), "Goede Vrijdag"],
      [plusDagen(pasen, 1), "Tweede Paasdag"],
      [koningsdag, "Koningsdag"],
      [`${jaar}-05-05`, "Bevrijdingsdag"],
      [plusDagen(pasen, 39), "Hemelvaartsdag"],
      [plusDagen(pasen, 50), "Tweede Pinksterdag"],
      [`${jaar}-12-25`, "Eerste Kerstdag"],
      [`${jaar}-12-26`, "Tweede Kerstdag"],
    ]);
  }

  function feestdagNaam(datum) {
    return feestdagen(Number(datum.slice(0, 4))).get(datum) || "";
  }

  function isGoedeVrijdag(datum) {
    return datum === plusDagen(paaszondag(Number(datum.slice(0, 4))), -2);
  }

  function nietWerkdagReden(datum) {
    const dag = weekdag(datum);
    if (dag === 6) return "zaterdag";
    if (dag === 0) return "zondag";
    return feestdagNaam(datum);
  }

  // Artikel 1 Algemene termijnenwet: een termijn die eindigt op een zaterdag,
  // zondag of algemeen erkende feestdag wordt verlengd tot en met de
  // eerstvolgende dag die dat niet is.
  function algemeneTermijnenwet(nominaal) {
    let einde = nominaal;
    const redenen = [];
    let reden = nietWerkdagReden(einde);
    while (reden) {
      redenen.push(`${formatteer(einde)} is ${reden}`);
      einde = plusDagen(einde, 1);
      reden = nietWerkdagReden(einde);
    }
    return {
      nominaal,
      einde,
      verschoven: einde !== nominaal,
      reden: redenen.join("; "),
      goedeVrijdag: isGoedeVrijdag(nominaal),
    };
  }

  // Termijn van zes weken (art. 6:7 Awb) die begint op de dag na `startdag`
  // (art. 22j AWR: de dag na de dagtekening, of na de latere uitreiking).
  // Eerste dag = startdag + 1; laatste dag = startdag + 42.
  function zesWekenNa(startdag) {
    return algemeneTermijnenwet(plusDagen(startdag, 42));
  }

  function wekenNa(startdag, weken) {
    return plusDagen(startdag, weken * 7);
  }

  function formatteer(datum) {
    if (!isDatum(datum)) return "onbekend";
    const [jaar, maand, dag] = datum.split("-");
    return `${dag}-${maand}-${jaar}`;
  }

  function formatteerLang(datum) {
    if (!isDatum(datum)) return "onbekend";
    const [jaar, maand, dag] = datum.split("-").map(Number);
    return `${dag} ${MAANDEN[maand - 1]} ${jaar}`;
  }

  const DAGEN = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];

  // "woensdag 25-03-2026"
  function formatteerMetDag(datum) {
    if (!isDatum(datum)) return "onbekend";
    return `${DAGEN[weekdag(datum)]} ${formatteer(datum)}`;
  }

  function vandaag() {
    const nu = new Date();
    return `${nu.getFullYear()}-${String(nu.getMonth() + 1).padStart(2, "0")}-${String(nu.getDate()).padStart(2, "0")}`;
  }

  FB.datum = {
    parse, isDatum, plusDagen, verschilDagen, weekdag, maxDatum, minDatum,
    paaszondag, feestdagen, feestdagNaam, isGoedeVrijdag, algemeneTermijnenwet,
    zesWekenNa, wekenNa, formatteer, formatteerMetDag, formatteerLang, vandaag,
  };
})(window.FB = window.FB || {});
