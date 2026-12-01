# Instructions pour les assistants IA

Site personnel statique : une fresque chronologique interactive de la vie de Quentin.
Le propriétaire n'est pas développeur : réponds en français, simplement, et fais des changements minimaux.

## Structure
- `evenements.js` : **tout le contenu** (`PERSONNE`, `EPOQUES`, `CALQUES`, `EVENEMENTS`). Pour ajouter, modifier ou supprimer un moment, ne touche qu'à ce fichier.
- `index.html` : structure de la page. `style.css` : apparence (les variables de couleur sont dans `:root`).
- `app.js` : moteur (rendu canvas de la flèche, loupe « fisheye », zoom/déplacement, marqueurs DOM, panneau de détail).
- `carte.js` : globe des voyages (d3-geo, canvas). `lib/` : d3-array, d3-geo, topojson-client et le fond de carte (`monde.js`), inclus localement, à ne pas modifier.
- `photos/` : images référencées par `photo: "photos/xxx.jpg"`.

## Règles
- HTML/CSS/JS vanilla, sans build, sans framework ni dépendance npm (les seules bibliothèques sont copiées dans `lib/`). Le site doit marcher en ouvrant `index.html` directement et sur GitHub Pages.
- Utilise des chemins relatifs (pas de `/` en tête), pour que le site fonctionne avec ou sans nom de domaine.
- Format d'un moment : `{ date, fin?, titre, icone?, calque, description?, lieu?, pays?, photo?|photos?, lien? }`. Dates : `AAAA-MM-JJ`, `AAAA-MM`, `AAAA`, `JJ/MM/AAAA`, ou `"aujourd'hui"` pour `fin`.
- `pays` : liste de noms de pays en français (voir le dictionnaire `PAYS_FR` dans `carte.js`) ; sans `pays`, les pays cités dans `lieu` sont reconnus.
- Le `calque` doit exister dans `CALQUES`. `enDessous: true` place un calque sous la flèche.
- Garde les commentaires en français de `evenements.js` : ils servent de mode d'emploi.
- Après une modification, vérifie que `evenements.js` reste du JavaScript valide (`node --check evenements.js`).
