/* ===================================================================
   SunuPermis — banque de contenu de démonstration.
   Les règles marquées "verified:true" s'appuient sur la Loi n°2002-30
   portant Code de la route du Sénégal et son décret d'application
   n°2004-13 du 19 janvier 2004. Les règles marquées "verified:false"
   sont des pratiques usuelles à FAIRE CONFIRMER auprès de l'ANASER, de
   la Direction des Transports Terrestres ou d'une auto-école agréée.
   IMPORTANT : un nouveau Code de la route est en préparation au Sénégal
   (permis à points, vidéo-verbalisation), avec une entrée en vigueur
   visée pour le premier semestre 2026 selon les déclarations du
   ministère des Transports terrestres et aériens. Les règles décrites
   ici pourront donc évoluer.
   =================================================================== */

var SOURCES = [
  {id:'loi-2002-30', label:'Loi n°2002-30 du 24 décembre 2002 portant Code de la route (partie législative)'},
  {id:'decret-2004', label:'Décret n°2004-13 du 19 janvier 2004 fixant les règles d’application de la Loi n°2002-30 (partie réglementaire)'},
  {id:'anaser', label:'Agence Nationale de la Sécurité Routière (ANASER) — communications publiques'},
  {id:'senegal-services', label:'Portail officiel senegalservices.sn — démarches du permis de conduire'},
  {id:'convention-vienne', label:'Cadre international de la Convention de Vienne sur la signalisation routière (1968), dont s’inspirent de nombreux pays francophones — référence de forme générale, ne remplace pas une confirmation locale pour le Sénégal'},
  {id:'reforme-2026', label:'Annonce gouvernementale (ministère des Transports terrestres et aériens, 2026) d’un nouveau Code de la route sénégalais — permis à points, vidéo-verbalisation — visant une entrée en vigueur au premier semestre 2026'},
  {id:'senboutique', label:'Sen Boutique Sécurité — fournisseur sénégalais de panneaux de signalisation routière physiques livrés au Sénégal (catalogue commercial, preuve d’usage local réel — pas un texte de loi)'},
  {id:'temoignage-local', label:'Signalé par un utilisateur du site résidant au Sénégal, qui rapporte observer ce panneau régulièrement sur place — témoignage individuel non vérifié de façon indépendante'},
  {id:'pdf-signaux-routiers', label:'PDF détaillé de signalisation fourni par l’utilisateur — source des 172 panneaux uniques et de leurs significations dans cette bibliothèque'},
  {id:'pdf-passage-niveau-2026-09-26', label:'Nouveau PDF de 4 pages fourni le 26 septembre 2026 — source des 4 panneaux supplémentaires de passage à niveau'}
];

