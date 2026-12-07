"use strict";

// Vraag 2 van de formele beoordeling: ontvangst van het document.
// Toont alleen de vervolgvragen die bij het gekozen kanaal horen. Een verzenddatum
// (poststempel) is alleen relevant bij post of een overig kanaal; bij digitale of
// persoonlijke ontvangst wordt die vraag verborgen en het antwoord gewist.

(function () {
  const checked = (group, prefix) => group.querySelector(`input[type="radio"][name^="${prefix}"]:checked`)?.value || "";

  function clear(element) {
    element.querySelectorAll("input").forEach((input) => {
      if (input.type === "radio") input.checked = false;
      else input.value = "";
    });
  }

  function setVisible(group, key, visible) {
    const element = group.querySelector(`[data-receipt-show="${key}"]`);
    if (!element) return;
    if (!visible && !element.hidden) clear(element);
    element.hidden = !visible;
  }

  function update(group) {
    const channel = checked(group, "receipt-channel");
    const sendDateRelevant = channel === "post" || channel === "other";
    setVisible(group, "send-date", sendDateRelevant);
    const withDate = sendDateRelevant && checked(group, "receipt-send-status") === "date";
    setVisible(group, "send-date-input", withDate);
    setVisible(group, "send-proof", withDate);
  }

  function init() {
    document.querySelectorAll("[data-receipt]").forEach((group) => {
      group.addEventListener("change", () => update(group));
      update(group);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
