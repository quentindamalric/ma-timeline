# Instructions pour les assistants IA

Site personnel statique : une fresque chronologique interactive de la vie de Quentin.
Le propriétaire n'est pas développeur : réponds en français, simplement, et fais des changements minimaux.

## Structure
- `evenements.js` : **tout le contenu** (`PERSONNE`, `CALQUES`, `EVENEMENTS`). Pour ajouter, modifier ou supprimer un moment, ne touche qu'à ce fichier.
- `index.html` : structure de la page. `style.css` : apparence (les variables de couleur sont dans `:root`).
- `app.js` : moteur (rendu canvas de la flèche, loupe « fisheye », zoom/déplacement, marqueurs DOM, panneau de détail).
- `photos/` : images référencées par `photo: "photos/xxx.jpg"`.

## Règles
- HTML/CSS/JS vanilla, sans build, sans framework ni dépendance npm. Le site doit marcher en ouvrant `index.html` directement et sur GitHub Pages.
- Utilise des chemins relatifs (pas de `/` en tête), pour que le site fonctionne avec ou sans nom de domaine.
- Format d'un moment : `{ date, fin?, titre, icone?, calque, description?, lieu?, photo?|photos?, lien? }`. Dates : `AAAA-MM-JJ`, `AAAA-MM`, `AAAA`, `JJ/MM/AAAA`, ou `"aujourd'hui"` pour `fin`.
- Le `calque` doit exister dans `CALQUES`. `enDessous: true` place un calque sous la flèche.
- Garde les commentaires en français de `evenements.js` : ils servent de mode d'emploi.
- Après une modification, vérifie que `evenements.js` reste du JavaScript valide (`node --check evenements.js`).