var QUIZ_BANK = [
  {
    "theme": "panneaux",
    "q": "Que signifie un panneau triangulaire à bordure rouge ?",
    "rep": [
      "Une obligation",
      "Un danger à venir",
      "Une interdiction",
      "Une indication utile"
    ],
    "correct": 1,
    "exp": "La forme triangulaire à bordure rouge annonce un danger sur la chaussée.",
    "verified": true,
    "source": "decret-2004",
    "woQ": "Lan la màndarga bu am formu triàngël te am borduuru xonq di tekki?",
    "woRep": [
      "Lu nga war a def",
      "Njàqare bu ci kanam",
      "Li ñu tere",
      "Xibaar bu am njariñ"
    ],
    "woExp": "Màndarga bu am formu triàngël te borduuru xonq day yëgle nguy ci yoon wi."
  },
  {
    "theme": "panneaux",
    "q": "Un panneau rond à fond bleu indique généralement…",
    "rep": [
      "Une interdiction",
      "Une obligation",
      "Un simple conseil",
      "Une fin de zone"
    ],
    "correct": 1,
    "exp": "Les panneaux ronds à fond bleu imposent une obligation (direction, piste cyclable, etc.).",
    "verified": true,
    "source": "decret-2004",
    "woQ": "Màndarga bu wër te am fond bu bul day firndeel lu…",
    "woRep": [
      "Tere",
      "Lu war",
      "Ndigal rekk",
      "Jeexitalu benn zon"
    ],
    "woExp": "Màndarga yu wër te am fond bu bul dañuy digle lu war a def (jëmaleek benn wet, yoonu vélo, ak yeneen)."
  },
  {
    "theme": "panneaux",
    "q": "Un panneau rond à bordure rouge avec un symbole barré signifie…",
    "rep": [
      "Obligation",
      "Danger",
      "Interdiction",
      "Priorité"
    ],
    "correct": 2,
    "exp": "Le cercle à bordure rouge exprime une interdiction.",
    "verified": true,
    "source": "loi-2002-30",
    "woQ": "Màndarga bu wër te am borduuru xonq, bu am màndarga bu ñu xañ, day tekki…",
    "woRep": [
      "Lu war",
      "Njàqare",
      "Tere",
      "Njëkkal"
    ],
    "woExp": "Màndarga bu wër te am borduuru xonq day firndeel tere."
  },
  {
    "theme": "panneaux",
    "q": "Quelle est la forme du panneau STOP ?",
    "rep": [
      "Triangle",
      "Cercle",
      "Octogone",
      "Losange"
    ],
    "correct": 2,
    "exp": "Le panneau STOP a une forme d’octogone unique, reconnaissable même de dos.",
    "verified": true,
    "source": "loi-2002-30",
    "woQ": "Pàneel STOP bi am na ban melokaan?",
    "woRep": [
      "Triàngal",
      "Sërkël",
      "Oktogon",
      "Losàns"
    ],
    "woExp": "Pàneel STOP bi am na melokaan oktogon bu kenn desul, moo tax ñu man koo xàmmee sax buñu ko gisee ci gannaaw."
  },
  {
    "theme": "panneaux",
    "q": "Un panneau annonçant une école signale surtout…",
    "rep": [
      "Un radar fixe",
      "Un risque de traversée d’enfants",
      "Une interdiction de circuler",
      "Un péage"
    ],
    "correct": 1,
    "exp": "Ce panneau prévient d’un risque accru de traversée de jeunes enfants.",
    "verified": false,
    "source": null,
    "woQ": "Pàneel buy yëgle ne ekool am na fi, lu mu gën a fàttali mooy…",
    "woRep": [
      "Radar bu sax ci benn bérab",
      "Risik bu xale yi di jàll",
      "Tereb liik",
      "Fayukaayu yoon"
    ],
    "woExp": "Pàneel bii dafay artu ne xale yu ndaw yi mën nañu gën a bari di jàll."
  },
  {
    "theme": "panneaux",
    "q": "Le panneau « cédez le passage » a la forme…",
    "rep": [
      "D’un triangle pointe en haut",
      "D’un triangle pointe en bas",
      "D’un cercle",
      "D’un rectangle"
    ],
    "correct": 1,
    "exp": "Le triangle inversé (pointe vers le bas) signale l’obligation de céder le passage.",
    "verified": true,
    "source": "loi-2002-30",
    "woQ": "Pàneel « joxal yoon » bi am na melokaan…",
    "woRep": [
      "Triàngal bu kemam jëm kaw",
      "Triàngal bu kemam jëm suuf",
      "Sërkël",
      "Wàll"
    ],
    "woExp": "Triàngal bi kemam jëm suuf dafay tekki ne war nga jox yoon."
  },
  {
    "theme": "panneaux",
    "q": "Un panneau bleu rectangulaire indique en général…",
    "rep": [
      "Un danger imminent",
      "Une information ou une indication utile",
      "Une interdiction stricte",
      "Une priorité absolue"
    ],
    "correct": 1,
    "exp": "Les panneaux rectangulaires bleus servent surtout à indiquer (parkings, passages piétons, services).",
    "verified": false,
    "source": null,
    "woQ": "Màndarga bu bulu te ñu def ko rektàng dafay wone lu…",
    "woRep": [
      "Jafe-jafe bu jege lool",
      "Xibaar walla tegtal bu am solo",
      "Tere bu sax",
      "Jiitu gu mat sëkk"
    ],
    "woExp": "Màndarga yu rektàng yi te bulu dañuy ëpp di joxe tegtal (barab yi ñuy parké, yoonu jaarukaay yi, ak sarwiis yi)."
  },
  {
    "theme": "priorites",
    "q": "En l’absence de tout panneau, à une intersection, qui est prioritaire ?",
    "rep": [
      "Le véhicule le plus rapide",
      "Le véhicule venant de la droite",
      "Le plus gros véhicule",
      "Celui qui klaxonne en premier"
    ],
    "correct": 1,
    "exp": "La priorité à droite s’applique par défaut si aucune signalisation ne l’écarte.",
    "verified": true,
    "source": "loi-2002-30",
    "woQ": "Su amul benn màndarga, ci benn jàllukaay, ban woto moo jiitu ?",
    "woRep": [
      "Woto bi gën a gaaw",
      "Woto bi jóge ci ndeyjoor",
      "Woto bi gën a mag",
      "Ki jëkk a sonal klakson"
    ],
    "woExp": "Su amul màndarga buy soppi yoon wi, woto bi jóge ci ndeyjoor moo jiitu."
  },
  {
    "theme": "priorites",
    "q": "Au panneau STOP, que faut-il faire ?",
    "rep": [
      "Ralentir fortement",
      "S’arrêter complètement puis repartir si la voie est libre",
      "S’arrêter uniquement s’il y a un véhicule visible",
      "Klaxonner puis avancer"
    ],
    "correct": 1,
    "exp": "L’arrêt doit être total, même si la voie semble libre.",
    "verified": true,
    "source": "loi-2002-30",
    "woQ": "Bu fekkee ne gis nga panneau STOP, lan nga war a def?",
    "woRep": [
      "Wàññi gaawtéef lool",
      "Taxaw bu mat sëkk, ba noppi demaat su yoon wi leer",
      "Taxaw rekk su fekkee ne am na oto gu feeñ",
      "Wuutal klaxon bi, ba noppi jëm kanam"
    ],
    "woExp": "War nga taxaw bu mat sëkk, doonte yoon wi mel ni kenn nekkul ci."
  },
  {
    "theme": "priorites",
    "q": "Dans un giratoire (rond-point), qui est généralement prioritaire ?",
    "rep": [
      "Les véhicules qui entrent dans l’anneau",
      "Les véhicules déjà engagés dans l’anneau",
      "Les deux-roues uniquement",
      "Aucune règle ne s’applique"
    ],
    "correct": 1,
    "exp": "Sauf signalisation différente, les véhicules déjà présents dans l’anneau ont la priorité sur ceux qui s’y engagent.",
    "verified": false,
    "source": null,
    "woQ": "Ci rond-point bi, ñan ñoo ëpp solo ci jiitu ?",
    "woRep": [
      "Oto yi di dugg ci rond-point bi",
      "Oto yi nekk ba noppi ci rond-point bi",
      "Moto ak vélo yi rekk",
      "Amul benn yoon bu jëfandikoo"
    ],
    "woExp": "Su amul màndarga buy wax leneen, oto yi nekk ba noppi ci rond-point bi ñoo jiitu ci oto yi di dugg ci moom."
  },
  {
    "theme": "priorites",
    "q": "Que faire face à un véhicule de police ou de pompiers en intervention (avertisseurs actionnés) ?",
    "rep": [
      "Accélérer pour libérer la voie plus vite",
      "Se rabattre et faciliter son passage, au besoin en s’arrêtant",
      "L’ignorer si l’on est déjà engagé",
      "Le dépasser rapidement"
    ],
    "correct": 1,
    "exp": "Le conducteur doit céder immédiatement la priorité à ces véhicules et faciliter leur passage.",
    "verified": true,
    "source": "decret-2004",
    "woQ": "Lan nga war a def bu oto polisi walla pompiye di liggéey, te sirène yi tàqal?",
    "woRep": [
      "Gaawtal ngir ubbi yoon wi",
      "Jël ci wet te may ko mu jaar, bu soobee sax taxaw",
      "Bul ko faale su fekkee ne danga tàmbali jaar",
      "Jàll ko gaaw"
    ],
    "woExp": "Dawalkat bi war na ci saa si may oto yooyu yoon, te dimbali leen ñu jaar."
  },
  {
    "theme": "priorites",
    "q": "À un passage à niveau sans barrière, que doit faire le conducteur ?",
    "rep": [
      "S’engager sans ralentir",
      "S’assurer qu’aucun train n’approche avant de s’engager",
      "Klaxonner puis avancer",
      "Attendre systématiquement 5 minutes"
    ],
    "correct": 1,
    "exp": "L’usager doit s’assurer qu’il peut traverser en toute sécurité avant de s’engager.",
    "verified": true,
    "source": "decret-2004",
    "woQ": "Ci bérab bu yoon wi jaar ci rel te amul barrière, lan la dawalkat bi war a def?",
    "woRep": [
      "Dugg ci te bañ a waññi gaawug dox",
      "Wóotalu ne amul tren buy jege, bala ngay dugg ci",
      "Wuutal ak klaxon, ba noppi dem",
      "Xaar saa su nekk 5 minutes"
    ],
    "woExp": "Ki jëfandikoo yoon wi war na wóotalu ne man na jaar ci kaaraange, bala muy dugg ci."
  },
  {
    "theme": "vitesse",
    "q": "Quelle est la vitesse maximale généralement autorisée en agglomération au Sénégal ?",
    "rep": [
      "30 km/h",
      "50 km/h",
      "70 km/h",
      "90 km/h"
    ],
    "correct": 1,
    "exp": "Sauf indication contraire, la vitesse est limitée à 50 km/h en agglomération.",
    "verified": true,
    "source": "anaser",
    "woQ": "Lan mooy gaawug dox bi ñu gën a maye ci biir dëkk yi ci Senegaal?",
    "woRep": [
      "30 km/h",
      "50 km/h",
      "70 km/h",
      "90 km/h"
    ],
    "woExp": "Su amul benn misaal buy wax leneen, gaawug dox bi mooy 50 km/h ci biir dëkk yi."
  },
  {
    "theme": "vitesse",
    "q": "Hors agglomération, sur route nationale, la vitesse est généralement limitée à…",
    "rep": [
      "50 km/h",
      "70 km/h",
      "environ 90 km/h (selon signalisation)",
      "150 km/h"
    ],
    "correct": 2,
    "exp": "Les sources s’accordent sur une limite autour de 90 km/h hors agglomération, la signalisation locale faisant foi.",
    "verified": false,
    "source": null,
    "woQ": "Gannaaw dëkk bi, ci yoonu réew, gaawug dox bi ñu gën a maye mooy…",
    "woRep": [
      "50 km/h",
      "70 km/h",
      "lu jege 90 km/h (ci li misaal yi wone)",
      "150 km/h"
    ],
    "woExp": "Li ñu bind ci barabi xibaar yi dafay méngoo ci ni gaawug dox bi tollu ci lu jege 90 km/h gannaaw dëkk bi. Waaye li misaal yi ci bérab boobu wone moo war a toppu."
  },
  {
    "theme": "vitesse",
    "q": "Un conducteur doit adapter sa vitesse…",
    "rep": [
      "Uniquement selon la limite affichée",
      "Selon la limite affichée ET les conditions de circulation/visibilité",
      "Uniquement selon son ressenti",
      "Selon la vitesse des autres véhicules"
    ],
    "correct": 1,
    "exp": "La vitesse doit toujours être adaptée aux conditions réelles, même en dessous de la limite affichée.",
    "verified": true,
    "source": "decret-2004",
    "woQ": "Ku toog ci oto war na dëppale gaawug doxam ak…",
    "woRep": [
      "Li misaal bi rekk wone",
      "Li misaal bi wone AK anam yi yoon bi tollu (doxinug oto yi/ni nit man a gis)",
      "Li mu yëg ci boppam rekk",
      "Gaawug dox gaari yeneen yi"
    ],
    "woExp": "War nañu saa su nekk dëppale gaawug dox ak anam yi yoon bi tollu, doonte gaawug dox bi weesuul li misaal bi wone."
  },
  {
    "theme": "vitesse",
    "q": "Aux abords d’une école signalée, il est recommandé de circuler…",
    "rep": [
      "À la vitesse normale d’agglomération",
      "Très nettement ralenti (de l’ordre de 30 km/h)",
      "Plus vite pour dégager la zone",
      "Sans changement particulier"
    ],
    "correct": 1,
    "exp": "Une réduction de vitesse marquée est attendue aux abords des établissements scolaires.",
    "verified": false,
    "source": null,
    "woQ": "Ci wetu ekool bi ñu màndargaal, dees na laa digal nga dox…",
    "woRep": [
      "Ci gaawug dëkk bi, ni ñu faral di doxe",
      "Wàññi gaaw gi lool (ñu toll ci 30 km/h)",
      "Gaawal ngir génn ci barab bi",
      "Do not soppi dara"
    ],
    "woExp": "Dees na laaj ñu wàññi gaawug oto bi lool ci wetu ekool yi."
  },
  {
    "theme": "securite",
    "q": "La ceinture de sécurité à l’avant est…",
    "rep": [
      "Facultative en ville",
      "Obligatoire",
      "Recommandée seulement la nuit",
      "Obligatoire uniquement sur autoroute"
    ],
    "correct": 1,
    "exp": "Le port de la ceinture est obligatoire pour les occupants des places avant.",
    "verified": true,
    "source": "anaser",
    "woQ": "Ceinture de sécurité bi ci kanam…",
    "woRep": [
      "Duñu ko war ci dëkk bi",
      "War nañu ko sol",
      "Dees na ko digal rekk guddi",
      "War nañu ko sol rekk ci autoroute"
    ],
    "woExp": "Nit ñi toog ci palaas yi ci kanam, war nañu sol ceinture de sécurité bi."
  },
  {
    "theme": "securite",
    "q": "L’usage du téléphone tenu en main au volant est…",
    "rep": [
      "Autorisé à faible vitesse",
      "Interdit",
      "Autorisé si la conversation est brève",
      "Toléré en cas d’embouteillage"
    ],
    "correct": 1,
    "exp": "L’usage du téléphone sans kit mains-libres est interdit au volant.",
    "verified": true,
    "source": "anaser",
    "woQ": "Jëfandikoo telefon bi nga téye ci loxo, boo dee doxal oto, …",
    "woRep": [
      "Ñu ngi ko may su gaaw gi néewee",
      "Ñu ngi ko tere",
      "Ñu ngi ko may su wax ji gàtt rekk",
      "Ñu ngi ko nangu su oto yi taxawoo"
    ],
    "woExp": "Ñu ngi tere jëfandikoo telefon ci doxal oto, bu fekkee ne amul kit mains-libres."
  },
  {
    "theme": "securite",
    "q": "Quel est le rôle de l’ABS ?",
    "rep": [
      "Augmenter la vitesse maximale",
      "Éviter le blocage des roues au freinage",
      "Réduire la consommation de carburant",
      "Éclairer davantage la route"
    ],
    "correct": 1,
    "exp": "L’ABS empêche le blocage des roues pour conserver la maîtrise directionnelle en freinage d’urgence.",
    "verified": false,
    "source": null,
    "woQ": "Lan mooy liggéeyu ABS?",
    "woRep": [
      "Yokk gaawu bu ëpp",
      "Tere rou yi ñu tëj bi nga freine",
      "Wàññi njàngum carburant",
      "Leeral yoon wi gën a bari"
    ],
    "woExp": "ABS dafay tere rou yi ñu tëj, ngir nga mën a jiite oto bi bu ngay freine ci lu gaaw."
  },
  {
    "theme": "securite",
    "q": "La distance de sécurité sert principalement à…",
    "rep": [
      "Faire plaisir au conducteur suivant",
      "Pouvoir s’arrêter sans percuter le véhicule qui précède",
      "Économiser du carburant",
      "Éviter les contrôles radar"
    ],
    "correct": 1,
    "exp": "Elle garantit un espace suffisant pour s’arrêter en cas de freinage brusque du véhicule précédent.",
    "verified": false,
    "source": null,
    "woQ": "Diggante kaaraange bi, lu ëpp, lu lañu koy soxla?",
    "woRep": [
      "Ngir neexal doorkat bi topp ci ginnaaw",
      "Ngir man a taxaw te bañ a daanu ci oto bi jiitu",
      "Ngir wàññi njàngum carburant",
      "Ngir moytu kontrollu radar"
    ],
    "woExp": "Diggante boobu dafay may nga am barab bu doy ngir taxaw, bu oto bi jiitu la freinee ci lu gaaw."
  },
  {
    "theme": "securite",
    "q": "Conduire sous l’emprise de l’alcool est…",
    "rep": [
      "Toléré en dessous d’un certain seuil non précisé par les textes courants",
      "Totalement autorisé",
      "Sans conséquence pénale",
      "Recommandé d’éviter uniquement de nuit"
    ],
    "correct": 0,
    "exp": "La conduite en état d’ivresse est sanctionnée pénalement ; le seuil précis d’alcoolémie doit être confirmé auprès des autorités, les sources consultées ne le précisant pas clairement.",
    "verified": false,
    "source": null,
    "woQ": "Doxal oto bi nga màndax alkol mooy…",
    "woRep": [
      "Ñu ngi ko maye su alkol ci sa yaram weesuwul benn lim bu yoon yi waxul",
      "Ñu ko maye ci bépp anam",
      "Amul benn mbugal ci yoon",
      "Ñu ngi digle nga moytu ko guddi rekk"
    ],
    "woExp": "Doxal oto bi nga màndax alkol dafa am mbugal ci yoon. Limu alkoolémie bi war a mat, dañu wara ko laaj kilifa yi, ndax li ñu seetoon waxul ko leer."
  },
  {
    "theme": "depassement",
    "q": "Avant de dépasser, un conducteur doit notamment…",
    "rep": [
      "Klaxonner et dépasser immédiatement",
      "Vérifier la visibilité, signaler et s’assurer qu’aucun véhicule n’arrive en face",
      "Dépasser seulement de nuit",
      "Accélérer sans vérifier les rétroviseurs"
    ],
    "correct": 1,
    "exp": "Le dépassement exige une visibilité suffisante et une vérification complète avant de s’engager.",
    "verified": false,
    "source": null,
    "woQ": "Bala muy jàll oto, daanukaay bi war na, ci yeneen yi…",
    "woRep": [
      "Bëpp klaxon te jàll ci saa si",
      "Seet ndax yoon wi leer na, yëgle ni muy jàll, te wóorlu ne amul oto buy ñëw ci kanam",
      "Jàll rekk guddi",
      "Gaawlu te bañ a seet ci mirwaar yi"
    ],
    "woExp": "Ngir jàll oto, war na am gis-gis bu leer te seet bu baax bala ngay tàmbali jàll."
  },
  {
    "theme": "depassement",
    "q": "Le dépassement est interdit notamment…",
    "rep": [
      "Sur ligne droite dégagée",
      "À l’approche d’un sommet de côte à visibilité réduite",
      "Sur autoroute",
      "Quand il n’y a aucun autre véhicule"
    ],
    "correct": 1,
    "exp": "La visibilité insuffisante, comme à l’approche d’un sommet de côte, interdit le dépassement.",
    "verified": true,
    "source": "decret-2004",
    "woQ": "Mënuloo jàll oto, rawatina…",
    "woRep": [
      "Ci yoon wu jub te leer",
      "Bu jegeek kawu yoonu yéeg te gis-gisu yoon wi néew",
      "Ci autoroute",
      "Bu amul benn oto ci yeneen yoon yi"
    ],
    "woExp": "Bu gis-gisu yoon wi néew, mel ni bu jegeek kawu yoonu yéeg, jàll oto tere na."
  },
  {
    "theme": "depassement",
    "q": "Peut-on dépasser un véhicule de secours en intervention (feux et avertisseurs actifs) ?",
    "rep": [
      "Oui, sans restriction",
      "Non, le dépassement est interdit",
      "Oui, uniquement de nuit",
      "Oui, si on klaxonne avant"
    ],
    "correct": 1,
    "exp": "Il est interdit de dépasser les véhicules prioritaires en intervention circulant dans les mêmes conditions.",
    "verified": true,
    "source": "decret-2004",
    "woQ": "Ndax mën nga jàll oto bu ndimbal buy liggéey (feux ak sirène yi di dox) ?",
    "woRep": [
      "Waaw, dara terewul",
      "Déedéet, jàll oto tere na",
      "Waaw, guddi rekk",
      "Waaw, su fekkee nga bëpp klaxon bala"
    ],
    "woExp": "Tere na jàll oto yi am sañ-sañ bu mag te di liggéey, su ñuy dox ci benn yoon ak yaw."
  },
  {
    "theme": "stationnement",
    "q": "Hors agglomération, le stationnement sur la chaussée est…",
    "rep": [
      "Toujours autorisé",
      "Interdit, sauf cas de force majeure",
      "Autorisé la nuit uniquement",
      "Autorisé si les warnings sont allumés"
    ],
    "correct": 1,
    "exp": "Le stationnement hors agglomération est interdit sauf force majeure ou impossibilité de se garer sur l’accotement.",
    "verified": true,
    "source": "decret-2004",
    "woQ": "Ci biti dëkk bi, bàyyi oto ci yoonu oto…",
    "woRep": [
      "Mënees na ko saa su ne",
      "Dees na ko tere, lu dul bu amee xaalis bu kenn manul a moytu",
      "Mënees na ko guddi rekk",
      "Mënees na ko su feux de détresse yi tàkk"
    ],
    "woExp": "Ci biti dëkk bi, dees na tere bàyyi oto, lu dul bu amee xaalis bu kenn manul a moytu walla su manuloo bàyyi oto ci wetu yoon wi."
  },
  {
    "theme": "stationnement",
    "q": "En cas d’arrêt forcé hors agglomération, le conducteur doit…",
    "rep": [
      "Repartir dès que possible sans signaler",
      "Signaler la position du véhicule (par exemple avec un triangle)",
      "Laisser le véhicule sans aucune précaution",
      "Appeler uniquement une dépanneuse"
    ],
    "correct": 1,
    "exp": "La position du véhicule immobilisé doit être signalée aux autres usagers.",
    "verified": true,
    "source": "decret-2004",
    "woQ": "Su oto taxaw ci biti dëkk bi ndax xaalis bu kenn manul a moytu, déwante bi war na…",
    "woRep": [
      "Jëli yoon wi ba ci lu gaaw te bañ a yégle",
      "Yégle fu oto bi taxaw (ci misaal, ak triangle)",
      "Bàyyi oto bi te bañ a def benn waññi",
      "Woo dépanneuse rekk"
    ],
    "woExp": "War nañu yégle ñeneen ñi jëfandikoo yoon wi fu oto bi taxaw."
  },
  {
    "theme": "feux",
    "q": "Un feu orange fixe signifie…",
    "rep": [
      "Accélérer pour passer",
      "S’arrêter, sauf si l’arrêt est impossible en sécurité",
      "Continuer normalement",
      "Céder uniquement aux piétons"
    ],
    "correct": 1,
    "exp": "Le feu orange impose l’arrêt, sauf si le véhicule est trop engagé pour s’arrêter en sécurité.",
    "verified": false,
    "source": null,
    "woQ": "Feu orange bu sax dafay tekki…",
    "woRep": [
      "Gaawal ngir jaar",
      "Taxaw, lu dul su taxaw bi manul a am ci kaaraange",
      "Dem ni ñu ko daan defe",
      "Jox ndimbal rekk ñi dox ci kaw yoon"
    ],
    "woExp": "Feu orange dafay laaj nga taxaw, lu dul su oto bi duggee lool ba taxaw ci kaaraange manul."
  },
  {
    "theme": "feux",
    "q": "Une ligne continue au sol signifie…",
    "rep": [
      "On peut la franchir avec prudence",
      "Le franchissement est interdit",
      "Elle indique un stationnement autorisé",
      "Elle n’a qu’un rôle décoratif"
    ],
    "correct": 1,
    "exp": "Une ligne continue ne doit pas être franchie, notamment pour dépasser.",
    "verified": false,
    "source": null,
    "woQ": "Rënk bu sax ci suuf dafay tekki…",
    "woRep": [
      "Man nañu ko jaar ci kawaru te moytu",
      "Jaar ci kawam tere nañu ko",
      "Mu ngi wone fu ñu man a taxaw",
      "Amul benn solo, rekk ngir taar"
    ],
    "woExp": "Warul ñu jaar ci kawaru rënk bu sax, rawatina ngir weesu woto."
  },
  {
    "theme": "feux",
    "q": "Une ligne discontinue au sol signifie…",
    "rep": [
      "Franchissement interdit en toutes circonstances",
      "Franchissement possible si la manœuvre est sûre",
      "Voie réservée aux bus",
      "Fin de chaussée"
    ],
    "correct": 1,
    "exp": "La ligne discontinue autorise le franchissement lorsque les conditions de sécurité sont réunies.",
    "verified": false,
    "source": null,
    "woQ": "Rënk bu dagg-dagg ci suuf dafay tekki…",
    "woRep": [
      "Jaar ci kawam tere nañu ko saa su nekk",
      "Man nañu jaar ci kawam su maneeñu def manœuvre bi ci kaarange",
      "Yoon wi ñu jagleel bus yi",
      "Jeexitalu yoon"
    ],
    "woExp": "Rënk bu dagg-dagg day may ñu jaar ci kawam bu xaal yi wóor ne man nañu def manœuvre bi ci kaarange."
  },
  {
    "theme": "comportement",
    "q": "Pour conduire un véhicule léger (catégorie B) au Sénégal, l’âge minimum est généralement de…",
    "rep": [
      "16 ans",
      "18 ans",
      "21 ans",
      "25 ans"
    ],
    "correct": 1,
    "exp": "La catégorie B (véhicules légers) est accessible à partir de 18 ans selon les sources consultées.",
    "verified": false,
    "source": "senegal-services",
    "woQ": "Ngir dawal oto bu ndaw (kategori B) ci Senegaal, at mi gën a néew mooy…",
    "woRep": [
      "16 at",
      "18 at",
      "21 at",
      "25 at"
    ],
    "woExp": "Permi kategori B (oto yu ndaw) mën nañu ko jot dale ko ci 18 at, ci li ñu seet."
  },
  {
    "theme": "comportement",
    "q": "L’examen théorique du permis au Sénégal comporte généralement…",
    "rep": [
      "10 questions",
      "25 questions",
      "50 questions",
      "100 questions"
    ],
    "correct": 1,
    "exp": "Selon les guides consultés, l’épreuve théorique compte usuellement 25 questions à choix multiples ; à confirmer auprès de l’auto-école.",
    "verified": false,
    "source": null,
    "woQ": "Nattum xam-xam bi ngir am permis oto ci Senegaal, ci lu ëpp, am na…",
    "woRep": [
      "10 laaj",
      "25 laaj",
      "50 laaj",
      "100 laaj"
    ],
    "woExp": "Ci téere yi ñu seet, nattum xam-xam bi am na ci lu ëpp 25 laaj yu am ay tànneef; waaye oto-école bi moo war a dëggal loolu."
  },
  {
    "theme": "comportement",
    "q": "Conduire un véhicule sans être titulaire du permis correspondant à sa catégorie est…",
    "rep": [
      "Toléré pour un court trajet",
      "Une infraction pénale",
      "Autorisé pendant l’apprentissage sans restriction",
      "Sans conséquence si aucun accident n’a lieu"
    ],
    "correct": 1,
    "exp": "La loi sanctionne pénalement la conduite sans permis valable pour la catégorie du véhicule utilisé.",
    "verified": true,
    "source": "loi-2002-30",
    "woQ": "Dawal oto te amul permis bi méngook kategori oto bi, mooy…",
    "woRep": [
      "Ñu ko nangu su tukki bi gàtt",
      "Tooñ yoon bu mën a am mbugal ci àtte",
      "Ñu maye ko ci jamono jàngale, te amul benn sart",
      "Amul benn jafe-jafe su amul accident"
    ],
    "woExp": "Yoon wi dafay mbugal ci àtte ku dawal oto te amul permis bu dëppook kategori oto bi mu di doxal."
  },
  {
    "theme": "comportement",
    "q": "Un apprenti conducteur qui suit une formation encadrée…",
    "rep": [
      "Commet toujours une infraction",
      "Bénéficie d’une exception prévue par la loi pendant l’apprentissage encadré",
      "Doit déjà avoir un permis",
      "N’a aucune existence légale"
    ],
    "correct": 1,
    "exp": "La loi prévoit une exception pour les personnes qui apprennent à conduire en se conformant à la réglementation applicable.",
    "verified": true,
    "source": "loi-2002-30",
    "woQ": "Ku jàng di joow oto te ñu ngi topp jàngaleem…",
    "woRep": [
      "Dafa sax di def jëf ju tegen yoon",
      "Yoon may na ko lu mu dul ci jamono jàngale bu ñu koy topp",
      "War na ba noppi am permis",
      "Amul benn solo ci yoon"
    ],
    "woExp": "Yoon dafay may ñi jàng joow oto ñu topp ndigali yoon yi, ñu am lu ñu dul ci jamono jàngale bi."
  },
  {
    "theme": "panneaux",
    "q": "Un losange jaune signale généralement…",
    "rep": [
      "Une route à caractère prioritaire",
      "Une interdiction de klaxonner",
      "Un péage",
      "Une aire de repos"
    ],
    "correct": 0,
    "exp": "Le losange jaune indique une route bénéficiant d’un statut prioritaire jusqu’au panneau de fin.",
    "verified": false,
    "source": null,
    "woQ": "Losange bu mboq dafay firndeel lu ëpp…",
    "woRep": [
      "Yoon wu am sañ-sañu jiitu",
      "Tere jëfandikoo klaxon",
      "Péage",
      "Barabu noppalu"
    ],
    "woExp": "Losange bu mboq bi dafay wone ne yoon wi am na sañ-sañu jiitu, ba ci panneau buy firndeel jeexitalam."
  },
  {
    "theme": "panneaux",
    "q": "Un panneau signalant un virage dangereux impose surtout de…",
    "rep": [
      "Accélérer pour le négocier plus vite",
      "Réduire sa vitesse avant d’aborder le virage",
      "Klaxonner en continu",
      "Changer de voie immédiatement"
    ],
    "correct": 1,
    "exp": "Il faut ralentir avant le virage, pas pendant.",
    "verified": true,
    "source": "decret-2004",
    "woQ": "Panneau buy yëgle ne am na virage bu metti, lu war nga def mooy…",
    "woRep": [
      "Gaawal ngir jaar ci moom lu gaaw",
      "Wàññi sa gaawte bala ngay dugg ci virage bi",
      "Jëkkal sax klaxon bi",
      "Soppi yoonu jaar ci saa si"
    ],
    "woExp": "War nga wàññi sa gaawte bala ngay dugg ci virage bi, waaye du bi ngay jaar ci moom."
  },
  {
    "theme": "panneaux",
    "q": "Le panneau « chaussée déformée » prévient d’un risque de…",
    "rep": [
      "Radar automatique",
      "Nids-de-poule ou irrégularités de la route",
      "Verglas",
      "Embouteillage permanent"
    ],
    "correct": 1,
    "exp": "Il annonce une chaussée irrégulière nécessitant prudence et adaptation de la vitesse.",
    "verified": false,
    "source": null,
    "woQ": "Màndarga « yoonu oto bi yàqu-yàqu » dafay artu ci nguy…",
    "woRep": [
      "Radar automatique",
      "Ay xóot ci yoon walla yoonu oto bi yàqu-yàqu",
      "Sedd gu dëgër ci yoon wi",
      "Tàq-tàqute bu sax ci yoon wi"
    ],
    "woExp": "Màndarga bi dafay xamle ne yoonu oto bi am na ay xóot walla yàqu-yàqu. War nga moytu te soppi gaasu oto bi."
  },
  {
    "theme": "panneaux",
    "q": "Un panneau annonçant une traversée d’animaux invite à…",
    "rep": [
      "Ignorer le panneau en ville",
      "Ralentir et rester prêt à s’arrêter",
      "Accélérer pour dégager la zone",
      "Klaxonner longuement sans ralentir"
    ],
    "correct": 1,
    "exp": "La prudence et la réduction de vitesse restent la meilleure réponse à ce risque.",
    "verified": true,
    "source": "decret-2004",
    "woQ": "Panneau buy yëgle jàllug mala yi dafay la ñaax ci…",
    "woRep": [
      "Bul toppal panneau bi ci dëkk bi",
      "Wàññi gaawte te nekk diyaar ngir taxaw",
      "Gaawal ngir génn ci barab bi",
      "Bawal bu yàgg te wàññiwul gaawte"
    ],
    "woExp": "Moytandiku ak wàññi gaawte mooy li gën a baax ngir tontu ci risk bii."
  },
  {
    "theme": "panneaux",
    "q": "Un panneau interdisant l’accès aux deux-roues concerne…",
    "rep": [
      "Uniquement les vélos",
      "Motos et cyclomoteurs",
      "Uniquement les poids lourds",
      "Tous les véhicules sans exception"
    ],
    "correct": 1,
    "exp": "Ce panneau vise spécifiquement les deux-roues motorisés.",
    "verified": false,
    "source": null,
    "woQ": "Panneau bu tere ñaari-roo yi dugg dafay aju ci…",
    "woRep": [
      "Welo yi rekk",
      "Moto ak cyclomoteur yi",
      "Camion yi rekk",
      "Lépp xeetu oto, te kenn du ci des"
    ],
    "woExp": "Panneau bii dafay aju ci ñaari-roo yi am motor rekk."
  },
  {
    "theme": "priorites",
    "q": "Un panneau « fin de priorité » signifie…",
    "rep": [
      "La priorité reprend plus loin",
      "La route perd son statut prioritaire à partir de ce point",
      "Il faut s’arrêter obligatoirement",
      "Aucun véhicule ne peut plus passer"
    ],
    "correct": 1,
    "exp": "À partir de ce panneau, la route n’est plus prioritaire ; les règles habituelles (priorité à droite, etc.) s’appliquent de nouveau.",
    "verified": false,
    "source": null,
    "woQ": "Panneau «jeexitalu priorité» dafay tekki ne…",
    "woRep": [
      "Priorité bi dina dellusi ci kanam",
      "Ca dale ci barab bii, yoon wi amatu priorité",
      "War nañu taxaw ci lu war",
      "Mënatul benn oto jaar"
    ],
    "woExp": "Ca dale ci panneau bii, yoon wi amatu priorité; yoonu yoon yi ñuy topp lu ëpp (priorité ci ndeyjoor, ak yeneen) dañuy dellusi."
  },
  {
    "theme": "priorites",
    "q": "À une intersection avec un feu tricolore fonctionnel, la priorité à droite…",
    "rep": [
      "S’applique quand même en priorité",
      "Est remplacée par l’indication du feu",
      "N’a jamais existé",
      "S’applique uniquement la nuit"
    ],
    "correct": 1,
    "exp": "Le feu tricolore prime sur la règle générale de priorité à droite tant qu’il fonctionne.",
    "verified": true,
    "source": "decret-2004",
    "woQ": "Ci benn croisement bu feu tricolore bi di dox, sañ-sañu jëkk ci ndeyjoor…",
    "woRep": [
      "Dafa sax, moo am solo ci njëkk",
      "Feu bi moo koy wuutu",
      "Mësu am",
      "Dafa am solo guddi rekk"
    ],
    "woExp": "Feu tricolore bi moo gën a am solo ci yoonu jëkk ci ndeyjoor, bu fekkee ne dafay dox."
  },
  {
    "theme": "priorites",
    "q": "S’insérer sur une route depuis une bretelle impose de…",
    "rep": [
      "S’imposer car on est prioritaire",
      "Céder le passage aux véhicules déjà engagés sur la voie principale",
      "Klaxonner puis s’engager",
      "S’arrêter systématiquement sur la bretelle"
    ],
    "correct": 1,
    "exp": "Le véhicule qui s’insère doit s’adapter au trafic déjà engagé sur la voie principale.",
    "verified": false,
    "source": null,
    "woQ": "Dugg ci yoon wi jóge ci benn bretelle dafay laaj nga…",
    "woRep": [
      "Dugal sa bopp ci yoon wi ndax sañ-sañu jëkk nga am",
      "May yoon yi oto yi jàppoon yoon bu mag bi",
      "Moomoo tuut, nga dugg ci yoon wi",
      "Taxaw saa su nekk ci bretelle bi"
    ],
    "woExp": "Oto bi di duggu ci yoon wi war na topp doxalinu oto yi jàppoon yoon bu mag bi."
  },
  {
    "theme": "vitesse",
    "q": "La vitesse doit toujours rester compatible avec…",
    "rep": [
      "La seule limite affichée",
      "La limite affichée et la visibilité, l’état de la route et le trafic",
      "La vitesse du véhicule qui précède uniquement",
      "Le nombre de passagers à bord"
    ],
    "correct": 1,
    "exp": "La limite affichée est un plafond, pas un objectif ; la vitesse réelle doit rester adaptée aux conditions.",
    "verified": true,
    "source": "decret-2004",
    "woQ": "Daw bi war na saa su nekk méngoo ak…",
    "woRep": [
      "Limiit bi ñu wone rekk",
      "Limiit bi ñu wone, li nga man a gis, nekkinu yoon wi ak doxalinu oto yi",
      "Dawinu oto bi jiitu la rekk",
      "Limub gan yi nekk ci oto bi"
    ],
    "woExp": "Limiit bi ñu wone, dafa tolluwaay bu ëppul. Daw bi nga tànn war na méngoo ak xaalis yi."
  },
  {
    "theme": "vitesse",
    "q": "Circuler très en dessous de la vitesse autorisée sans raison peut…",
    "rep": [
      "Être totalement sans conséquence",
      "Gêner la circulation et présenter un risque",
      "Être toujours recommandé par sécurité",
      "Être obligatoire en agglomération"
    ],
    "correct": 1,
    "exp": "Une vitesse anormalement basse sans justification peut elle aussi créer un danger pour la circulation.",
    "verified": false,
    "source": null,
    "woQ": "Dox ci gaaw-gaaw bu néew lool, te amul sabab, mën na…",
    "woRep": [
      "Amul benn jafe-jafe mukk",
      "Jafeel doxalin wi te jur ay risk",
      "Neex a ko def saa su ne ngir kaarange",
      "War nañu ko def ci dëkk bi"
    ],
    "woExp": "Dox ci gaaw-gaaw bu néew lool te amul lu ko waral, mën na itam jur ay danger ci doxalin wi."
  },
  {
    "theme": "vitesse",
    "q": "Par mauvaise visibilité (pluie, poussière), il convient de…",
    "rep": [
      "Maintenir la vitesse autorisée",
      "Réduire sa vitesse sous la limite affichée si nécessaire",
      "Accélérer pour sortir plus vite de la zone",
      "Rouler feux éteints pour économiser la batterie"
    ],
    "correct": 1,
    "exp": "La vitesse doit être réduite en dessous de la limite quand les conditions l’exigent.",
    "verified": true,
    "source": "decret-2004",
    "woQ": "Su gis-gisu néewee (taw, pënd), war nañu…",
    "woRep": [
      "Dox ci gaawaay biñ may",
      "Wàññi sa gaawaay, ba su ko soxlaa wàcci ci suufal lim biñ bind",
      "Gaawal ngir génn ci barab bi lu gaaw",
      "Dox te fekk sa feux yi fey ngir aar batari bi"
    ],
    "woExp": "Su xaalis yi ko soxlaa, war nañu wàññi gaawaay bi ba mu wàcci ci suufal lim biñ bind."
  },
  {
    "theme": "securite",
    "q": "Les enfants doivent voyager…",
    "rep": [
      "Sur les genoux d’un adulte à l’avant",
      "Avec un dispositif de retenue adapté à leur âge/taille",
      "Debout à l’arrière",
      "Sans restriction particulière"
    ],
    "correct": 1,
    "exp": "Un dispositif adapté (siège auto, réhausseur) protège mieux les enfants qu’un maintien manuel.",
    "verified": false,
    "source": null,
    "woQ": "War nañu yóbbu xale yi…",
    "woRep": [
      "Ci kaw cérub mag ci kanam",
      "Ak jumtukaay bu leen tënk bu méngoo ak seen at walla seen tollu",
      "Taxaw ci ginnaaw",
      "Te amul benn sart bu leen jagleel"
    ],
    "woExp": "Jumtukaay bi ñu tëral ci seen tollu, mel ni sièj oto walla réhausseur, moo gën a aar xale yi lu dul jàpp leen ak loxo."
  },
  {
    "theme": "securite",
    "q": "Les feux de détresse (warnings) doivent être utilisés…",
    "rep": [
      "En permanence la nuit",
      "En cas de danger ponctuel ou d’arrêt d’urgence",
      "Pour indiquer un virage",
      "Pour klaxonner à la place"
    ],
    "correct": 1,
    "exp": "Ils signalent un danger ou un arrêt inhabituel, pas un usage permanent.",
    "verified": false,
    "source": null,
    "woQ": "Fe yuuy xëcc (warnings) dañu leen war a jëfandikoo…",
    "woRep": [
      "Guddi gépp",
      "Bu amee musiba mu jot walla bu oto taxawee ci xaalis bu gaaw",
      "Ngir won fu ñuy jëme",
      "Ngir bëgg a wax ak saxaan bi"
    ],
    "woExp": "Ñu ngi yégle musiba walla oto bu taxaw ci anam wu dul woon, waaye duñu leen jëfandikoo saa su nekk."
  },
  {
    "theme": "securite",
    "q": "La fatigue au volant augmente surtout le risque…",
    "rep": [
      "De consommer plus de carburant",
      "D’endormissement et de temps de réaction allongé",
      "De crevaison",
      "De surchauffe moteur"
    ],
    "correct": 1,
    "exp": "La fatigue réduit la vigilance et allonge le temps de réaction, facteur majeur d’accidents.",
    "verified": false,
    "source": null,
    "woQ": "Nakat ci kaw oto day yokk rawatina risku…",
    "woRep": [
      "Jëfandikoo ay gaasolin yu ëpp",
      "Nelaw ci kaw oto ak yàggal waxtu tontu",
      "Tëkk pneu",
      "Tàngal bu ëpp ci motër bi"
    ],
    "woExp": "Nakat day wàññi xelal te yàggal waxtu tontu, loolu am solo lool ci sabab yi di jur aksidaŋ."
  },
  {
    "theme": "securite",
    "q": "Le triangle de présignalisation sert à…",
    "rep": [
      "Décorer le véhicule",
      "Signaler un véhicule immobilisé aux autres usagers",
      "Remplacer les feux de détresse",
      "Indiquer un excès de vitesse"
    ],
    "correct": 1,
    "exp": "Il alerte les autres conducteurs de la présence d’un véhicule arrêté, notamment hors agglomération.",
    "verified": false,
    "source": null,
    "woQ": "Triŋgal bu yégle pénalisasiyoŋ bi, lu mu doon def?",
    "woRep": [
      "Tëral oto bi",
      "Yégle ñeneen ñi ñu gis oto bu taxaw",
      "Wuutu fe yuuy xëcc yi",
      "Wone li ëpp ci gaaw-gaw"
    ],
    "woExp": "Dafa yégle otoy toppandoo yi ne oto taxaw na, rawatina ci biti dëkk."
  },
  {
    "theme": "depassement",
    "q": "Dépasser dans un virage sans visibilité est…",
    "rep": [
      "Autorisé si la route est large",
      "Interdit",
      "Autorisé de nuit uniquement",
      "Autorisé pour les motos seulement"
    ],
    "correct": 1,
    "exp": "Le manque de visibilité dans un virage rend le dépassement interdit et dangereux.",
    "verified": true,
    "source": "decret-2004",
    "woQ": "Jàll ci kanam ci wëccukaay bu gisuloo lu nekk ci kanam…",
    "woRep": [
      "Ñu maye ko su yoon wi yaatu",
      "Ñu tere ko",
      "Ñu maye ko guddi rekk",
      "Ñu maye ko moto yi rekk"
    ],
    "woExp": "Gisuñu lu nekk ci kanam ci wëccukaay bi, moo tax jàll ci kanam tere la te itam lu métti la."
  },
  {
    "theme": "depassement",
    "q": "Après un dépassement, il faut…",
    "rep": [
      "Se rabattre dès que possible en sécurité",
      "Rester sur la voie de dépassement indéfiniment",
      "Accélérer encore plus fort",
      "Freiner brusquement devant le véhicule dépassé"
    ],
    "correct": 0,
    "exp": "Se rabattre en sécurité dès que la distance avec le véhicule dépassé le permet.",
    "verified": false,
    "source": null,
    "woQ": "Gannaaw bi nga rawee oto bi, war nga…",
    "woRep": [
      "Dellu ci sa rëdd ci lu gaaw, bu amee kaarange",
      "Toog ci rëdd gu rawe ba fàww",
      "Yokkati gaas bi lool",
      "Tàqal oto bi bu gaaw ci kanam oto bi nga rawe"
    ],
    "woExp": "Dellu ci sa rëdd ci kaarange, bu diggante bi ak oto bi nga rawe tolloo ci li man."
  },
  {
    "theme": "stationnement",
    "q": "Se garer devant une bouche d’incendie ou un accès de secours est…",
    "rep": [
      "Autorisé si c’est rapide",
      "Interdit",
      "Autorisé la nuit",
      "Toléré en cas de forte affluence"
    ],
    "correct": 1,
    "exp": "Ces accès doivent rester libres pour les secours à tout moment.",
    "verified": false,
    "source": null,
    "woQ": "Taxawal oto ci kanam robine bu ñu jëfandikoo ngir fay safara walla yoonu ndimbal, …",
    "woRep": [
      "Ñu maye ko bu oto bi taxaw lu néew rekk",
      "Ñu tere ko",
      "Ñu maye ko guddi",
      "Ñu ngi ko muñal bu nit ñu baree"
    ],
    "woExp": "Yoon yii dañoo war a des yu ubbeeku saa su ne, ngir ñi di wallu ci xaalis."
  },
  {
    "theme": "stationnement",
    "q": "Le stationnement gênant se caractérise par…",
    "rep": [
      "Un véhicule garé sur une place autorisée",
      "Un véhicule qui empêche la circulation ou l’accès à un endroit",
      "Un véhicule garé de nuit",
      "Un véhicule avec les warnings allumés"
    ],
    "correct": 1,
    "exp": "C’est l’entrave à la circulation ou à un accès qui caractérise le stationnement gênant.",
    "verified": false,
    "source": null,
    "woQ": "Taxawal oto bu jafeeral yoonu dox day mel ni…",
    "woRep": [
      "Oto bu taxaw ci bérab bi ñu maye taxaw",
      "Oto bu taxaw te tere yoonu dox walla dugg ci benn bérab",
      "Oto bu taxaw guddi",
      "Oto bu feux d’urgence yi tàkk"
    ],
    "woExp": "Li koy doon taxawal oto bu jafeeral mooy muy tere yoonu dox walla dugg ci benn bérab."
  },
  {
    "theme": "feux",
    "q": "Un feu clignotant orange à une intersection signifie généralement…",
    "rep": [
      "Arrêt obligatoire strict comme un STOP",
      "Passage autorisé avec prudence accrue",
      "Sens interdit",
      "Fin de route"
    ],
    "correct": 1,
    "exp": "Le clignotant orange invite à une vigilance renforcée plutôt qu’à un arrêt obligatoire de type STOP.",
    "verified": false,
    "source": null,
    "woQ": "Feu orange bu di fenk-fenk ci jàppante yoon yi, lu muy tekki ci lu ëpp solo…",
    "woRep": [
      "Taxaw gu mat sëkk, ni ci STOP",
      "Jàllal ak te moytu lool",
      "Yoon bu ñu tere jàll",
      "Jeexital yoon"
    ],
    "woExp": "Feu orange bu di fenk-fenk dafay woo nit ñi ñu moytu lool, waaye du tekki taxaw gu mat sëkk ni ci STOP."
  },
  {
    "theme": "feux",
    "q": "Une double ligne continue au sol signifie…",
    "rep": [
      "On peut doubler dans un sens",
      "Franchissement interdit dans les deux sens",
      "C’est une zone de stationnement",
      "Cela n’a pas de signification particulière"
    ],
    "correct": 1,
    "exp": "La double ligne continue interdit le franchissement dans les deux sens de circulation.",
    "verified": false,
    "source": null,
    "woQ": "Ñaari rëdd yu sax ci suuf dañuy tekki…",
    "woRep": [
      "Mën nañu jiitu oto ci benn ci ñaari yoon yi",
      "Jàll ci kaw rëdd yi tere nañu ci ñaari xeetu doxalin yi",
      "Bérab la ngir taxaw",
      "Amul benn tekki bu am solo"
    ],
    "woExp": "Ñaari rëdd yu sax dañuy tere jàll ci kaw rëdd yi ci ñaari xeetu doxalin yi."
  },
  {
    "theme": "feux",
    "q": "Un marquage en damier (zébras) au sol indique…",
    "rep": [
      "Une zone à ne pas emprunter ni stationner",
      "Une zone de stationnement gratuite",
      "Un ralentisseur",
      "Une piste cyclable"
    ],
    "correct": 0,
    "exp": "Ce marquage délimite une zone qui doit rester dégagée pour la fluidité et la sécurité de la circulation.",
    "verified": false,
    "source": null,
    "woQ": "Màrk bu mel ni damye (zébras) ci suuf dafay wone…",
    "woRep": [
      "Barab bu kenn warul jaar ci kaw te warul taxawal fa",
      "Barab bu ñu man a taxaw ci te amul fay",
      "Barab bu ñu def ngir wàññi gaawug oto",
      "Yoonu vélo"
    ],
    "woExp": "Màrk bii dafay xàmme barab bu war a nekk féex, ngir doxalin bi gën a leer te aar nit ñi."
  },
  {
    "theme": "comportement",
    "q": "Le renouvellement ou la validité du permis de conduire au Sénégal…",
    "rep": [
      "N’existe pas, le permis est à vie sans aucune démarche",
      "Peut être soumis à des démarches administratives à vérifier",
      "Doit être refait chaque année dans tous les cas",
      "Est automatique sans aucune condition"
    ],
    "correct": 1,
    "exp": "Les modalités précises de validité/renouvellement doivent être vérifiées auprès de la Direction des Transports Terrestres.",
    "verified": false,
    "source": null,
    "woQ": "Yeesalaat walla saxug permi de conduire bi ci Sénégal…",
    "woRep": [
      "Amul, permi bi sax na ba fàww te soxlawul dara",
      "Mën nañu laaj ñu matal ay jëfandikoo yu administratif, waaye war nañu ko seet",
      "War nañu ko defaat at mu nekk ci bépp xaal",
      "Dañu koy yeesalaat ci lu gaaw te amul benn sart"
    ],
    "woExp": "Yoonu dëgg-dëgg yi jëm ci saxug permi bi ak yeesalaat ko, war nañu leen seet ci Direction des Transports Terrestres."
  },
  {
    "theme": "comportement",
    "q": "En cas d’accident matériel léger, un conducteur responsable devrait…",
    "rep": [
      "Quitter les lieux rapidement",
      "S’arrêter, échanger les informations utiles et si besoin établir un constat",
      "Ne rien faire",
      "Négocier en espèces et repartir sans laisser de trace"
    ],
    "correct": 1,
    "exp": "S’arrêter et échanger les informations nécessaires est la base d’un comportement responsable après un accident.",
    "verified": false,
    "source": null,
    "woQ": "Bu aksidaŋ bu néew te yàq alal rekk amee, njiit bi war na…",
    "woRep": [
      "Génn fa gaaw",
      "Taxaw, joxante xibaar yi soxla, te bu waree bind konstaa aksidaŋ bi",
      "Bañ a def dara",
      "Waxtaan ci xaalis te dem te bàyyiwul benn màndarga"
    ],
    "woExp": "Taxaw te joxante xibaar yi soxla mooy liñ war a def ngir wone jikko ju am yitte gannaaw aksidaŋ."
  },
  {
    "theme": "comportement",
    "q": "Le délit de fuite après un accident est…",
    "rep": [
      "Sans conséquence si personne n’est blessé",
      "Une infraction pénalement sanctionnée",
      "Toléré si le trafic est dense",
      "Autorisé si le véhicule est assuré"
    ],
    "correct": 1,
    "exp": "Quitter les lieux d’un accident sans se faire connaître constitue une infraction sanctionnée par la loi.",
    "verified": true,
    "source": "loi-2002-30",
    "woQ": "Daw ci bérab bi aksidaŋ bi amee, te bañ a xamle sa bopp, mooy…",
    "woRep": [
      "Amul dara lu ci topp su kenn dhaawuwul",
      "Jëf ju yoon tere te yoon mën na la ko mbugal",
      "Ñu nangu ko su yoon wi fees",
      "Ñu maye ko su oto bi amee assurance"
    ],
    "woExp": "Génn ci bérab bi aksidaŋ bi amee te bañ a xamle sa bopp, njuumte la te yoon dafay mbugal ko."
  },
  {
    "theme": "manoeuvres",
    "q": "Avant d’effectuer un créneau, il faut notamment…",
    "rep": [
      "Vérifier ses angles morts et signaler son intention",
      "Accélérer fortement dès le début",
      "Couper le moteur",
      "Ne regarder que devant soi"
    ],
    "correct": 0,
    "exp": "La vérification des angles morts et la signalisation de l’intention sont indispensables avant toute manœuvre.",
    "verified": false,
    "source": null,
    "woQ": "Laata ngay parké oto ci diggante ñaari oto, war nga…",
    "woRep": [
      "Seet bérab yi nga mënu gis ci seetu oto bi (angles morts), te won li ngay def",
      "Gaawloo lool ngay tàmbali",
      "Feyy oto bi",
      "Xool rekk li nekk sa kanam"
    ],
    "woExp": "Seet bérab yi nga mënu gis ci seetu oto bi (angles morts) te won li ngay def, lu am solo la laata ngay def manœuvre bu nekk."
  },
  {
    "theme": "manoeuvres",
    "q": "Lors d’une marche arrière, le conducteur doit…",
    "rep": [
      "Se fier uniquement au rétroviseur central",
      "Se retourner et/ou utiliser tous les rétroviseurs disponibles",
      "Accélérer fort pour aller plus vite",
      "Ne pas se soucier des piétons derrière"
    ],
    "correct": 1,
    "exp": "Une bonne visibilité arrière, via les rétroviseurs et en se retournant si besoin, est essentielle en marche arrière.",
    "verified": false,
    "source": null,
    "woQ": "Bu ñuy delloo oto ci ginnaaw, njiitkat bi dafa war…",
    "woRep": [
      "Jàpp ci seetu bi rekk, mi nekk ci diggante oto bi",
      "Dellu seet ci ginnaaw te/ walla jëfandikoo seetu yi mu mana jëfandikoo yépp",
      "Yokk gaas bu baax ngir gaaw",
      "Bañ a faale nit ñi dox ci ginnaawam"
    ],
    "woExp": "Am lu leer nga mana gis ci ginnaaw, jaarale ko ci seetu yi, te dellu seet ci ginnaaw su soxlaa, am solo lool boo demee oto ci ginnaaw."
  },
  {
    "theme": "manoeuvres",
    "q": "Le demi-tour doit être évité…",
    "rep": [
      "Sur une route large et dégagée",
      "Sur une route à circulation dense ou à visibilité réduite",
      "Sur un parking vide",
      "Toujours, en toutes circonstances"
    ],
    "correct": 1,
    "exp": "Le demi-tour est risqué là où la visibilité est réduite ou la circulation dense.",
    "verified": false,
    "source": null,
    "woQ": "Wëlbati yoonu oto bi war nañu ko moytoo…",
    "woRep": [
      "Ci yoon wu yaatu te amul lu ko tënk",
      "Ci yoon wu oto yi bari, walla fa nga mëna gis lu néew",
      "Ci parkings bu neen",
      "Mukk, ci bépp xaalis"
    ],
    "woExp": "Wëlbati yoonu oto bi am nañu ca risk fa nga mëna gis lu néew walla fa oto yi bari."
  },
  {
    "theme": "autoroute",
    "q": "Pour s’insérer sur une voie rapide, il faut utiliser…",
    "rep": [
      "La bande d’arrêt d’urgence",
      "La voie d’accélération pour atteindre une vitesse adaptée",
      "Le klaxon uniquement",
      "Les feux de détresse en continu"
    ],
    "correct": 1,
    "exp": "La voie d’accélération permet de rejoindre la vitesse du trafic avant de s’insérer.",
    "verified": false,
    "source": null,
    "woQ": "Ngir dugg ci yoonu gaaw, lan nga war a jëfandikoo…",
    "woRep": [
      "Bande d’arrêt d’urgence bi",
      "Yoonu yokk gaawte bi, ngir jot gaawte gu méngoo ak gaawte gi ñuy doxal",
      "Klaxon rekk",
      "Feux de détresse yi, di leen tëjewoo"
    ],
    "woExp": "Yoonu yokk gaawte bi dafay may nga jot gaawte gu méngoo ak gaawte gi ñuy doxal, bala ngay dugg ci yoon wi."
  },
  {
    "theme": "autoroute",
    "q": "La bande d’arrêt d’urgence doit être utilisée…",
    "rep": [
      "Pour rouler plus vite que les autres",
      "Uniquement en cas d’urgence réelle",
      "Pour stationner et se reposer",
      "Pour doubler par la droite"
    ],
    "correct": 1,
    "exp": "Elle est réservée aux situations d’urgence (panne, malaise, accident) et non à un usage courant.",
    "verified": false,
    "source": null,
    "woQ": "Bàndu taxaw bu gaaw bi, dañu koy jëfandikoo…",
    "woRep": [
      "Ngir doxal gaaw gën ñeneen yi",
      "Ci xaalu gaaw gu dëgg rekk",
      "Ngir taxaw te noppalu",
      "Ngir jàll ci ndijoor"
    ],
    "woExp": "Bàndu taxaw bu gaaw bi, xaal yu gaaw rekk lañu ko jagleel (oto bu yàqu, malaise, aksidaŋ); duñu ko jëfandikoo ci xaal yu biasa."
  },
  {
    "theme": "autoroute",
    "q": "Sur voie rapide, la distance de sécurité doit être…",
    "rep": [
      "Réduite car la route est dégagée",
      "Augmentée en raison de la vitesse plus élevée",
      "Sans importance",
      "Identique quelle que soit la vitesse"
    ],
    "correct": 1,
    "exp": "Plus la vitesse est élevée, plus la distance de freinage augmente : il faut donc accroître la distance de sécurité.",
    "verified": false,
    "source": null,
    "woQ": "Ci yoon wu gaaw, diggante gu wóor war na…",
    "woRep": [
      "Wàññiku ndax yoon wi leer na",
      "Gën a yaatu ndax gaaw gi ëpp na",
      "Amul solo",
      "Dafa yem lu gaaw gi manee doon"
    ],
    "woExp": "Lu gaaw gi yokkee, lañuy dox ba taxaw itam dafay yokku : kon war nañu yokk diggante gu wóor."
  },
  {
    "theme": "panneaux",
    "q": "Le panneau 5.09 « direction de la route principale » sert à…",
    "rep": [
      "Indiquer la direction suivie par la route prioritaire",
      "Interdire de tourner à droite",
      "Annoncer un poste de secours",
      "Imposer une vitesse minimale"
    ],
    "correct": 0,
    "exp": "La plaque montre la direction de la route principale à suivre dans le carrefour.",
    "verified": false,
    "source": "pdf-signaux-routiers",
    "woQ": "Màndarga 5.09 « jubluwaayu yoon wu am ngëneel » dafay…",
    "woRep": [
      "Wone jubluwaayu yoon wu am ngëneel bi war a topp",
      "Tere wëlbëtu ci ndijoor",
      "Yégle ne fa am na ab postu ndimbal",
      "Digal gaaw-gannaaw gu néew gi war a topp"
    ],
    "woExp": "Tàbbali màndarga bi dafay wone jubluwaayu yoon wu am ngëneel bi war a topp ci rond-point bi."
  },
  {
    "theme": "panneaux",
    "q": "Un panneau rond bleu avec une flèche blanche vers la droite indique…",
    "rep": [
      "Une direction conseillée",
      "Un sens obligatoire vers la droite",
      "Une interdiction de tourner à droite",
      "Une route prioritaire"
    ],
    "correct": 1,
    "exp": "Le disque bleu correspond à une obligation : la direction indiquée doit être suivie.",
    "verified": false,
    "source": "pdf-signaux-routiers",
    "woQ": "Màndarga bu weeru bu baxe te am ab ràññat bu weex buy jublu ci ndijoor, lu muy tekki…",
    "woRep": [
      "Jubluwaay bu ñu digle",
      "Wàll wu ñu war a topp ci ndijoor",
      "Tere wëlbëtu ci ndijoor",
      "Yoon wu am ngëneel"
    ],
    "woExp": "Màndarga bu baxe dafay tekki ne am na lu ñu war a def : war nañu topp jubluwaay bi mu wone."
  },
  {
    "theme": "panneaux",
    "q": "Face à un panneau de chaussée glissante, le conducteur doit surtout…",
    "rep": [
      "Freiner brutalement",
      "Réduire progressivement sa vitesse et éviter les gestes brusques",
      "Accélérer dans le virage",
      "Couper immédiatement le moteur"
    ],
    "correct": 1,
    "exp": "Sur une chaussée glissante, les freinages et changements de direction brusques peuvent provoquer une perte d’adhérence.",
    "verified": false,
    "source": "decret-2004",
    "woQ": "Bu ngeen gis màndarga buy yëgle ne yoon wi dafay ñor, lan moo gën a war a def doorkat bi…",
    "woRep": [
      "Tàyyi oto bi gaaw-gaaw te ci doole",
      "Wàññi gaawaayu oto bi ndank-ndank te moytu jëf yu gaaw",
      "Yokk gaawaayu oto bi ci bëñ bi",
      "Tàq motor bi ci saa si"
    ],
    "woExp": "Ci yoon bu ñor, tàyyi oto bi walla soppi yoonu doxal bu gaaw mën nañu tax oto bi ñàkk jàppoo ak yoon wi."
  },
  {
    "theme": "panneaux",
    "q": "Un panneau indiquant une limitation de vitesse fixe…",
    "rep": [
      "Une vitesse minimale obligatoire",
      "Une vitesse maximale à ne pas dépasser",
      "Une vitesse recommandée sans obligation",
      "Une vitesse réservée aux poids lourds"
    ],
    "correct": 1,
    "exp": "La valeur affichée correspond à la vitesse maximale autorisée jusqu’à une nouvelle indication.",
    "verified": true,
    "source": "loi-2002-30",
    "woQ": "Màndargay yoon buy wone limu gaasu oto bu sax…",
    "woRep": [
      "Gaasu bi gën a néew te war nañu ko topp",
      "Gaasu bi gën a réy te waruñu ko weesu",
      "Gaasu bi ñu digal, waaye du lu war",
      "Gaasu bi ñu jagleel oto yu diis"
    ],
    "woExp": "Lim bi ñu wone mooy gaasu bi ñu may, te warul ñu ko weesu ba kera ñu wone beneen lim."
  },
  {
    "theme": "panneaux",
    "q": "Que signifie un panneau de fin d’interdiction de dépasser ?",
    "rep": [
      "Le dépassement redevient possible si les conditions sont sûres",
      "Il faut dépasser immédiatement",
      "La route devient prioritaire",
      "Tous les véhicules doivent s’arrêter"
    ],
    "correct": 0,
    "exp": "La fin de l’interdiction ne dispense jamais de vérifier la visibilité et la sécurité de la manœuvre.",
    "verified": false,
    "source": "pdf-signaux-routiers",
    "woQ": "Lan la màndarga buy wone jeexug tere jàll ci kanam di tekki?",
    "woRep": [
      "Jàll ci kanam mën nañu ko defaat, bu fekkee ne xaalis yi wóor",
      "War nañu jàll ci kanam ci saa si",
      "Yoon wi moo jëkk",
      "Woto yépp war nañu taxaw"
    ],
    "woExp": "Bu tere jàll ci kanam jeexee, war nañu sax seet bu baax li ñu man a gis ak ndax jàll gi amul danger."
  },
  {
    "theme": "priorites",
    "q": "Si un agent de circulation donne une indication contraire au feu, que faut-il suivre ?",
    "rep": [
      "Le feu, toujours",
      "L’indication de l’agent",
      "Le véhicule le plus proche",
      "La priorité à droite"
    ],
    "correct": 1,
    "exp": "Les indications de l’agent chargé de régler la circulation priment sur les feux et panneaux.",
    "verified": false,
    "source": "decret-2004",
    "woQ": "Su jiitekatug liik joxe ndigal ju wuute ak feu bi, lan nga war topp ?",
    "woRep": [
      "Feu bi rekk, saa su ne",
      "Ndigalu jiitekat bi",
      "Woto bi gën jege",
      "Yoonu maye nit ki jóge ndeyjoor"
    ],
    "woExp": "Ndigalu jiitekat bi ñu dénk muy saytu liik moo jiitu feux yi ak màndarga yoon yi."
  },
  {
    "theme": "priorites",
    "q": "En sortant d’un parking ou d’une propriété privée vers la route, le conducteur doit…",
    "rep": [
      "Prendre la priorité s’il arrive le premier",
      "Céder le passage aux usagers déjà sur la route",
      "Klaxonner et s’engager",
      "Attendre uniquement les véhicules venant de gauche"
    ],
    "correct": 1,
    "exp": "Le conducteur qui quitte un lieu privé doit s’assurer de ne gêner aucun usager déjà engagé.",
    "verified": false,
    "source": null,
    "woQ": "Bu soxlaa génn parking walla toolu kër gu ñu séddale, jëm ci yoon, war nga…",
    "woRep": [
      "Jël yoonu jiitu bu fekkee nga ñëw ci kanam",
      "May yoonu ñi nekk ba noppi ci yoon",
      "Bip te dugg ci yoon",
      "Xaar rekk ñaari woto yi jóge càmmooñ"
    ],
    "woExp": "Bu ngay génn ci barab bu ñu séddale, war nga seetlu ba bañ a tere kenn ci ñi nekk ba noppi ci yoon."
  },
  {
    "theme": "priorites",
    "q": "Dans un carrefour sans panneau ni feu, avant de s’engager il faut…",
    "rep": [
      "Regarder uniquement à gauche",
      "Observer toutes les directions et appliquer la priorité à droite",
      "Accélérer pour passer avant les autres",
      "Suivre le véhicule précédent sans vérifier"
    ],
    "correct": 1,
    "exp": "L’observation complète du carrefour est indispensable avant d’appliquer la règle de priorité à droite.",
    "verified": true,
    "source": "loi-2002-30",
    "woQ": "Ci jàkkaarloo yoon yi amul màndarga walla feu, bala ngay dugg, war nga…",
    "woRep": [
      "Xool rekk ci càmmooñ",
      "Xool fépp te topp yoonu maye nit ki jóge ndeyjoor",
      "Gaaw, ngir romb ñi ci sa kanam",
      "Topp woto bi jiitu te bañ a seetlu"
    ],
    "woExp": "War nga xool bu baax jàkkaarloo yoon yi lépp bala ngay topp yoonu maye nit ki jóge ndeyjoor."
  },
  {
    "theme": "securite",
    "q": "Avant de démarrer, le conducteur doit vérifier notamment…",
    "rep": [
      "Uniquement le niveau de carburant",
      "Sa position, ses rétroviseurs, sa ceinture et l’environnement immédiat",
      "Seulement la radio",
      "La couleur du véhicule voisin"
    ],
    "correct": 1,
    "exp": "Une installation correcte et une observation de l’environnement réduisent les risques dès les premiers mètres.",
    "verified": false,
    "source": null,
    "woQ": "Bala muy tàmbali, lan la ki diite oto war a seet, ci biir yeneen?",
    "woRep": [
      "Niw mi rekk",
      "Toogam, rétroviseur yi, ceinture de sécurité bi ak li ko wër ci wetam",
      "Radio bi rekk",
      "Melo oto bi nekk ci wetam"
    ],
    "woExp": "Toog bu jub ci oto bi ak xool li nga wër, dafay wàññi risk yi, dale ci meetar yu njëkk yi."
  },
  {
    "theme": "securite",
    "q": "En cas de pluie forte, les distances de freinage peuvent…",
    "rep": [
      "Diminuer",
      "Augmenter",
      "Rester toujours identiques",
      "Disparaître avec les feux allumés"
    ],
    "correct": 1,
    "exp": "L’eau réduit l’adhérence et peut augmenter la distance nécessaire pour s’arrêter.",
    "verified": true,
    "source": "decret-2004",
    "woQ": "Bu taw bi baree, diggante bi oto bi soxla ngir taxaw ci frein bi man naa…",
    "woRep": [
      "Wàññiku",
      "Yokkiku",
      "Des na sax di mel ni noonu",
      "Des na sax di mel ni noonu bu fekkee ne fe yi tàkk nañu"
    ],
    "woExp": "Ndox mi day wàññi ni oto bi man a jàpp yoon wi, te loolu man naa yokk diggante bi oto bi soxla ngir taxaw."
  },
  {
    "theme": "securite",
    "q": "Pour éviter l’angle mort d’un autre véhicule, il vaut mieux…",
    "rep": [
      "Rester longtemps à sa hauteur",
      "Dépasser rapidement ou rester à une distance permettant d’être vu",
      "Rouler sans éclairage",
      "Klaxonner en continu"
    ],
    "correct": 1,
    "exp": "Il faut éviter de rester dans la zone que le conducteur voisin ne peut pas voir dans ses rétroviseurs.",
    "verified": false,
    "source": null,
    "woQ": "Ngir moytu bérab bu soforu beneen oto mënu gis, li gën mooy…",
    "woRep": [
      "Des lu yàgg ci wetu oto bi",
      "Màggat ko gaaw, walla nga sore ko ba mu man la gis",
      "Doxal te taalul feñalukaay yi",
      "Dawal biib bi diir bu yàgg"
    ],
    "woExp": "War nga moytu des ci bérab bi soforu oto bi ci sa wetu mënu gis ci seetu yi."
  },
  {
    "theme": "securite",
    "q": "Un piéton déjà engagé sur un passage protégé doit…",
    "rep": [
      "Céder le passage aux véhicules",
      "Être laissé traverser, le conducteur ralentissant ou s’arrêtant si nécessaire",
      "Courir pour libérer la voie",
      "Être averti par un long coup de klaxon"
    ],
    "correct": 1,
    "exp": "Le conducteur doit anticiper et céder le passage au piéton engagé.",
    "verified": true,
    "source": "decret-2004",
    "woQ": "Nit ku dox te tàmbalee romb ci buntu rombukaay bu ñu aar, war na…",
    "woRep": [
      "Bàyyi oto yi ñu jàll",
      "Bàyyi ko mu romb; soofeer bi wàññi gaawte walla taxaw su soxla",
      "Daw ngir génn ci yoon wi",
      "Yëgle ko ak klaxon bu yàgg"
    ],
    "woExp": "Soofeer bi war na xalaat lu jiitu te bàyyi nit ki mu romb, bu nit ki tàmbalee romb. "
  },
  {
    "theme": "manoeuvres",
    "q": "Pendant une manœuvre, si un piéton apparaît derrière le véhicule, il faut…",
    "rep": [
      "Continuer lentement",
      "S’arrêter et ne reprendre que lorsque la zone est libre",
      "Accélérer pour terminer",
      "Regarder uniquement devant"
    ],
    "correct": 1,
    "exp": "La priorité est donnée à la sécurité : toute manœuvre doit être interrompue si la zone devient dangereuse.",
    "verified": false,
    "source": null,
    "woQ": "Bu ngay def manœuvre, su doxandéem feeñee ci ginnaaw oto bi, lu war nga def…",
    "woRep": [
      "Jàllal ndànk",
      "Taxaw, te kontineel rekk bu berab bi setee",
      "Gaawal ngir jeexal",
      "Xool rekk ci kanam"
    ],
    "woExp": "Kaarange moo njëkk: war nañu taxawal manœuvre bi bu berab bi nekk lu am danger."
  },
  {
    "theme": "manoeuvres",
    "q": "Pour un créneau réussi, le conducteur doit d’abord…",
    "rep": [
      "Choisir un emplacement adapté et signaler son intention",
      "Braquer immédiatement sans regarder",
      "Monter sur le trottoir",
      "Couper les rétroviseurs"
    ],
    "correct": 0,
    "exp": "Le choix de l’emplacement, la signalisation et les contrôles précèdent le braquage.",
    "verified": false,
    "source": null,
    "woQ": "Ngir parké oto bi ci diggante oto yi bu baax, kilifa oto bi da na njëkk…",
    "woRep": [
      "Tànn bérab bu baax te wone li muy def",
      "Dawal volant bi ci lu gaaw te bañ a seet",
      "Yéeg ci trottoir bi",
      "Dindi rétroviseur yi"
    ],
    "woExp": "Tànn bérab bi, wone li nga bëgg def ak seetlu xaalis bi, loolu lépp war na weesu njëkk ngay dawal volant bi."
  },
  {
    "theme": "manoeuvres",
    "q": "Lors d’un stationnement en bataille, le véhicule doit être…",
    "rep": [
      "Centré dans sa place sans gêner les places voisines",
      "Posé sur la ligne séparatrice",
      "Orienté en travers de la circulation",
      "Le plus près possible du véhicule voisin"
    ],
    "correct": 0,
    "exp": "Le centrage laisse l’espace nécessaire aux autres véhicules et aux piétons.",
    "verified": false,
    "source": null,
    "woQ": "Bu ngay taxawale oto bi ci bérab bu ñu taxawale oto yi ci wetam, oto bi war na…",
    "woRep": [
      "Ne ci diggu bérabam, te bañ a tere bérab yi ko wër",
      "Taxaw ci kaw raaya bu séddale bérab yi",
      "Jublu ci wet ci doxalinu oto yi",
      "Jege oto bi ko wër bi ci gën a bare"
    ],
    "woExp": "Su oto bi nekk ci diggu bérabam, oto yi ak doxkat yi am nañu barab bu ñu man a jaar."
  },
  {
    "theme": "comportement",
    "q": "Un conducteur prudent doit adapter son comportement aux usagers vulnérables, notamment…",
    "rep": [
      "Piétons, cyclistes et motocyclistes",
      "Uniquement aux poids lourds",
      "Uniquement aux véhicules neufs",
      "À personne si la route est large"
    ],
    "correct": 0,
    "exp": "Les usagers vulnérables nécessitent une marge de sécurité et une attention particulières.",
    "verified": false,
    "source": null,
    "woQ": "Doxalkat bu moytukaay war na soppi ni muy doxale, ngir méngale ko ak jëfandikukat yi yoon bi gën a yomb a lor, rawatina…",
    "woRep": [
      "Doxkat yi, jëfandikukat vélo yi ak moto yi",
      "Doxalkat yu yore oto yu mag yi rekk",
      "Jëfandikukat oto yu bees yi rekk",
      "Kenn, su yoon wi yaatu"
    ],
    "woExp": "Jëfandikukat yi yoon bi gën a yomb a lor dañuy soxla barab bu kaarange bu gën a yaatu ak moytu gu am solo."
  },
  {
    "theme": "comportement",
    "q": "À l’approche d’un marché ou d’une école, il est préférable de…",
    "rep": [
      "Accélérer avant la zone",
      "Réduire l’allure et anticiper les traversées imprévisibles",
      "Rouler sur l’accotement",
      "Utiliser les feux de route en plein jour"
    ],
    "correct": 1,
    "exp": "La présence de piétons et d’enfants exige une vitesse réduite et une vigilance renforcée.",
    "verified": false,
    "source": null,
    "woQ": "Bu ngay jege marse walla ekool, li gën mooy…",
    "woRep": [
      "Gaawal bala ngay dugg ci barab bi",
      "Wàññi gaawug oto bi te xalaat bu jëkk ne nit ñi man nañu jàll saa su nekk",
      "Dox ci wet wu yoon wi",
      "Jëfandikoo fe yi di leeral yoon wi ci bëccëg"
    ],
    "woExp": "Doxkat yi ak xale yi ci wetam dañuy laaj nga wàññi gaawug oto bi te moytu lu ëpp."
  },
  {
    "theme": "feux",
    "q": "Avant de changer de voie, l’ordre correct est généralement…",
    "rep": [
      "Braquer puis regarder",
      "Observer, signaler, contrôler l’angle mort puis se décaler si possible",
      "Klaxonner et fermer les yeux",
      "Accélérer sans signaler"
    ],
    "correct": 1,
    "exp": "L’observation et la signalisation doivent précéder le déplacement latéral.",
    "verified": false,
    "source": null,
    "woQ": "Laata ngay soppi bande, lan mooy ordre bi gën a war…",
    "woRep": [
      "Jubbanti volant bi, ba noppi xool",
      "Xool, yégle, seet angle mort, te soppi bande bi su fekkee ne man nga ko",
      "Xàcc te tëj bët yi",
      "Gaawal te bañ a yégle"
    ],
    "woExp": "War nga jëkk a xool ak a yégle, bala ngay jóge ci sa bande."
  },
  {
    "theme": "feux",
    "q": "Les feux de croisement sont utiles notamment…",
    "rep": [
      "Pour mieux voir et être vu sans éblouir les autres",
      "Uniquement quand le véhicule est stationné",
      "Pour remplacer le clignotant",
      "Pour signaler un dépassement"
    ],
    "correct": 0,
    "exp": "Ils améliorent la visibilité tout en limitant l’éblouissement des autres usagers.",
    "verified": false,
    "source": null,
    "woQ": "Feux de croisement yi dañu am solo, rawatina…",
    "woRep": [
      "Ngir gën a gis te ñu gis la, te bañ a leerloo ñeneen ñi",
      "Lu dul bu oto bi taxaw",
      "Ngir wuutu clignotant bi",
      "Ngir yégle ne dangay jàll kanam"
    ],
    "woExp": "Dañuy yokk gis-gisu ñépp, te wàññi leer lu metti ñeneen ñi."
  },
  {
    "theme": "autoroute",
    "q": "Sur une voie rapide, une panne impose d’abord de…",
    "rep": [
      "Rester au milieu de la voie",
      "Se mettre en sécurité, signaler le danger et contacter les secours si nécessaire",
      "Faire demi-tour",
      "Marcher sur la chaussée sans précaution"
    ],
    "correct": 1,
    "exp": "La mise en sécurité et le signalement du véhicule immobilisé sont prioritaires.",
    "verified": false,
    "source": null,
    "woQ": "Su panne amee ci yoon wu gaaw, li nga war a jëkk a def mooy…",
    "woRep": [
      "Des ci diggante bande bi",
      "Jëkk a def lu tax nga nekk ci kaaraange, yégle njàqare bi, te woo secours yi su ko soxla",
      "Dellu ginnaaw",
      "Dox ci kaw yoon wi te bañ a moytu dara"
    ],
    "woExp": "Jëkk a def lu tax nga nekk ci kaaraange, te yégle ne oto bi taxaw na, moo gën a am solo."
  }
];
