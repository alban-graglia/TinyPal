# Corrections à appliquer aux maquettes et assets reçus

Retours issus de la lecture du zip `tinypal-assets-v0`. L'utilisateur ne les refait pas dans Figma : **à appliquer à l'intégration**, sauf mention contraire.

## 1. Design

- [x] **Batterie faible : remplacer le rouge vif** (`#FF383C`) par le **mauve doux `#B69CF0`** (décision validée). Même forme de batterie. Raison : règle « pas de rouge vif » et éviter l'effet feu tricolore qui juge l'énergie basse comme « mauvaise ».
- [ ] **Retirer le badge « 9+ »** du bouton `Tiroir` (ou le remplacer par un simple point discret). Raison : un compteur qui grossit ressemble à un mur de tâches.
- [ ] **Bouton `Accueil` / `Vide-cerveau` de la barre du bas** : la couleur bleue pleine signifiait « tu es ici » sur 01 et 02 mais pas sur 03, 04 et 06. Règle retenue : bleu plein = écran courant, sur tous les écrans de la famille accueil (01, 02, 03, 04, 06). Voir `screens.md`.
- [ ] **Agrandir les boutons** à 48 px de haut minimum (mesure : environ 38 px dans les cartes).
- [x] **Ajouter à la palette** les couleurs d'énergie (voir `design-tokens.md`).
- [ ] **Bordure de la bulle** : le SVG fourni utilise `#FF8D28`, alors que la palette dit `light/accent/reward = #D9822B`. Garder le SVG (`#FF8D28`) sauf avis contraire de l'utilisateur.
- [ ] **Écran 09b** : ajouter un indicateur de compagnon sélectionné (anneau d'accent).
- [ ] **Écran 04** : la barre d'XP doit **monter** du total gagné (+125 en général, voir `screens.md`). La maquette la laisse à 750/1000. Voir `screens.md` pour l'animation.
- [ ] **Durées** : « ~ 10 h » est un texte d'exemple. Les durées prévues sont **5, 10 ou 25 minutes** (format « ~ 10 min »).

## 2. Textes

| Actuel | Corrigé |
|---|---|
| « Félicitation, tu viens de terminer une quête » | « Félicitations, tu viens de terminer une quête ! » |
| « Étape 1 terminé ! » | « Étape 1 terminée ! » |
| « Plus que 4 étapes !!! » | « Plus que 4 étapes ! » |
| « Créer ta première quête et laisse… » | « Crée ta première quête et laisse… » |
| « Vide cerveau » | « Vide-cerveau » |
| « Acceuil » (bouton du bas) | « Accueil » |
| Lorem ipsum (écran 02, sous-titre et bulle) | Voir les textes proposés dans `screens.md` |

## 3. Noms de fichiers à corriger (fait à l'étape 10)

| Actuel | Corrigé |
|---|---|
| `energy/energy-hight.svg` | `energy/energy-high.svg` |
| `energy/ernegy-normal.svg` | `energy/energy-normal.svg` |
| `companions/companion-racoon/companion-raccon-celebrate.svg` | `companions/companion-racoon/companion-racoon-celebrate.svg` |
| `note.md` | supprimer (remplacé par les documents de `docs/`) |
| `screens/02a-home-no-quest-chat.png` | `screens/02b-home-no-quest-chat.png` |
| `design-system/colors-themes/colors-theme-dark.png` | inchangé |
| `design-system/typography/*.ttf` | convertir en `.woff2` pour `public/fonts/` |

**États des compagnons : garder les noms de l'utilisateur** : `neutral`, `happy`, `focused`, `tired`, `celebrate`, pour les trois animaux (`raccoon`, `otter`, `red-panda`).

**1.0.1 : `racoon` devient `raccoon`** (faute d'orthographe corrigée par l'utilisateur, dossier et fichiers renommés). Les données de la 1.0.0 sont converties : base en version 2 (`src/data/db.ts`), anciennes sauvegardes acceptées à l'import (`upgradeCompanionId`).

## 4. Où placer les assets dans le projet (fait à l'étape 10, sauf le logo maskable)

| Asset fourni | Destination |
|---|---|
| `brand/logo.svg`, `logo-192.png`, `logo-512.png` | `public/icons/` |
| `brand/logo-maskable-512.png` (manquant) | `public/icons/` |
| `companions/**` | `src/assets/companions/<animal>/` |
| `energy/*.svg` | `src/assets/energy/` |
| `bubbles/*.svg` | `src/assets/bubbles/` |
| `design-system/typography/*.ttf` | à convertir, puis `public/fonts/` ; garder `OFL.txt` à côté |
| `design-system/colors-themes/*.png` | `docs/reference/` (référence visuelle) |
| `screens/*.png` | `docs/reference/screens/` (référence visuelle, pas utilisées par l'appli) |

## 5. Ce qui manque et sera comblé

| Manque | Traitement |
|---|---|
| Écrans 05 (vide-cerveau), 07 (éditeur), 08 (tiroir), fin de 09 (réglages) | Spécifiés par écrit dans `screens.md`, dans le style des maquettes ; à valider ensuite par l'utilisateur |
| `components.png` | Déduire les composants des maquettes (`design-tokens.md`) |
| `logo-maskable-512.png` | Généré à partir de `logo.svg` : motif dans la zone centrale (environ 80 %), fond plein jusqu'aux bords |
| Sons | Non fournis. Interface audio avec sons synthétisés (Web Audio) en attendant des fichiers |
| Nouvelles illustrations (autre compagnon, nouvelle icône) | **Ne pas en créer.** L'utilisateur les fournira plus tard |

## 6. Décisions à confirmer par l'utilisateur plus tard

- ~~Niveau 0 ou niveau 1 au départ~~ → **niveau 0** (décidé).
- ~~Titre de l'écran 02~~ → « Qu'est-ce qu'on fait maintenant ? » (décidé).
- ~~Accès aux réglages~~ → en touchant le compagnon de l'en-tête (décidé).
- Noms affichés des compagnons.
- ~~Ligne « Déjà N quêtes aujourd'hui »~~ → affichée à partir de 2 (décidé).
- Rayons d'arrondi et tailles de texte estimés (voir `design-tokens.md`).
