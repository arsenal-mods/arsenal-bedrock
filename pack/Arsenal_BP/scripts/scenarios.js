// ===================== CE QUE LA TABLETTE D'OPÉRATEUR PROPOSE =====================
// Des données seulement : les règles sont appliquées dans partie.js, les menus sont dans pupitre.js.
/** Familles d'armes que l'on peut retirer d'une partie */
export const ARMES = /** @type {Record<string, any>} */ ({
  missiles: { n: "Missiles classiques", d: "explosif, bunker, IEM, gaz, incendiaire...", i: "m_explosif" }, lourds: { n: "Gros missiles", d: "nucléaire, hypersoniques, Sarmat, M51...", i: "m_dague" },
  orbital: { n: "Tir orbital et canon", d: "le rayon du ciel, le canon électromagnétique", i: "m_hypersonique" }, avions: { n: "Avions", d: "attaque, bombardiers, furtif", i: "avion_attaque" },
  drones: { n: "Drones", d: "nuées et drones pilotés", i: "drone_kamikaze" }, artillerie: { n: "Artillerie", d: "canons et lance-roquettes posés", i: "art_caesar" },
  roquettes: { n: "Roquettes de la base", d: "les lance-roquettes de surface", i: "lrm" }, raid: { n: "Raids", d: "capsules et parachutages", i: "outil" },
  cyber: { n: "Piratage", d: "virus et intrusions", i: "cle_virus" }, bouclier: { n: "Bouclier", d: "le dôme de protection", i: "emetteur" }, dca: { n: "Défense aérienne", d: "DCA, Gatling et lasers : sans elle, tout passe", i: "dca" },
});
const TOUT = ["missiles", "lourds", "orbital", "avions", "drones", "artillerie", "roquettes"], sauf = (...l) => TOUT.filter((x) => !l.includes(x));
/** Comment on gagne ; c : valeurs proposées, u : unité. Détruire le réacteur gagne aussi dans tous les cas */
export const BUTS = /** @type {Record<string, any>} */ ({
  coeur: { n: "Détruire le réacteur", d: "la règle de base : le dernier réacteur debout gagne", i: "m_bunker", c: [], u: "" },
  siege: { n: "Siège", d: "un camp attaque avec une réserve de missiles, l'autre tient jusqu'au dernier", i: "module_defense", c: [40, 70, 100, 150], u: "missiles", fin: "le siège est gagné" },
  points: { n: "Domination", d: "chaque site tenu rapporte un point par seconde, chaque étage percé quinze", i: "emetteur", c: [200, 400, 700, 1200], u: "points", fin: "domination complète" },
  etages: { n: "Démolition", d: "mettre des étages ennemis en panne, même plusieurs fois le même", i: "m_explosif", c: [6, 10, 15, 25], u: "étages", fin: "assez d'étages percés", tour: true },
  ogives: { n: "Course aux ogives", d: "une ogive au centre : la rapporter chez soi, à pied", i: "m_nucleaire", c: [1, 2, 3, 5], u: "ogives", fin: "toutes les ogives rapportées" },
  noyaux: { n: "Voleurs de noyaux", d: "entrer chez l'ennemi, arracher un noyau et le ramener", i: "outil", c: [1, 2, 3, 5], u: "noyaux", fin: "assez de noyaux volés" },
  noir: { n: "Extinction", d: "laisser la base ennemie sans courant, en temps cumulé", i: "m_iem", c: [45, 90, 150, 240], u: "secondes", fin: "sa base est restée trop longtemps dans le noir" },
  poste: { n: "Prise de la salle", d: "tenir seul la salle de commandement ennemie", i: "centre", c: [10, 20, 30, 45], u: "secondes", fin: "sa salle de commandement est prise" },
});
export const RYTHMES = [{ n: "Lent", d: "chaque tir compte", k: 0.6 }, { n: "Normal", d: "un silo toutes les 25 secondes", k: 1 }, { n: "Rapide", d: "presque deux fois plus de tirs", k: 1.8 }, { n: "Déluge", d: "trois fois plus de tirs, ça ne s'arrête jamais", k: 3 }];
export const NIVEAUX = [{ n: "Très désavantagée", d: "encaisse 60 % de plus, recharge lente", v: -2 }, { n: "Désavantagée", d: "encaisse un quart de plus", v: -1 }, { n: "Égale", d: "aucun changement", v: 0 }, { n: "Avantagée", d: "encaisse un cinquième de moins", v: 1 }, { n: "Très avantagée", d: "encaisse 40 % de moins, recharge vite", v: 2 }];
/** Règles spéciales, à cumuler librement */
export const MUTS = /** @type {Record<string, any>} */ ({
  geant: { n: "Ogives géantes", d: "tout frappe 60 % plus fort", i: "m_lourd" }, blinde: { n: "Bases blindées", d: "tout frappe 40 % moins fort", i: "gilet_lourd" }, fragile: { n: "Réacteurs fragiles", d: "tous les réacteurs partent à 50 %", i: "m_bunker" },
  hyper: { n: "Tout hypersonique", d: "les silos ne chargent que des missiles très rapides", i: "m_zircon" }, leurres: { n: "Brouillard de leurres", d: "chaque salve part avec de faux missiles", i: "leurres" }, essaims: { n: "Essaims", d: "chaque base lance dix drones toutes les 45 secondes", i: "nuee_drones" },
  riche: { n: "Soutiens rapides", d: "les soutiens reviennent trois fois plus vite", i: "emetteur" }, butin: { n: "Butin de guerre", d: "percer un étage remplit tes munitions et tes soutiens", i: "caisson_minigun" }, souffle: { n: "Dernier souffle", d: "une base battue vide ses silos sur les autres", i: "m_multiple" },
  feu: { n: "Tout s'enflamme", d: "chaque impact allume un gros incendie", i: "m_incendiaire" }, repar: { n: "Réparations difficiles", d: "réparer un étage prend trois fois plus de temps", i: "outil" }, orage: { n: "Orage magnétique", d: "radars presque aveugles", i: "radar" }, nuit: { n: "Nuit", d: "toute la partie de nuit", i: "vision" }, vus: { n: "Transparence", d: "chacun voit les autres à travers les murs", i: "jumelles" },
});
/** Escalade : ce qui reste interdit à chaque acte */
export const ACTES = [{ n: "Acte 1, escarmouches", d: "drones, roquettes et artillerie seulement", sans: ["missiles", "lourds", "orbital", "avions"] }, { n: "Acte 2, guerre ouverte", d: "missiles classiques et avions", sans: ["lourds", "orbital"] }, { n: "Acte 3, tout est permis", d: "hypersoniques, nucléaire, tir orbital", sans: [] }];
export const FREQ = ["Aucun", "Rares", "Normaux", "Fréquents", "Chaos"];
/** Événements que l'on peut déclencher ou programmer */
export const EVENTS = [["l", "Largage", "une caisse d'armes au centre", "caisson_minigun"], ["c", "Convoi", "un camion à détourner traverse la carte", "camion_lourd"], ["o", "Orage magnétique", "radars presque aveugles une minute", "radar"], ["p", "Prime", "la base la plus solide encaisse un tiers de plus", "piece"], ["d", "Essaims", "chaque base lance huit drones", "nuee_drones"],
  ["t", "Cessez-le-feu", "quarante secondes sans un tir", "manuel"], ["r", "Renforts", "munitions pleines et soutiens prêts pour tous", "intercepteur"], ["n", "Panne générale", "toutes les bases sur batteries, 25 secondes", "m_iem"], ["f", "Échos fantômes", "de faux missiles sur tous les radars", "leurres"], ["s", "Tout le monde repéré", "trente secondes de transparence", "drone_recon"], ["m", "Pluie de missiles", "cinq missiles sur chaque base, venus de nulle part", "m_explosif"]];
