# Design tokens

Source : les palettes Figma fournies (`colors-theme-dark.png`, `colors-theme-light.png`) et des mesures sur les maquettes. Les valeurs marquées **(mesuré)** ou **(à confirmer)** sont des estimations tirées des PNG : l'utilisateur peut les vérifier dans Figma.

**Les maquettes sont uniquement en thème sombre.** Le thème clair existe dans la palette mais, pour l'instant, seules deux de ses couleurs sont utilisées, en petite quantité (voir plus bas). La V0 est donc **en thème sombre seul**.

## Couleurs, thème sombre (thème de la V0)

| Token | Valeur | Usage |
|---|---|---|
| `bg.main` | `#16181D` | Fond de l'application |
| `bg.card` | `#21252E` | Cartes, tuiles, bouton secondaire |
| `text.main` | `#ECEFF4` | Titres, texte principal |
| `text.sub` | `#9AA3B2` | Sous-titres, légendes, `750/1000 XP` |
| `accent.main` | `#7AA2F7` | Boutons principaux, sélection, anneau actif |
| `accent.reward` | `#E0AF68` | Bulle du compagnon (fond), fin de barre d'XP, étincelles |

Valeurs dérivées observées sur les maquettes **(mesuré)** :

| Token | Valeur | Usage |
|---|---|---|
| `button.secondary.bg` | `#2B2F38` | Fond des boutons secondaires dans les cartes |
| `border.subtle` | `#4A5661` | Bordure fine des cartes et boutons secondaires (décision validée ; `#323943`, mesuré sur les PNG, abandonné) |
| `text.onAccent` | `#16181D` | Texte sur bouton bleu plein (utiliser `bg.main`) |
| `xp.bar.track` | `#2B2F38` | Fond de la barre d'XP |
| `xp.bar.fill` | dégradé `#7AA2F7` → `#E0AF68` | Remplissage de la barre d'XP, de gauche à droite |

## Couleurs, thème clair (palette prévue, usage limité)

| Token | Valeur |
|---|---|
| `bg.main` | `#F5F2EB` |
| `bg.card` | `#FAF8F4` |
| `text.main` | `#262930` |
| `text.sub` | `#637480` |
| `accent.main` | `#4F7CAC` |
| `accent.reward` | `#D9822B` |

Dans les maquettes sombres, l'utilisateur indique que deux couleurs du thème clair sont utilisées en petite quantité : la **bordure** (`light/text/sub`) et la **bordure de la bulle** (`light/accent/reward`). À l'implémentation : bordure de carte = `#4A5661` (token `border.subtle`), bordure de bulle = orange du SVG fourni (`#FF8D28`, voir `corrections.md` car cela diffère de `#D9822B`).

## Couleurs d'énergie

| Niveau | Valeur actuelle | Remarque |
|---|---|---|
| Grosse patate (`high`) | `#34C759` | Conservée |
| Mode normal (`normal`) | `#FFCC00` | Conservée |
| Batterie faible (`low`) | **`#B69CF0`** (mauve doux) | Remplace le rouge `#FF383C` (rouge vif interdit). Décision validée : le bleu-lavande `#8E9BE8` se confondait avec le bleu de sélection `#7AA2F7` |

Ces trois couleurs doivent être ajoutées à la palette en tokens `energy.low`, `energy.normal`, `energy.high`. Les icônes SVG d'énergie utilisent des couleurs en dur : les recolorer via les tokens à l'intégration.

## Typographie

- **Police** : Atkinson Hyperlegible, fournie en `.ttf` (Regular, Bold, Italic, BoldItalic) avec sa licence OFL. La convertir en **`.woff2`** et l'héberger dans `public/fonts/`. Pas de CDN. Conversion faite une seule fois avec `bunx wawoff2` (outil non ajouté au projet, décision validée).
- Pile de secours : `system-ui, sans-serif`.
- Chiffres : la police affiche un zéro barré (`0`), c'est voulu et utile pour l'XP.

Échelle estimée sur les maquettes **(à confirmer dans Figma)** :

| Rôle | Taille | Graisse |
|---|---|---|
| Titre d'écran (« On commence ? ») | 24 à 26 px | Bold |
| Titre de quête | 20 px | Bold |
| Texte courant et boutons | 16 px | Regular |
| Légende (« Étape 2 sur 5 », durée) | 13 à 14 px | Regular |
| Bulle du compagnon | 14 à 15 px | Regular |

Texte interdit sous 12 px.

## Espacements et arrondis

- Échelle d'espacement : **4, 8, 16, 24, 32**.
- Marges latérales de l'écran et de la carte : environ **24**.
- Rayons **(à confirmer)** : cartes environ 16, boutons environ 14, pastilles et puces entièrement arrondies (pill), tuile du compagnon environ 12.
- Cadre de référence des maquettes : 360 de large (exports à environ 2,29x : 824 × 1834).

## Composants

### Boutons
- **Principal** : fond `accent.main`, texte `bg.main`, pleine largeur de la carte.
- **Secondaire** : fond `button.secondary.bg`, bordure `border.subtle`, texte `text.main`.
- **Contour** (`Tiroir`) : fond transparent, bordure `accent.main`, texte `text.main`.
- États à implémenter : normal, appuyé (légère réduction d'échelle à 0,97 + éclaircissement), désactivé (opacité réduite, non cliquable), focus clavier visible.
- **Hauteur minimale : 48 px.** Mesure faite sur les maquettes : environ 38 px pour les boutons dans les cartes et environ 49 px pour ceux de la barre du bas. Les agrandir à 48 dans le code.

### Carte
Fond `bg.card`, bordure fine, rayon environ 16, padding 16 à 24. Contenu centré. Une seule carte principale par écran.

### Barre d'XP (en-tête)
Tuile du compagnon (environ 48 px), puis `Niv.` et le numéro, le ratio `xp/1000` à droite, la barre dessous (fine, fond `xp.bar.track`, dégradé de remplissage). Animation de remplissage : 600 ms, accélération douce.

### Bulle du compagnon
Fond `accent.reward`, bordure orange, texte sombre (`bg.main`), rayon environ 20. Deux formes fournies : `bubble-a.svg` (queue au centre bas, pointe vers le bas) et `bubble-b.svg` (queue en haut à gauche, pointe vers le haut). La queue est une partie fixe, le corps s'étire avec le texte.

### Pastilles d'énergie
- Version **compacte** (dans la carte de quête) : icône + libellé + durée.
- Version **choix** (écran 06) : trois tuiles égales, icône au-dessus du libellé, la tuile sélectionnée a une bordure `accent.main`.

### Case de micro-étape (éditeur et tiroir)
Case arrondie, coche `accent.main` quand terminée. Texte barré en `text.sub` quand terminée, jamais en rouge.

### Compagnon
SVG 200 × 200, même cadre pour les 5 états. En-tête : tuile d'environ 48 px. Carte : environ 105 px de haut. Les couleurs du compagnon sont propres à chaque SVG et ne se recolorent pas avec le thème.

## Animations (principes)

- Durées courtes : 150 à 250 ms pour les transitions, jusqu'à 600 ms pour les récompenses.
- Récompenses : étincelles, confettis légers, la barre d'XP qui monte. Pas de secousse brutale, pas de clignotement.
- Si `prefers-reduced-motion` ou réglage « Animations réduites » : remplacer les mouvements par de simples fondus.

## Ce qu'on évite

- Rouge vif, orange alarmant, icône « danger » sur n'importe quelle donnée utilisateur.
- Couleur qui signifie « mauvais » pour une énergie basse ou une quête non faite.
- Badge de compteur qui grandit (type `9+`).
