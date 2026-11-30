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
        lien        une adresse web à ouvrir (facultatif)
   ========================================================================== */

const PERSONNE = {
  prenom: "Quentin",
  naissance: "1988-12-08",
  titre: "Ma timeline",
  sousTitre: "De ma naissance à aujourd'hui, les moments qui comptent.",
};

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

  // Famille
  { date: "2019-07-20", titre: "Mariage avec Aurélie", icone: "💍", calque: "perso",
    description: "Quentin et Aurélie se disent oui." },
  { date: "2020-12-05", titre: "Naissance d'Auguste", icone: "👶", calque: "perso",
    description: "Bienvenue à Auguste, le premier enfant de Quentin et Aurélie." },
  { date: "2023-02", titre: "Naissance de Maxime", icone: "👶", calque: "perso",
    description: "Bienvenue à Maxime, le deuxième enfant de Quentin et Aurélie." }, // ⚠️ jour exact à préciser (ex. "2023-02-14")

  /* ───────────── Le monde autour ─────────────
     Les événements du monde antérieurs à la naissance sont masqués automatiquement. */
  { date: "1989-11-09", titre: "Chute du mur de Berlin", icone: "🧱", calque: "histoire",
    description: "Le mur qui séparait Berlin depuis 1961 tombe : la fin de la guerre froide approche." },
  { date: "1998-07-12", titre: "La France championne du monde", icone: "⚽", calque: "histoire",
    description: "Victoire 3-0 face au Brésil au Stade de France." },
  { date: "2000-01-01", titre: "Passage à l'an 2000", icone: "🎆", calque: "histoire",
    description: "Le monde entre dans le XXIe siècle (ou presque)." },
  { date: "2001-09-11", titre: "Attentats du 11 septembre", icone: "🗽", calque: "histoire",
    description: "Attaques terroristes aux États-Unis, notamment contre le World Trade Center à New York." },
  { date: "2002-01-01", titre: "L'euro arrive dans nos poches", icone: "💶", calque: "histoire",
    description: "Les pièces et billets en euros remplacent le franc." },
  { date: "2007-01-09", titre: "Présentation du premier iPhone", icone: "📱", calque: "histoire",
    description: "Le début de l'ère des smartphones." },
  { date: "2008-09-15", titre: "Crise financière", icone: "📉", calque: "histoire",
    description: "La faillite de la banque Lehman Brothers déclenche une crise mondiale." },
  { date: "2015-11-13", titre: "Attentats de Paris", icone: "🕯️", calque: "histoire",
    description: "Attaques terroristes à Paris et Saint-Denis." },
  { date: "2018-07-15", titre: "La France à nouveau championne du monde", icone: "⭐", calque: "histoire",
    description: "Deuxième étoile, victoire 4-2 face à la Croatie." },
  { date: "2019-04-15", titre: "Incendie de Notre-Dame", icone: "🔥", calque: "histoire",
    description: "La cathédrale Notre-Dame de Paris est ravagée par les flammes." },
  { date: "2020-03-17", titre: "Premier confinement", icone: "😷", calque: "histoire",
    description: "La pandémie de COVID-19 confine la France." },
  { date: "2022-02-24", titre: "Guerre en Ukraine", icone: "🕊️", calque: "histoire",
    description: "La Russie envahit l'Ukraine." },
  { date: "2022-11-30", titre: "Lancement de ChatGPT", icone: "🤖", calque: "histoire",
    description: "L'intelligence artificielle entre dans le quotidien." },
  { date: "2024-07-26", titre: "JO de Paris", icone: "🏅", calque: "histoire",
    description: "Cérémonie d'ouverture des Jeux olympiques sur la Seine." },
  { date: "2024-12-07", titre: "Réouverture de Notre-Dame", icone: "⛪", calque: "histoire",
    description: "La cathédrale rouvre ses portes après cinq ans de travaux." },
];
