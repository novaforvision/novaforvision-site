# novaforvision.com

Site vitrine de NOVA FOR VISION, studio de postproduction, VFX et création IA basé à Liège.

Le site est un seul lieu en 3D : une étoile s'ouvre dans un mur de béton, on entre, et chaque page est un endroit de ce lieu. Direction validée par Nathan le 22 décembre 2026.

| Page | Endroit |
|---|---|
| Accueil | la façade, la nef (six films), le puits sous la pluie, l'escalier de sortie |
| Projets | la rotonde (quinze films en cercle) et la galerie (les images d'un projet) |
| Services | l'atelier (cinq prestations, puis les six étapes peintes au sol) |
| Studio | le puits |
| Contact | l'escalier de sortie |

## Fichiers

- `index.html`, `projets/`, `services/`, `studio/`, `contact/` et `en/` : les pages. Tous les textes y sont écrits en HTML (Google, lecteurs d'écran, version sans 3D).
- `lieu/` : la feuille de style, le programme (`lieu.js`), les plans des salles, la lumière calculée (`lum-*.webp`) et les matières (`t/`).
- `media/` : les films, les images, et `media/boucles/` pour les extraits joués dans les salles.
- `mentions-legales/`, `404.html`, `sitemap.xml`, `.well-known/`.
- `mail/` : images de l'e-mail de prospection. Ne pas renommer ni supprimer : les e-mails déjà envoyés les utilisent.
- `v1/` : sauvegarde de l'ancienne page unique (hors Google), avec ses fichiers dans `assets/` et `media/`.
- `source/` : de quoi refaire les pages et le lieu. Rien de ce dossier n'est chargé par le site.

## Modifier

- Un texte ou un projet : `source/contenu.py` (français et anglais côte à côte), puis `python3 contenu.py` depuis `source/`.
- Un film de plus : la fiche dans `contenu.py`, son nom dans `ORDRE` de `lieu.py` au même rang, puis `python3 lieu.py rotonde`, `cuire rotonde 576`, `python3 coder.py rotonde`. La rotonde s'agrandit toute seule. Si l'artiste entre dans `CLIENTS`, changer `ROUE.n` dans `visites.js`.
- Une caméra, un arrêt, une lumière : `source/src/visites.js`, puis `bash construire.sh`.
- Un mur, une salle : `source/lieu.py` (plan), `source/cuire.c` (calcul de la lumière), `source/coder.py` (image finale).
- Après chaque changement de `lieu.js` ou `lieu.css`, augmenter `VER` dans `contenu.py`.

## Règles

- Sans 3D (navigateur ancien), le site devient une page simple qui se lit de haut en bas.
- « Réduire les animations » est respecté : on passe d'un arrêt à l'autre en fondu.
- La langue suit le navigateur : français si le français passe avant l'anglais, anglais pour tous les autres. `?lang=fr` ou `?lang=en` à la fin d'une adresse force une version. Pas de bouton de langue. Les robots de Google lisent chaque page telle quelle.
- La définition de l'image s'adapte à la machine. Maj + Alt + M affiche la vitesse.
- three.js 0.170 (licence MIT) est inclus dans `lieu.js`. Polices Geist (licence SIL OFL 1.1).

Publié avec GitHub Pages, sans étape de build.
