# Illustrations de Micropolia — fiche de commande

Le site affiche un dessin provisoire pour chaque image. **Dès que vous déposez un fichier au bon nom dans
`src/assets/illustrations/`, il le remplace**, sans toucher au code. Rien d'autre à faire.

## 8 images à produire

| Fichier | Où il sert | Taille conseillée | Fond | Priorité |
|---|---|---|---|---|
| `hub-map.webp` | Icône « Plan des rues » (en haut de chaque page) | 512 × 512 | transparent | 1 |
| `hub-mail.webp` | Icône « Boîte postale » | 512 × 512 | transparent | 1 |
| `hub-square.webp` | Icône « Place publique » | 512 × 512 | transparent | 1 |
| `hub-journal.webp` | Icône « Journal de bord » | 512 × 512 | transparent | 1 |
| `guide.webp` | Personnage guide de l'accueil, à côté de la bulle | 640 × 900 | transparent | 2 |
| `mascot.webp` | Mascotte de l'accueil, à côté de l'astuce du jour | 400 × 520 | transparent | 2 |
| `logo.webp` | Emblème, dans la barre du haut | 512 × 512 | transparent | 3 |
| `coma.webp` | Page de coma : fantôme vert et pierre tombale « RIP » | 512 × 512 | transparent | 3 |

Formats acceptés : `.webp` (conseillé), `.png`, `.jpg`, `.svg`. Poids visé : moins de 200 Ko par image.
Les icônes s'affichent à 56 px (mobile) et 96 px (ordinateur) : prévoir un dessin lisible en petit.

## Style commun (à coller au début de chaque prompt)

