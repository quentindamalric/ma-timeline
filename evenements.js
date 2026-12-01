/* ==========================================================================
   📝  C'EST ICI QU'ON MODIFIE LA FRESQUE
   --------------------------------------------------------------------------
   C'est le seul fichier à toucher pour changer le contenu du site.

   ➕ Ajouter un moment : copie un bloc { ... }, colle-le dans la liste
      EVENEMENTS (l'ordre n'a pas d'importance) et change les valeurs.
      N'oublie pas la virgule entre deux blocs.

   📅 Formats de date acceptés :
        "2013-07-05"  ou  "05/07/2013"   → un jour précis
        "2013-07"     ou  "07/2013"      → un mois
        "2013"                           → une année
        "aujourd'hui"                    → (pour "fin") une période encore en cours

   Champs d'un moment :
        date        (obligatoire) quand ça s'est passé (ou le début d'une période)
        fin         (facultatif)  date de fin → le moment devient une PÉRIODE,
                                  dessinée comme une barre dans la fresque
        titre       (obligatoire) le texte court affiché sur la fresque
        icone       un emoji : 🎓 ❤️ 💍 🏠 ✏️ ✈️ 💼 👶 🎉 🏆 🎸 🐶 …
        calque      le nom d'un calque défini plus bas (perso, etudes, pro…)
        description le texte détaillé (sauter une ligne avec \n\n)
        photo       ex. "photos/bac.jpg" (dépose l'image dans le dossier photos)
        photos      plusieurs : ["photos/a.jpg", "photos/b.jpg"]
        lieu        où ça s'est passé, ex. "Lyon" (facultatif)
        pays        pour un voyage : la liste des pays dans l'ordre, ex. ["Pérou", "Bolivie"]
                    → ils s'allument sur le globe et l'itinéraire se dessine.
                    (Si « pays » est absent, les pays écrits dans « lieu » sont reconnus.)
        lien        une adresse web à ouvrir (facultatif)

   🖼️ Photos : la première photo s'affiche en grand dans la fiche du moment
      (et en fond dans la loupe), les suivantes forment une petite galerie.
   ========================================================================== */

const PERSONNE = {
  prenom: "Quentin",
  naissance: "1988-12-08",
  titre: "Ma timeline",
  sousTitre: "De ma naissance à aujourd'hui, les moments qui comptent.",
  maison: "France", // point de départ des voyages sur le globe
};

/* Les époques de la vie : quand on explore la fresque, le ciel prend leurs
   couleurs et leur nom apparaît en grand en arrière-plan.
   « jusqua » = l'âge (en années) où l'époque se termine.
   On peut les renommer, changer les âges ou les couleurs (3 par époque). */
const EPOQUES = [
  { nom: "La petite enfance",      jusqua: 5,  couleurs: ["#ffb38a", "#ff8fb1", "#ffd98a"] },
  { nom: "L'enfance",              jusqua: 11, couleurs: ["#5ecbff", "#7c8cff", "#5ef0c0"] },
  { nom: "L'adolescence",          jusqua: 18, couleurs: ["#b45cff", "#ff4fa0", "#4b3dff"] },
  { nom: "Les années d'aventure",  jusqua: 30, couleurs: ["#2b7bff", "#12c4a8", "#6b3dff"] },
  { nom: "La vie de famille",      jusqua: 200, couleurs: ["#ff9a5c", "#ff5d7a", "#ffcf7a"] },
];

/* Les calques : chaque catégorie a son nom et sa couleur.
   On peut en ajouter, en retirer ou les renommer librement.
   "enDessous: true" place le calque sous la flèche (utilisé pour l'Histoire). */
const CALQUES = {
  perso:    { nom: "Vie perso", couleur: "#ff7a93" },
  etudes:   { nom: "Études",    couleur: "#7fa8ff" },
  pro:      { nom: "Travail",   couleur: "#ffc35c" },
  voyages:  { nom: "Voyages",   couleur: "#4fdcc0" },
  histoire: { nom: "Le monde",  couleur: "#b8b1dc", enDessous: true },
};

