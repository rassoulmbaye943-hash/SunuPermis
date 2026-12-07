/* SunuPermis — balises et repères visuels ajoutés à la bibliothèque. */
(function () {
  function svg(body, viewBox) {
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (viewBox || "0 0 120 220") + '">' +
      '<rect width="100%" height="100%" fill="#fff"/>' + body + '</svg>'
    );
  }
  var balises = [
    { id:"balise-repere-01", code:"BAL-001", nom:"Balise de repérage — modèle 1", body:'<path d="M35 12 60 2 85 12V210H35Z" fill="#fff" stroke="#888"/><rect x="36" y="38" width="48" height="28" fill="#bdbdbd"/>' },
    { id:"balise-repere-02", code:"BAL-002", nom:"Balise de repérage — modèle 2", body:'<path d="M35 12 60 2 85 12V210H35Z" fill="#fff" stroke="#888"/><path d="M36 12 60 2 84 12V38H36Z" fill="#df0015"/><rect x="36" y="38" width="48" height="28" fill="#bdbdbd"/>' },
    { id:"balise-repere-03", code:"BAL-003", nom:"Balise de repérage — modèle 3", body:'<path d="M35 12 60 2 85 12V210H35Z" fill="#fff" stroke="#888"/><rect x="36" y="38" width="48" height="28" fill="#df0015"/>' },
    { id:"balise-repere-04", code:"BAL-004", nom:"Balise de repérage — modèle 4", body:'<rect x="38" y="2" width="44" height="216" fill="#e7ffff"/><path d="M40 47 79 25V58L40 80Z" fill="#111"/><path d="M53 49 66 42V65L53 72Z" fill="#fff"/>' },
    { id:"balise-repere-05", code:"BAL-005", nom:"Balise de repérage — modèle 5", body:'<path d="M30 18 60 2 90 18V34H30Z M30 56H90V68H30Z M30 84H90V218H30Z" fill="#009944"/>' },
    { id:"balise-repere-06", code:"BAL-006", nom:"Balises à bandes rouges — série", viewBox:"0 0 190 220", body:'<g fill="#fff" stroke="#999"><rect x="3" y="8" width="55" height="204" rx="5"/><rect x="67" y="8" width="55" height="204" rx="5"/><rect x="131" y="8" width="55" height="204" rx="5"/></g><g fill="#df0015"><path d="M4 76 57 52V73L4 97Z M68 76 121 52V73L68 97Z M68 105 121 81V102L68 126Z M68 134 121 110V131L68 155Z M132 68 185 44V65L132 89Z M132 97 185 73V94L132 118Z M132 126 185 102V123L132 147Z M132 155 185 131V152L132 176Z"/></g>' },
    { id:"balise-repere-07", code:"BAL-007", nom:"Balises obliques bleues — série", viewBox:"0 0 100 220", body:'<path d="M18 28 82 0V45L18 73Z M18 101 82 73V118L18 146Z M18 174 82 146V191L18 219Z" fill="#0715e8"/>' },
    { id:"balise-repere-08", code:"BAL-008", nom:"Balise à chevrons bleus", viewBox:"0 0 220 90", body:'<rect x="2" y="8" width="216" height="74" rx="2" fill="#0715e8"/><path d="M20 8 58 45 20 82H45L83 45 45 8ZM78 8 116 45 78 82H103L141 45 103 8ZM136 8 174 45 136 82H161L199 45 161 8Z" fill="#fff"/>' },
    { id:"balise-repere-09", code:"BAL-009", nom:"Balise directionnelle bleue", viewBox:"0 0 120 120", body:'<rect x="4" y="4" width="112" height="112" rx="9" fill="#0715e8"/><path d="M25 15H48V48L91 82 76 101 25 60Z" fill="#fff"/><path d="M67 72 91 43 108 96 55 91Z" fill="#fff"/>' },
    { id:"balise-repere-10", code:"BAL-010", nom:"Cartouche de route N7 — repère 142", viewBox:"0 0 120 150", body:'<path d="M10 38A50 50 0 0 1 110 38V140H10Z" fill="#fff" stroke="#888"/><path d="M10 38A50 50 0 0 1 110 38V48H10Z" fill="#df0015"/><text x="60" y="35" text-anchor="middle" font-family="Arial" font-size="22" font-weight="bold" fill="#fff">N7</text><text x="60" y="92" text-anchor="middle" font-family="Arial" font-size="25" font-weight="bold" fill="#111">142</text>' }
  ];
  balises.forEach(function (item) {
    item.image = svg(item.body, item.viewBox);
    item.cat = "indication";
    item.forme = "image";
    item.signif = "Repère visuel de signalisation. Observer sa forme, ses couleurs et son emplacement dans la situation de conduite.";
    item.exemple = "";
    item.verified = false;
    var actions = {
      "balise-repere-01": "Suis visuellement la balise pour repérer le tracé ou le bord de la route. Maintiens ton véhicule dans la voie et ne dévie pas vers la balise.",
      "balise-repere-02": "Repère la balise et son marquage rouge, puis suis le cheminement indiqué. Reste dans ta voie et évite toute manœuvre brusque.",
      "balise-repere-03": "Utilise la balise comme repère de position; garde une trajectoire régulière et respecte les autres panneaux et marquages présents.",
      "balise-repere-04": "Lis l’orientation du marquage oblique pour identifier le côté signalé. Réduis ta vitesse si nécessaire et suis le tracé de la chaussée sans couper la trajectoire.",
      "balise-repere-05": "Observe le repère vert et son emplacement pour identifier l’itinéraire ou le point de référence. Continue selon les panneaux directionnels et le marquage au sol.",
      "balise-repere-06": "Observe le nombre et l’orientation des bandes rouges pour estimer l’approche du passage à niveau. Ralentis progressivement, redouble de vigilance et respecte les feux, barrières et règles de franchissement.",
      "balise-repere-07": "Suis l’orientation des bandes bleues pour lire le cheminement signalé. Maintiens ta voie et adapte ta trajectoire au tracé réel de la route.",
      "balise-repere-08": "Suis les chevrons dans le sens qu’ils indiquent pour négocier le virage. Réduis ta vitesse avant le virage et reste dans ta voie.",
      "balise-repere-09": "Suis la flèche pour identifier la direction à prendre. Place-toi à l’avance dans la voie appropriée et ne change de direction qu’après avoir vérifié que la manœuvre est sûre.",
      "balise-repere-10": "Lis le numéro de route N7 et le repère kilométrique 142 pour situer ton trajet. Utilise ces indications pour te repérer; elles ne donnent pas à elles seules une priorité ni une autorisation de manœuvre."
    };
    item.comportement = actions[item.id] || "Observe le repère, identifie l’information qu’il fournit et poursuis en respectant la signalisation et le marquage au sol.";
    item.retenir = "Observer les couleurs, les bandes et les flèches ; elles permettent de distinguer les différents repères.";
    delete item.body;
    delete item.viewBox;
  });
  window.PANNEAUX = window.PANNEAUX.concat(balises);
})();
