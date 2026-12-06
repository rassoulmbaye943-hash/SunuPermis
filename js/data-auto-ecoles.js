/*
 * Adaptateur public du catalogue partagé : seules les fiches vérifiées par
 * l'administration sont retournées par l'API. Aucun établissement fictif.
 */
(function (root) {
  "use strict";

  var REGIONS = [
    { id: "dakar", nom: "Dakar" },
    { id: "diourbel", nom: "Diourbel" },
    { id: "fatick", nom: "Fatick" },
    { id: "kaffrine", nom: "Kaffrine" },
    { id: "kaolack", nom: "Kaolack" },
    { id: "kedougou", nom: "Kédougou" },
    { id: "kolda", nom: "Kolda" },
    { id: "louga", nom: "Louga" },
    { id: "matam", nom: "Matam" },
    { id: "saint-louis", nom: "Saint-Louis" },
    { id: "sedhiou", nom: "Sédhiou" },
    { id: "tambacounda", nom: "Tambacounda" },
    { id: "thies", nom: "Thiès" },
    { id: "ziguinchor", nom: "Ziguinchor" },
  ];
  var SELECTION_KEY = "sp_auto_ecole_selection";
  var published = [];

  function slug(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function getRegions() {
    return REGIONS.map(function (region) {
      return { id: region.id.trim(), nom: region.nom };
    });
  }

  function getAll() {
    return published.slice();
  }

  function loadPublic() {
    var base = root.__SP_API && root.__SP_API.cfg ? root.__SP_API.cfg.base : "/";
    return fetch(base + "api/auto-ecoles", { cache: "no-store" }).then(function (response) {
      if (!response.ok) throw new Error("Impossible de charger le catalogue des auto-écoles.");
      return response.json();
    }).then(function (data) {
      var records = data && Array.isArray(data.autoEcoles) ? data.autoEcoles : [];
      published = records
      .filter(function (record) {
        return record && typeof record === "object" && !Array.isArray(record);
      })
      .map(function (record) {
        var regionId = slug(record.regionId || record.regionNom || record.region);
        var region = REGIONS.filter(function (item) {
          return item.id.trim() === regionId;
        })[0];
        var id = String(record.id == null ? "" : record.id).trim();
        var nom = String(record.nom || record.name || "").trim();
        return region && id && nom && record.active !== false && record.disponible !== false
          ? Object.assign({}, record, {
              id: id,
              nom: nom,
              regionId: region.id.trim(),
              regionNom: String(record.regionNom || region.nom),
              ville: String(record.ville || "").trim(),
              adresse: String(record.adresse || "").trim(),
              tarif: typeof record.tarif === "string" ? record.tarif.trim() : "",
            })
          : null;
      })
      .filter(Boolean);
      return getAll();
    });
  }

  function getByRegion(regionId) {
    var key = slug(regionId);
    return getAll().filter(function (school) {
      return school.regionId === key;
    });
  }

  function getById(id) {
    var key = String(id == null ? "" : id);
    return getAll().filter(function (school) {
      return school.id === key;
    })[0] || null;
  }

  function getSelectedId() {
    try {
      return root.localStorage.getItem(SELECTION_KEY) || "";
    } catch (_error) {
      return "";
    }
  }

  function select(id) {
    var school = getById(id);
    if (!school) return false;
    try {
      root.localStorage.setItem(SELECTION_KEY, school.id);
      return true;
    } catch (_error) {
      return false;
    }
  }

  function clearSelection() {
    try {
      root.localStorage.removeItem(SELECTION_KEY);
    } catch (_error) {}
  }

  root.SPAutoEcoles = {
    loadPublic: loadPublic,
    getRegions: getRegions,
    getAll: getAll,
    getByRegion: getByRegion,
    getById: getById,
    getSelectedId: getSelectedId,
    select: select,
    clearSelection: clearSelection,
  };
})(window);
