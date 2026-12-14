# TinyPal (nom de travail)

Application du quotidien pensée dès le départ pour les personnes avec un TDAH : prothèse de mémoire, anti-paralysie, dopamine sans culpabilité. Android d'abord, installable via un simple lien (PWA), partageable à des amis.

> Nom de travail : une appli « TinyPal » (parentalité) existe déjà sur les stores. Aucun souci pour un usage perso ou des tests par lien. À revérifier avant toute publication sur un store.

## Comment travailler avec moi

- Je ne suis pas développeur expert. Explique en **français simple**, sans jargon inutile.
- **Propose un plan court avant chaque grosse étape** et attends mon accord. Pas de grosses modifications surprises.
- Avance par **petites étapes testables**, avec un commit Git par étape.
- N'ajoute **aucune nouvelle dépendance** sans me la présenter (nom, rôle, poids).
- En cas de doute sur une règle de gamification ou un texte, **pose la question** plutôt que d'inventer.
- Tous les textes visibles sont en **français**, tutoiement, ton chaleureux et simple.

## Principes produit (à ne jamais enfreindre)

1. **Une seule chose à la fois** : l'écran principal montre une quête active et sa micro-étape, jamais un mur de tâches.
2. **Zéro punition** : pas de rouge vif, pas de « retard », pas de série cassée, pas de perte d'XP, pas de compteur de honte. Si la journée déraille, on repart de zéro sans commentaire.
3. **Pas de compteur qui s'accumule en menaçant** : pas de badge du type « 9+ » sur le tiroir.
4. **Capture ultra-rapide** : le vide-cerveau s'ouvre en un tap, un seul champ, rien d'autre.
5. **Récompense immédiate** à chaque validation : effet visuel, son, vibration (tous désactivables).
6. **Textes doux** : jamais « tu as échoué », « en retard », « tu n'as pas… ». Toujours formulé en positif.

## Stack décidée

