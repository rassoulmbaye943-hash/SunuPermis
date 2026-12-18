/* Formatage monétaire partagé — montants XOF/FCFA.
 * Les valeurs descriptives non numériques sont conservées telles quelles.
 */
(function (root) {
  "use strict";
  var numberFormat = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

  function formatXof(value) {
    if (value === null || value === undefined || value === "") return "—";
    var amount;
    if (typeof value === "number") {
      amount = value;
    } else {
      var raw = String(value).trim();
      if (!/^(?:(?:\d{1,3}(?:[ .\u00a0\u202f]\d{3})+)|\d+)\s*(?:FCFA|XOF)?$/i.test(raw)) return raw;
      amount = Number(raw.replace(/[^0-9]/g, ""));
    }
    if (!Number.isFinite(amount)) return "—";
    return numberFormat.format(amount) + " FCFA";
  }

  root.SPFormatXof = formatXof;
})(typeof window !== "undefined" ? window : globalThis);