export const FAMILLES = [
  { k: "duel", n: "Duels de missiles", d: "la guerre à distance, sous toutes ses formes", i: "m_lourd", c: "§4" }, { k: "objectif", n: "Objectifs", d: "gagner autrement qu'en cassant le réacteur", i: "emetteur", c: "§1" },
  { k: "commando", n: "Commandos et sabotage", d: "entrer chez l'autre, à pied", i: "outil", c: "§2" }, { k: "arme", n: "Une seule arme", d: "drones, avions, canons, ou piratage", i: "art_caesar", c: "§6" }, { k: "fou", n: "Règles folles", d: "rien ne se passe comme prévu", i: "m_multiple", c: "§5" },
];
/** o : ce qui change par rapport à la partie classique ; min : équipes nécessaires, max : équipes possibles */
export const SCENARIOS = /** @type {any[]} */ ([
  { k: "classique", f: "duel", n: "Guerre totale", i: "module_ultime", d: "Tout est permis. Perce leurs douze étages, puis détruis le réacteur.", o: {} },
  { k: "eclair", f: "duel", n: "Duel éclair", i: "grenade_flash", d: "Petites bases, réacteurs à moitié morts, recharge rapide : ça se joue en quelques salves.", o: { type: 0, dist: 0, prep: 1, ryt: 2, mut: ["fragile"], freq: 0, relais: false } },
  { k: "tour", f: "duel", n: "Chacun son tour", i: "manuel", d: "Une équipe tire pendant 45 secondes, l'autre encaisse et répare. Puis on échange.", o: { tour: 45, ryt: 2, freq: 0 } },
  { k: "escalade", f: "duel", n: "Escalade", i: "m_nucleaire", d: "Trois actes : d'abord drones et canons, puis les missiles, puis les hypersoniques et le nucléaire.", o: { esc: true, pieces: 2, ryt: 2 } },
  { k: "hyper", f: "duel", n: "Hypersonique", i: "m_zircon", d: "Que des missiles très rapides : quelques secondes pour réagir.", o: { mut: ["hyper"], pal0: 1 } },
  { k: "reserve", f: "duel", n: "Dernières cartouches", i: "m_explosif", d: "Trente missiles par base, pas un de plus. Quand tout est vide, la base la plus solide gagne.", o: { stock: 30, sans: ["drones", "avions", "orbital"], freq: 0 } },
  { k: "froide", f: "duel", n: "Guerre froide", i: "brouilleur", d: "Le premier qui tire surprend sa cible, mais tout le monde le punit.", o: { v: "froide" } },
  { k: "blackout", f: "duel", n: "Blackout", i: "vision", d: "Nuit, orage, radars presque aveugles : on tire à l'instinct.", o: { v: "blackout" } },
  { k: "siege", f: "objectif", n: "Le siège", i: "module_defense", d: "Un camp a 100 missiles pour raser l'autre. L'assiégé ne peut pas tirer : il intercepte, répare, et part saboter. Deux manches : chacun attaque à son tour.", max: 2, o: { but: "siege", cible: 100, ryt: 2, man: 2, freq: 0, relais: false, sans: ["orbital", "avions", "drones", "artillerie"] } },
  { k: "domination", f: "objectif", n: "Domination", i: "emetteur", d: "Trois sites dehors : chacun rapporte un point par seconde. Percer un étage en donne quinze. Premier à 400.", o: { but: "points", cible: 400, relais: true } },
  { k: "demolition", f: "objectif", n: "Démolition", i: "m_bunker", d: "Premier à mettre dix étages ennemis en panne. Réparer vite, c'est aussi offrir une nouvelle cible.", o: { but: "etages", cible: 10, type: 4, ryt: 2 } },
  { k: "ogives", f: "objectif", n: "Course aux ogives", i: "m_nucleaire", d: "Une ogive au centre, repérée par tous. La rapporter chez soi à pied, trois fois. Chacune sert aussi à frapper.", o: { but: "ogives", cible: 3, dist: 0, freq: 1 } },
  { k: "canon", f: "objectif", n: "Le canon du centre", i: "designateur", d: "Un canon géant au milieu tire pour celui qui le tient.", o: { v: "canon", dist: 0 } },
  { k: "commando", f: "commando", n: "Prise de la salle", i: "centre", d: "Aucun missile. Entre chez l'autre et tiens sa salle de commandement vingt secondes, sans défenseur à l'intérieur.", o: { but: "poste", cible: 20, sans: [...TOUT], dist: 0, cyber: false, freq: 1 } },
  { k: "noyaux", f: "commando", n: "Voleurs de noyaux", i: "outil", d: "Descends à leur centrale, arrache le noyau, rentre avec. Premier à deux. Les missiles couvrent ta fuite.", o: { but: "noyaux", cible: 2, sans: ["lourds", "orbital"], dist: 0 } },
  { k: "extinction", f: "commando", n: "Extinction", i: "m_iem", d: "Une base sans courant pendant 90 secondes en tout a perdu. IEM, sabotage, câbles coupés : tout compte.", o: { but: "noir", cible: 90 } },
  { k: "raids", f: "commando", n: "Raids et missiles", i: "avion_porteur", d: "La guerre totale, avec des commandos ennemis qui entrent vraiment chez toi.", o: { commando: true, dist: 0 } },
  { k: "artillerie", f: "arme", n: "Duel d'artillerie", i: "art_caesar", d: "Quatre pièces par base, posées d'avance. Règle ton tir, puis lance le barrage.", o: { sans: sauf("artillerie"), pieces: 4, dist: 1, freq: 1, cyber: false } },
  { k: "drones", f: "arme", n: "Guerre des drones", i: "drone_kamikaze", d: "Nuées et drones pilotés contre filets, Gatling et lasers.", o: { sans: sauf("drones"), mut: ["essaims", "riche"], dist: 0, cyber: false } },
  { k: "avions", f: "arme", n: "Bataille aérienne", i: "avion_attaque", d: "Que des avions : attaque, bombardiers, furtif. La DCA devient ta vie.", o: { sans: sauf("avions"), mut: ["riche"] } },
  { k: "cyber", f: "arme", n: "Cyberguerre", i: "cle_virus", d: "Virus et raids, peu de missiles. Coupe leur courant assez longtemps et c'est gagné.", o: { but: "noir", cible: 90, cyber: true, ryt: 0, sans: ["lourds", "orbital", "avions", "drones", "artillerie"] } },
  { k: "nue", f: "arme", n: "Sans défense", i: "dca", d: "Ni DCA, ni Gatling, ni laser, ni bouclier. Tout ce qui part arrive.", o: { sans: ["dca", "bouclier"], mut: ["blinde"] } },
  { k: "apocalypse", f: "fou", n: "Apocalypse", i: "m_multiple", d: "Déluge de missiles, ogives géantes, événements sans arrêt. Personne ne s'en sort propre.", o: { ryt: 3, mut: ["geant", "feu", "souffle"], freq: 4, pal0: 1 } },
  { k: "roulette", f: "fou", n: "Roulette", i: "piece", d: "Toutes les deux minutes et demie, une règle spéciale tirée au sort en remplace une autre.", o: { roul: true, freq: 3 } },
  { k: "patate", f: "fou", n: "Patate chaude", i: "c4", d: "Une bombe au centre : à déposer chez un autre avant la fin du décompte.", o: { v: "patate", dist: 0 } },
  { k: "cible", f: "fou", n: "Cible secrète", i: "designateur", d: "Chacun a une proie, et quelqu'un te chasse. À trois au moins.", min: 3, o: { v: "cible" } },
  { k: "butin", f: "fou", n: "Butin de guerre", i: "caisson_minigun", d: "Percer un étage recharge tout. Celui qui mène peut s'emballer, ou se faire renverser.", o: { mut: ["butin", "geant"], ryt: 0 } },
]);