- **TypeScript** + **Svelte 5** + **Vite**
- Gestionnaire de paquets et lanceur de commandes : **Bun** (Node.js n'est pas installé). Commandes : `bun install`, `bun run dev`, `bun run build`, `bun run test`, `bun run check`.
  - Les tests passent **toujours par `bun run test`** (qui lance Vitest), **jamais par `bun test`** (le lanceur de tests de Bun, différent de Vitest).
  - `package.json` garde des scripts standards (`dev`, `build`, `test`, `check`) pour pouvoir passer à Node plus tard sans rien réécrire.
  - Si un outil ne marche pas avec Bun, le signaler avant de contourner.
- **TypeScript reste en version 6** : `svelte-check` ne fonctionne pas avec TypeScript 7 (constaté à l'étape 0, sans lien avec Bun).
- Stockage local : **IndexedDB via Dexie** (jamais localStorage pour les données)
- PWA : **vite-plugin-pwa** (hors-ligne, installable, mises à jour automatiques). Installé à l'étape 19, réglé dans `vite.config.ts`, enregistré par `src/services/pwa.ts`. Pas de service worker pendant `bun run dev` : tester le hors-ligne avec `bun run build` puis `bun run preview`.
- Sons : **Web Audio API**. Haptique : **Vibration API** (Android Chrome)
- Animations : CSS + canvas léger (confettis, étincelles), pas de grosse librairie
- Tests : **Vitest** (surtout le moteur de gamification)
- Hébergement : **GitHub Pages** (voir « Publication et versions »)
- Sauvegarde : export / import **JSON**, sans serveur ni compte
- **Capacitor possible plus tard** pour de vraies notifications locales : garder le code compatible, ne rien installer maintenant

## Architecture et règle d'or

`src/core/` est de la **logique pure** : il ne connaît ni l'interface, ni la base de données, ni le navigateur. Il doit être testable seul.

```
tinypal/
├── CLAUDE.md
├── docs/                    # décisions, écrans, tokens, règles (lire avant de coder)
├── public/
│   ├── icons/               # logo PNG 192, 512, maskable, logo.svg
│   ├── fonts/               # Atkinson Hyperlegible en .woff2 (convertie depuis les .ttf fournis)
│   └── sounds/              # .ogg + .mp3 (à venir)
├── src/
│   ├── core/
│   │   ├── models/          # types : Quest, Step, BrainDump, GameEvent, Energy, Status
│   │   ├── gamification/    # XP, niveaux, critique, journée à 4 h
│   │   └── rules/           # tirage au sort, règles de sélection selon l'énergie
│   ├── data/
│   │   ├── db.ts            # schéma Dexie
│   │   ├── repositories/    # quêtes, vide-cerveaux, événements, réglages
│   │   └── backup/          # export / import JSON versionné
│   ├── services/            # audio, haptics, pwa (seul dossier touché par Capacitor)
│   ├── assets/              # SVG importés par l'UI : companions/, energy/, bubbles/
│   ├── ui/
│   │   ├── screens/         # un dossier par écran (voir docs/screens.md)
│   │   ├── components/      # carte de quête, barre XP, boutons, bulle, pastilles d'énergie
│   │   ├── companion/       # affichage du compagnon selon son état
│   │   ├── effects/         # confettis, étincelles, coup critique
│   │   └── theme/           # tokens (docs/design-tokens.md)
│   ├── app/                 # point d'entrée, navigation simple, état global
│   └── i18n/                # tous les textes français
└── tests/                   # tests de core/
```

## Règles de code

- Aucune règle de gamification dans les composants Svelte : tout passe par `core/gamification`.
- Le **niveau n'est jamais stocké** : il se calcule toujours depuis l'XP totale (impossible de redescendre).
- **Chaque validation écrit un événement horodaté** dans le journal (voir `docs/gamification-and-data.md`). C'est ce qui permettra d'ajouter des combos plus tard.
- Le hasard (coup critique, tirage) passe par un **générateur injectable** pour pouvoir tester.
- Aucune couleur écrite en dur dans les composants : uniquement les tokens du thème.
- Les textes ne sont **jamais écrits en dur** dans les composants : tout vient de `src/i18n/`.
- Tout doit fonctionner **hors-ligne** et sans compte.
- Le son et la vibration doivent **échouer silencieusement** si indisponibles ou désactivés.

## Accessibilité et confort (public TDAH)

- Zones tactiles **48 px minimum** (les boutons des maquettes sont un peu plus petits : les agrandir à l'implémentation).
- Boutons principaux gros, **placés dans le bas** de l'écran (pouce).
- Respecter `prefers-reduced-motion` et le réglage « animations réduites ».
- Sons courts (moins de 1 s), volume bas par défaut, jamais stridents.
- Police **Atkinson Hyperlegible**, hébergée en local.
- Contrastes confortables, pas de clignotement.

## Documentation à lire avant de coder

| Fichier | Contenu |
|---|---|
| `docs/screens.md` | Chaque écran : intention, états, textes français, animations |
| `docs/design-tokens.md` | Couleurs, typographie, espacements, composants |
| `docs/gamification-and-data.md` | XP, niveaux, critique, tirage, modèle de données, sauvegarde |
| `docs/corrections.md` | Corrections à appliquer aux maquettes et assets reçus (renommages inclus) |

## Assets fournis (zip `tinypal-assets`)

> Intégrés à l'étape 10 : le dossier `tinypal-assets/` n'existe plus. Images dans `src/assets/`, logo et polices (woff2) dans `public/`, maquettes et palettes dans `docs/reference/`.

Logo, 3 icônes d'énergie, 2 bulles, 3 compagnons (`raccoon`, `otter`, `red-panda`) en 5 états chacun (`neutral`, `happy`, `focused`, `tired`, `celebrate`), 200 × 200, `viewBox="0 0 200 200"`, palettes, polices, et les écrans en PNG. Les maquettes sont **uniquement en thème sombre**.

Pas encore fournis : sons, `components.png`, écrans 05, 07, 08 (spécifiés par écrit dans `docs/screens.md`). Les sons sont synthétisés (Web Audio, `src/services/sounds.ts`) et remplaçables par des fichiers.

`logo-maskable-512.png` a été fabriqué à l'étape 19 à partir de `docs/reference/logo-maskable.svg` (logo à 72 % sur fond `bg.main`), converti une seule fois avec `bunx @resvg/resvg-js-cli --fit-width 512` (outil non ajouté au projet). Si le logo change, refaire la même conversion.

## Publication et versions

- Dépôt public : `github.com/alban-graglia/TinyPal`. Appli en ligne : **https://alban-graglia.github.io/TinyPal/**
- Chaque **push** sur `main` relance `.github/workflows/deploy.yml` : tests, vérification, build, puis mise en ligne. Si un test échoue, rien n'est mis en ligne.
- L'adresse de l'appli en ligne est `/TinyPal/` (réglée dans `vite.config.ts`, pour le build et la prévisualisation). En développement, elle reste `/`.
- **Je fais les commits, jamais les push** : c'est l'utilisateur qui publie, avec GitHub Desktop (« Push origin »).
- Les commits de ce dépôt sont signés avec l'adresse noreply GitHub (réglée dans la config locale du dépôt). Ne jamais y remettre d'adresse e-mail personnelle.
- **Nouvelle version** : augmenter `version` dans `package.json` (affichée dans Réglages → À propos), ajouter une section en haut de `PATCHNOTES.md` (« Nouveau », « Amélioré », « Corrigé », en français clair ; **ton neutre et professionnel, sans tutoiement ni adresse au lecteur** : on présente simplement les modifications. Exception à la règle du tutoiement, qui vaut pour les textes de l’appli), puis poser un tag `vX.Y.Z` annoté.
- Versions : 1.0.0 = première version publique (2026-12-10). 1.0.1 = corrections et petits conforts (2026-12-14).

## Périmètre de la V0 (livrée en 1.0.0)

À faire : écrans de `docs/screens.md`, XP + niveaux, coup critique, compteur du jour, vide-cerveau, tiroir, tirage au sort selon l'énergie, choix du compagnon, réglages, export / import, PWA installable hors-ligne.

Reporté : combos de session, timer actif, thème clair et thème « très calme », progression détaillée, QG et déblocages du compagnon, notifications.
