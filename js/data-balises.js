/* SunuPermis — balises routières et repères kilométriques.
   Désignations et explications harmonisées avec la liste fournie pour la bibliothèque. */
(function () {
  // Source originale déposée dans le dépôt : les cartes affichent des recadrages
  // de cette image, sans redessiner ni modifier les balises.
  var sourceImage = "https://raw.githubusercontent.com/rassoulmbaye943-hash/SunuPermis/main/Capture%20d%27%C3%A9cran%202026-12-06%20235532.png";
  function svg() { return sourceImage; }
  var crops = [
    {x:78,y:75,w:50,h:195},{x:282,y:75,w:50,h:195},
    {x:486,y:75,w:50,h:195},{x:696,y:75,w:45,h:195},
    {x:900,y:75,w:65,h:198},{x:20,y:390,w:162,h:180},
    {x:285,y:382,w:52,h:195},{x:415,y:445,w:195,h:72},
    {x:665,y:430,w:103,h:105},{x:895,y:415,w:85,h:120}
  ];

  var balises = [
    {
      id:"balise-repere-01", code:"J1", nom:"Balise J1 — balise de virage",
      viewBox:"0 0 120 220",
      body:'<ellipse cx="60" cy="18" rx="19" ry="8" fill="#f8f8f8" stroke="#777" stroke-width="2"/><path d="M41 18V194Q60 207 79 194V18" fill="#fff" stroke="#777" stroke-width="2"/><ellipse cx="60" cy="194" rx="19" ry="8" fill="#eee" stroke="#777" stroke-width="2"/>',
      signif:"Poteau cylindrique blanc qui matérialise le tracé extérieur d’un virage peu visible.",
      comportement:"Ralentis avant d’entrer dans le virage, adapte ton allure à sa courbure et suis le tracé de la chaussée. La balise sert de repère visuel : elle ne donne pas une priorité et ne t’autorise pas à couper le virage.",
      reconnaissance:"Cylindre blanc, sans tête rouge : repère implanté à l’extérieur d’un virage.",
      retenir:"J1 = virage. Ralentir avant la courbe et rester dans sa voie."
    },
    {
      id:"balise-repere-02", code:"J1 bis", nom:"Balise J1 bis — balise de virage en zone enneigée",
      viewBox:"0 0 120 220",
      body:'<ellipse cx="60" cy="27" rx="19" ry="8" fill="#df0015" stroke="#777" stroke-width="2"/><path d="M41 27V194Q60 207 79 194V27" fill="#fff" stroke="#777" stroke-width="2"/><ellipse cx="60" cy="194" rx="19" ry="8" fill="#eee" stroke="#777" stroke-width="2"/>',
      signif:"Balise de même fonction que la J1, adaptée aux zones enneigées : son corps est blanc et sa tête rouge pour rester repérable sur la neige.",
      comportement:"Ralentis avant le virage et adapte ta vitesse à la courbe, à l’adhérence et à la visibilité. Repère la balise malgré la neige et conserve une trajectoire régulière sans couper le virage.",
      reconnaissance:"Cylindre blanc surmonté d’une tête rouge : variante de la balise de virage utilisée en zone enneigée.",
      retenir:"J1 bis = virage en zone enneigée. La tête rouge améliore le repérage."
    },
    {
      id:"balise-repere-03", code:"J3", nom:"Balise J3 — balise d’intersection",
      viewBox:"0 0 120 220",
      body:'<path d="M43 8H77V210H43Z" fill="#fff" stroke="#777" stroke-width="2"/><path d="M43 76H77V112H43Z" fill="#df0015"/>',
      signif:"Poteau blanc portant une bande rouge. Il matérialise et rend visible la position d’une intersection.",
      comportement:"Identifie l’intersection et ralentis si la visibilité ou la circulation l’exige. Cherche les panneaux de priorité, les feux et le marquage au sol : la J3 signale l’emplacement de l’intersection, mais ne détermine pas qui est prioritaire.",
      reconnaissance:"Poteau blanc vertical avec une bande rouge transversale.",
      retenir:"J3 = intersection. Elle indique où se trouve le carrefour, pas la règle de priorité."
    },
    {
      id:"balise-repere-04", code:"J6", nom:"Balise J6 — délinéateur",
      viewBox:"0 0 120 220",
      body:'<path d="M43 28Q60 16 77 28V205H43Z" fill="#f8f8f8" stroke="#777" stroke-width="2"/><rect x="39" y="57" width="42" height="30" rx="4" fill="#111"/><rect x="46" y="63" width="28" height="18" rx="2" fill="#eee"/>',
      signif:"Petit poteau implanté en bord de chaussée, équipé d’un dispositif rétroréfléchissant. Il matérialise le guidage et les limites de la chaussée, notamment la nuit.",
      comportement:"Utilise les délinéateurs comme repères pour suivre le bord de la chaussée, surtout la nuit ou dans un virage. Reste dans ta voie et ne te rapproche pas dangereusement du bord.",
      reconnaissance:"Petit poteau de bord de route avec un catadioptre visible lorsqu’il est éclairé par les phares.",
      retenir:"J6 = délinéateur. Il aide à suivre les limites de la chaussée, particulièrement la nuit."
    },
    {
      id:"balise-repere-05", code:"J12", nom:"Balise J12 — balise verte de divergent",
      viewBox:"0 0 120 220",
      body:'<path d="M48 12H72V208H48Z" fill="#009944" stroke="#087438" stroke-width="2"/><path d="M48 64H72V82H48Z" fill="#fff"/><path d="M48 119H72V137H48Z" fill="#fff"/>',
      signif:"Balise verte qui renforce le marquage permanent au niveau d’un divergent, là où les voies se séparent, par exemple à l’approche d’une sortie ou d’une bretelle.",
      comportement:"Anticipe la séparation des voies, lis les flèches et les panneaux directionnels, puis choisis ta voie suffisamment tôt. Ne franchis pas le marquage du divergent et ne coupe pas au dernier moment.",
      reconnaissance:"Balise verte implantée au niveau d’une zone où les voies se séparent.",
      retenir:"J12 = divergent. Elle rend la séparation des voies plus visible : choisis ta direction à temps."
    },
    {
      id:"balise-repere-06", code:"J10", nom:"Balises J10 — présignalisation d’un passage à niveau",
      viewBox:"0 0 300 220",
      body:'<g fill="#fff" stroke="#777" stroke-width="2"><rect x="5" y="8" width="86" height="204" rx="3"/><rect x="107" y="8" width="86" height="204" rx="3"/><rect x="209" y="8" width="86" height="204" rx="3"/></g><g fill="#df0015"><path d="M7 49 89 17V40L7 72Z M7 105 89 73V96L7 128Z M7 161 89 129V152L7 184Z"/><path d="M109 77 191 45V68L109 100Z M109 133 191 101V124L109 156Z"/><path d="M211 105 293 73V96L211 128Z"/></g>',
      signif:"Ensemble de trois balises blanches à bandes rouges obliques annonçant un passage à niveau. Elles indiquent la distance restante : trois bandes = 150 m, deux bandes = 100 m, une bande = 50 m.",
      comportement:"À l’approche de ces balises, réduis progressivement ta vitesse et augmente ta vigilance. Prépare-toi à t’arrêter si un train approche, si les feux rouges clignotent, si la sonnerie retentit ou si les barrières se ferment. Ne t’engage jamais si tu risques de rester immobilisé sur les voies.",
      reconnaissance:"Trois balises successives : celle à trois bandes annonce 150 m, celle à deux bandes 100 m et celle à une bande 50 m du passage à niveau.",
      retenir:"J10 = passage à niveau. 3 bandes : 150 m ; 2 bandes : 100 m ; 1 bande : 50 m."
    },
    {
      id:"balise-repere-07", code:"J13", nom:"Balise J13 — balise d’obstacle",
      viewBox:"0 0 160 140",
      body:'<path d="M25 12H135L150 112H10Z" fill="#fff" stroke="#555" stroke-width="2"/><path d="M28 14H52L22 112H10Z M77 14H101L71 112H47Z M126 14H135L150 72L138 112H120Z" fill="#0878c9"/>',
      signif:"Balise de forme trapézoïdale à bandes obliques alternativement bleues et blanches. Elle rend visible un obstacle situé à proximité de la chaussée, comme une pile de pont, un muret ou un poteau.",
      comportement:"Repère l’obstacle, ralentis si nécessaire et adapte ta trajectoire pour t’en écarter en toute sécurité. Vérifie l’espace disponible et les usagers venant en sens inverse avant de te déporter.",
      reconnaissance:"Panneau trapézoïdal avec bandes obliques alternées bleues et blanches, placé sur ou près de l’obstacle.",
      retenir:"J13 = obstacle proche de la chaussée. Rends-toi visible, ralentis et contourne seulement si l’espace est libre."
    },
    {
      id:"balise-repere-08", code:"J4", nom:"Balise J4 — balise à chevrons de virage",
      viewBox:"0 0 220 100",
      body:'<rect x="2" y="5" width="216" height="90" rx="2" fill="#0878c9" stroke="#07558f" stroke-width="2"/><path d="M28 16 70 50 28 84H57L99 50 57 16Z" fill="#fff"/><path d="M103 16 145 50 103 84H132L174 50 132 16Z" fill="#fff"/>',
      signif:"Panneau bleu portant un ou plusieurs chevrons blancs. Il balise un virage ; les chevrons indiquent le sens de la courbe.",
      comportement:"Réduis ta vitesse avant le virage, suis le sens indiqué par les chevrons et reste dans ta voie. Ne coupe pas la courbe et évite tout dépassement si la visibilité est insuffisante.",
      reconnaissance:"Panneau bleu rectangulaire portant un ou plusieurs chevrons blancs orientés dans le sens du virage.",
      retenir:"J4 = chevrons de virage. Leur orientation indique le sens de la courbe."
    },
    {
      id:"balise-repere-09", code:"J5", nom:"Balise J5 — tête d’îlot",
      viewBox:"0 0 120 120",
      body:'<rect x="4" y="4" width="112" height="112" rx="2" fill="#0878c9"/><path d="M25 20H49V58H91V82H25Z" fill="#fff"/><path d="M72 45 96 70 72 95V78H52V62H72Z" fill="#fff"/>',
      signif:"Carré bleu portant une flèche blanche coudée. Il signale la tête d’un îlot séparateur ou l’origine d’un terre-plein et indique le côté de contournement.",
      comportement:"Contourne l’îlot du côté indiqué par la flèche. Ralentis à son approche, garde ta trajectoire du côté autorisé et ne passe pas sur l’îlot ni à contre-sens.",
      reconnaissance:"Carré bleu avec une flèche blanche coudée, placé au nez d’un îlot ou à l’origine d’un terre-plein.",
      retenir:"J5 = tête d’îlot. La flèche indique le côté par lequel contourner l’îlot."
    },
    {
      id:"balise-repere-10", code:"Repère kilométrique", nom:"Borne kilométrique — route nationale N7, kilomètre 142",
      viewBox:"0 0 120 150",
      body:'<path d="M10 38A50 50 0 0 1 110 38V140H10Z" fill="#fff" stroke="#888" stroke-width="2"/><path d="M10 38A50 50 0 0 1 110 38V48H10Z" fill="#df0015"/><text x="60" y="35" text-anchor="middle" font-family="Arial" font-size="22" font-weight="bold" fill="#fff">N7</text><text x="60" y="92" text-anchor="middle" font-family="Arial" font-size="25" font-weight="bold" fill="#111">142</text>',
      signif:"Repère de localisation, et non une balise de la série J. Sur la route nationale N7, N7 désigne le numéro de la route et 142 indique le kilomètre 142 depuis l’origine du repérage de cette route.",
      comportement:"Lis le numéro de la route et le kilométrage pour situer précisément ta position. En cas de panne ou d’accident, communique ces indications aux secours. Ce repère ne donne aucune priorité et n’impose aucune manœuvre.",
      reconnaissance:"Cartouche portant N7 et le nombre 142 : numéro de la route nationale et repère kilométrique.",
      retenir:"N7 = numéro de la route nationale ; 142 = repère du kilomètre 142. Ce n’est pas une balise J."
    }
  ];

  balises.forEach(function (item, index) {
    item.image = svg();
    item.crop = crops[index];
    item.cat = "indication";
    item.forme = "image";
    item.exemple = "";
    item.verified = true;
    delete item.body;
    delete item.viewBox;
  });
  window.PANNEAUX = window.PANNEAUX.concat(balises);
})();