const EVENEMENTS = [
  /* ───────────── Ma vie ───────────── */
  { date: "1988-12-08", titre: "Naissance", icone: "🌟", calque: "perso",
    description: "Le tout début de l'histoire." },

  // Scolarité : dates estimées d'après la date de naissance (à ajuster si besoin)
  { date: "1991-09", fin: "1994-07", titre: "Maternelle", icone: "🎒", calque: "etudes",
    description: "Premier cartable, premiers copains." },
  { date: "1994-09", titre: "Entrée au CP", icone: "✏️", calque: "etudes",
    description: "On apprend à lire et à écrire." },
  { date: "1994-09", fin: "1999-07", titre: "École primaire", calque: "etudes",
    description: "Du CP au CM2." },
  { date: "1999-09", fin: "2003-07", titre: "Collège", icone: "🏫", calque: "etudes",
    description: "De la 6e à la 3e." },
  { date: "2003-09", fin: "2006-07", titre: "Lycée", icone: "📚", calque: "etudes",
    description: "De la seconde à la terminale." },
  { date: "2006-07", titre: "Bac en poche", icone: "🎓", calque: "etudes",
    description: "Le baccalauréat est en poche !" },
  { date: "2006-09", fin: "2007-11", titre: "Médecine", icone: "🩺", calque: "etudes",
    description: "Après le bac, un peu plus d'un an d'études de médecine, jusqu'en novembre 2007." },
  { date: "2008-09", fin: "2011-06", titre: "Fac de biologie", icone: "🧬", calque: "etudes",
    description: "Trois années à la fac de biologie." },
  { date: "2011-09", fin: "2012-06", titre: "École d'horticulture", icone: "🌱", calque: "etudes",
    lieu: "Antibes",
    description: "Une année en école d'horticulture à Antibes." },
  { date: "2012-09", fin: "2013-04", titre: "Concours de l'ENSP", icone: "🏛️", calque: "etudes",
    lieu: "Versailles",
    description: "Le concours de l'ENSP à Versailles, de septembre 2012 à avril 2013." },

  // Travail
  { date: "2013", fin: "2022", titre: "Jardinier à son compte", icone: "🌳", calque: "pro",
    description: "Quentin se lance comme jardinier indépendant." }, // ⚠️ dates approximatives, à préciser
  { date: "2022", fin: "2025-10", titre: "Au Talus", icone: "🌿", calque: "pro",
    description: "Quentin rejoint le Talus, où il travaille jusqu'en octobre 2025." }, // ⚠️ mois de début à préciser
  { date: "2025-10", fin: "aujourd'hui", titre: "Affiches graphiques et skate", icone: "🎨", calque: "pro",
    description: "Depuis octobre 2025, Quentin crée des affiches graphiques… et fait du skate 🛹." },

  // Aurélie & la famille
  { date: "2005-01", titre: "Début de l'histoire avec Aurélie", icone: "❤️", calque: "perso",
    description: "Quentin a 16 ans quand son histoire avec Aurélie commence." },
  { date: "2017-07-01", fin: "2017-09-30", titre: "Grand voyage en Amérique latine", icone: "🌎", calque: "voyages",
    lieu: "Colombie, Pérou et Bolivie",
    pays: ["Colombie", "Pérou", "Bolivie"],
    description: "Trois mois d'aventure en Amérique latine, de début juillet à fin septembre 2017 : la Colombie, le Pérou puis la Bolivie." },
  { date: "2019-07-20", titre: "Mariage avec Aurélie", icone: "💍", calque: "perso",
    description: "Quentin et Aurélie se disent oui." },
  { date: "2020-03", titre: "Voyage de noces", icone: "🏝️", calque: "voyages",
    lieu: "Nouvelle-Zélande, puis Fidji",
    pays: ["Nouvelle-Zélande", "Fidji"],
    description: "Le voyage de noces de Quentin et Aurélie : la Nouvelle-Zélande, puis les îles Fidji." },
  { date: "2020-12-05", titre: "Naissance d'Auguste", icone: "👶", calque: "perso",
    description: "Bienvenue à Auguste, le premier enfant de Quentin et Aurélie." },
  { date: "2024-02-08", titre: "Naissance de Maxime", icone: "👶", calque: "perso",
    description: "Bienvenue à Maxime, le deuxième enfant de Quentin et Aurélie." },

  /* ───────────── Le monde autour ─────────────
     Les événements du monde antérieurs à la naissance sont masqués automatiquement. */
  { date: "1998-07-12", titre: "La France championne du monde", icone: "⚽", calque: "histoire",
    description: "Victoire 3-0 face au Brésil au Stade de France. Quentin n'oubliera jamais cet été-là !" },
];
