# 🕰️ Ma timeline

La fresque chronologique de ma vie, de ma naissance à aujourd'hui.
Passe la souris sur la flèche pour faire apparaître la **loupe**, zoome avec la molette (ou en pinçant sur téléphone), et clique sur un moment pour voir ses détails.

---

## ✏️ Modifier la fresque (sans rien installer)

**Tout le contenu se trouve dans un seul fichier : [`evenements.js`](evenements.js).**

1. Ouvre le fichier `evenements.js` sur GitHub.
2. Clique sur le **crayon ✏️** en haut à droite du fichier.
3. Fais tes modifications.
4. Clique sur **Commit changes…** (le bouton vert), puis confirme.
5. Attends environ une minute : le site se met à jour tout seul. ✨

### Ajouter un moment

Copie-colle un bloc comme celui-ci dans la liste `EVENEMENTS` :

```js
{
  date: "2026-05-12",
  titre: "Mon premier marathon",
  icone: "🏃",
  calque: "perso",
  description: "42,195 km et beaucoup de fierté.",
  photo: "photos/marathon.jpg",
},
```

- **date** : `"2026-05-12"`, `"12/05/2026"`, `"2026-05"` (un mois) ou `"2026"` (une année)
- **fin** (facultatif) : ajoute une date de fin pour en faire une **période** (études, un job, un voyage…), affichée comme une barre dans la flèche. Mets `"aujourd'hui"` si elle est encore en cours.
- **icone** : n'importe quel emoji (🎓 ❤️ 💍 🏠 ✈️ 💼 🎉 🐶 …)
- **calque** : la catégorie (`perso`, `etudes`, `pro`, `voyages`, `histoire`…)
- **description** : le texte détaillé. Pour faire un nouveau paragraphe, écris `\n\n`.
- **lieu** (facultatif) : où ça s'est passé, par exemple `"Lyon"`
- **photos** (facultatif) : `photos: ["photos/a.jpg", "photos/b.jpg"]`. La première s'affiche en grand dans la fiche, les autres en galerie.
- ⚠️ N'oublie pas la **virgule** après l'accolade `}`.

Si tu fais une faute de frappe, le site affiche un message rouge qui indique la ligne à corriger.

### Les voyages sur le globe 🌍

Pour qu'un voyage apparaisse sur le globe (en bas à gauche, et dans sa fiche), ajoute la liste des pays visités, dans l'ordre :

```js
pays: ["Pérou", "Bolivie", "Chili"],
```

Les noms de pays s'écrivent en français. Le globe colorie les pays et trace l'itinéraire depuis la maison (`maison: "France"` dans `PERSONNE`).

### Les époques de la vie 🎨

La liste `EPOQUES`, en haut de `evenements.js`, définit les grandes périodes de la vie : leur nom, l'âge où elles se terminent et leurs 3 couleurs. Quand on explore la fresque, le ciel prend les couleurs de l'époque survolée et son nom apparaît en grand, en filigrane.

### Ajouter une photo

1. Ouvre le dossier [`photos`](photos) sur GitHub.
2. Clique sur **Add file → Upload files** et dépose ton image.
3. Dans `evenements.js`, ajoute `photo: "photos/nom-de-l-image.jpg"` au moment concerné.

Astuce : des images de moins de 1 Mo s'affichent plus vite.

### Changer les calques et les couleurs

En haut de `evenements.js`, la section `CALQUES` permet de renommer une catégorie, de changer sa couleur ou d'en créer une nouvelle.

---

## 🤖 Modifier avec une IA (Claude, Copilot…)

Ce projet contient des instructions pour les assistants IA ([`CLAUDE.md`](CLAUDE.md) et [`.github/copilot-instructions.md`](.github/copilot-instructions.md)). Il suffit donc de demander, en français, par exemple :

- « Ajoute mon voyage au Pérou en août 2026 dans le calque voyages »
- « Change la couleur du calque Travail en vert »
- « Ajoute un calque Sport »
- « Fais un fond clair au lieu du fond sombre »

---

## 🗂️ Comment c'est fait

| Fichier | Rôle |
| --- | --- |
| `evenements.js` | **Le contenu** : les moments, les calques, la date de naissance |
| `index.html` | La structure de la page |
| `style.css` | Les couleurs, polices et l'apparence |
| `app.js` | Le moteur : dessin de la flèche, loupe, zoom, animations |
| `carte.js` | Le globe des voyages |
| `lib/` | Bibliothèques de cartographie et fond de carte du monde (ne pas modifier) |
| `photos/` | Les images |

C'est un site 100 % statique (HTML, CSS, JavaScript), sans installation ni compilation. Il est hébergé gratuitement par **GitHub Pages**.

Pour le voir sur son ordinateur : télécharge le projet et ouvre `index.html` dans un navigateur.

## 🌐 Nom de domaine

Le site peut être relié à un vrai nom de domaine (ex. `quentin-damalric.fr`) :

1. Acheter le domaine chez un registraire (OVH, Gandi, Cloudflare, Namecheap… environ 10 à 15 € par an).
2. Chez ce registraire, dans la zone DNS du domaine, ajouter :
   - 4 enregistrements **A** pour `@` : `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - 1 enregistrement **CNAME** pour `www` → `quentindamalric.github.io`
3. Sur GitHub : **Settings → Pages → Custom domain**, saisir le domaine, puis cocher **Enforce HTTPS** une fois le certificat prêt.