> Cartoon game illustration, mobile-game UI style. Bold dark violet outline (#2b1d6e, thick and even),
> glossy soft highlights, simple flat gradient shading, rounded friendly shapes, slightly chunky proportions.
> Light comes from the top left. Cheerful, clean, high contrast. Isolated on a transparent background,
> centered, 8% empty margin around. No text, no letters, no logo, no watermark, no frame, no photorealism.

**Palette du site** (pour rester cohérent) : violet `#7146fd`, bleu `#2166f6`, framboise `#be185d`,
vert `#047857`, turquoise `#0e7490`, or `#f6c453`, orange `#c2410c`, crème `#fff4cf`, encre `#2b1d6e`.

**Les quatre icônes se posent sur la même petite île** : une tuile herbeuse isométrique flottante, bord épais,
vert doux (`#9be07a`, côtés `#5fae52`). Gardez-la identique d'une icône à l'autre.

## Prompts (en anglais : les générateurs d'images y répondent mieux)

### `hub-map` — Plan des rues
> [Style commun] A small floating isometric grass tile. On it, a half-unfolded paper city map with a tiny
> street grid, a blue river and little buildings, and a large red map pin standing above it.
> Object centered, square image.

### `hub-mail` — Boîte postale
> [Style commun] A small floating isometric grass tile. On it, a cute red arched mailbox on a wooden post,
> with a small yellow flag up, and a white envelope sticking out of the slot.
> Object centered, square image.

### `hub-square` — Place publique
> [Style commun] A small floating isometric grass tile. On it, a golden two-tier town-square fountain with
> bright blue water and a few sparkling water jets and drops.
> Object centered, square image.

### `hub-journal` — Journal de bord
> [Style commun] A small floating isometric grass tile. On it, a thick purple leather logbook, open, with
> cream pages with faint handwriting lines, a golden clasp and a small golden key attached.
> Object centered, square image.

### `guide` — le guide (portrait en pied, 640 × 900)
> [Style commun] Full-body friendly city guide character for a futuristic city-state game, standing in a
> relaxed three-quarter pose, one hand raised in a welcoming wave, warm smile. Young adult, original design,
> short wavy brown hair, wearing a violet and blue jacket with a small skyline badge, light trousers and
> comfortable shoes. Expressive big eyes. Vertical image, full body visible, feet included.

*Variante sans genre : remplacer par « androgynous, neutral » ; variante masculine ou féminine selon votre choix.*

### `mascot` — la mascotte (400 × 520)
> [Style commun] A tiny cheerful companion mascot: a round, bouncy little robot creature with a glass dome
> head, big sparkling eyes, rosy cheeks, a small antenna shaped like a tiny city skyline, short stubby arms,
> one waving. Soft sky-blue body with violet accents. Vertical image, full body.

### `logo` — l'emblème (512 × 512)
> [Style commun] Round badge emblem: a glass dome seen from the front sheltering a tiny skyline of five
> rounded towers of different heights, violet to blue gradient background circle, golden rim. Symmetrical,
> readable at 40 pixels. Square image.

### `coma` — page de coma (512 × 512)
> [Style commun] A cute lime-green ghost peeking from behind a grey gravestone engraved "RIP" (the only
> letters allowed here), a small hand sticking out of the grass at the foot of the stone. Slightly
> comical, not scary. Square image.

## État des livraisons

- **Reçues (1er décembre 2026) : `hub-map`, `hub-mail`, `hub-square`, `hub-journal`.** Elles ont été envoyées en `.jpg` avec le damier gris et blanc **dessiné dans l'image** (un `.jpg` ne peut pas être transparent). J'ai retiré le damier et l'ombre par traitement d'image, refait une ombre douce en vraie transparence, et recadré les quatre avec le même cadre (512 × 512, `.webp`). Le résultat est propre, mais il reste de petites imperfections de bord (un léger liseré sombre autour de l'île, quelques éclats du halo de la fontaine) : **si vous pouvez fournir les originaux en `.png` ou `.webp` avec une vraie transparence, ils les remplaceront avec un meilleur rendu.**
- **À fournir : `guide`, `mascot`, `logo`.** Les fichiers déposés dans votre dossier ne sont pas parvenus jusqu'ici (votre copie locale n'est pas synchronisée avec le dépôt). Envoyez-les en pièce jointe dans la conversation, ou ajoutez-les au dépôt (`git add src/assets/illustrations`, puis `commit` et `push`).

### Retirer le damier vous-même (guide, mascotte, logo)

Le script `scripts/remove-checkerboard.py` retire le damier dessiné dans une image, refait une ombre douce
transparente, recadre et écrit un `.webp` à vraie transparence. Il n'efface jamais l'original : il le range
dans `art-originals/` (ignoré par git). Il lui faut Pillow et numpy (`pip3 install pillow numpy`).

Depuis la racine du projet, sur votre Mac :

```
python3 scripts/remove-checkerboard.py src/assets/illustrations/guide.jpg --shadow feet --size 640
python3 scripts/remove-checkerboard.py src/assets/illustrations/mascot.jpg --shadow feet
python3 scripts/remove-checkerboard.py src/assets/illustrations/logo.jpg --shadow none
```

Pour chaque image, il affiche le chemin d'un **aperçu sur trois fonds de couleur** : ouvrez-le avant de garder
le résultat. `--shadow tile` convient aux îles, `feet` aux personnages, `none` à un emblème. Si un bord est mal
détouré, gardez l'original et envoyez-le-moi : on ajuste.

Ensuite : rechargez la page, puis `git add src/assets/illustrations`, `git commit`, `git push`.

### Comment vérifier qu'une image est vraiment transparente

Un damier gris et blanc affiché par un logiciel de retouche est normal ; il l'est **aussi quand il est dessiné dans l'image** : les deux cas se ressemblent. Pour le savoir : posez l'image sur un fond de couleur (dans Keynote, Figma, ou un simple navigateur avec un fond rose). Si le damier reste visible, il est dans les pixels. Un `.jpg` n'est jamais transparent : exportez en `.png` ou `.webp`.

## Conseils de fabrication

- **Fond transparent** : si l'outil ne sait pas le faire, demandez « on a plain solid white background » et
  retirez le fond ensuite (remove.bg, Photoshop, Photopea…). Vérifiez qu'aucun halo blanc ne reste sur le bord.
- **Cohérence** : générez les quatre icônes dans la même session, avec la même phrase de style, et gardez
  la même île. Si le style dérive, redonnez une icône déjà réussie comme référence.
- **Visage du guide** : générez plusieurs variantes avant de choisir ; une fois choisi, gardez cette image
  comme référence pour les futures poses (félicitations, réflexion…) : le jeu pourra en changer selon la situation.
- **Droits** : n'utilisez pas de références à d'autres jeux ou personnages existants, et gardez la preuve de
  l'outil et de la licence utilisés (nécessaire avant l'ouverture au public).
- **Ensuite** : déposez les fichiers dans `src/assets/illustrations/`, lancez `npm run dev`, regardez l'accueil
  et la barre d'icônes ; dites-moi ce qu'il faut ajuster (cadrage, taille, ombre).
