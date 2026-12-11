# Gamification et modèle de données (V0)

Règles **validées par l'utilisateur**. Toute modification passe par lui.

## Règles d'XP

| Règle | Valeur |
|---|---|
| Micro-étape validée | **+25 XP** |
| Quête terminée | **+100 XP** de bonus, en plus de l'XP des étapes |
| Quête sans micro-étapes | Terminée en un seul geste : **+100 XP** (pas d'XP d'étape) |
| Vide-cerveau capturé | **+5 XP**, plafonné à **10 captures récompensées par jour** |
| Coup critique de focus | **1 chance sur 8** à chaque micro-étape validée ; l'XP de cette étape est doublée (**+50**). Le bonus de quête n'est jamais doublé. Pas de garantie, pas de série |
| Niveau | **1000 XP par niveau**, progression régulière |
| Perte d'XP | **Jamais** |
| Compteur du jour | Nombre de quêtes terminées aujourd'hui, **remis à zéro à 4 h du matin** (heure locale), sans aucun message de perte |
| Combos de session | **Reportés après la V0** |

Exemple : une quête de 5 étapes rapporte 5 × 25 + 100 = **225 XP**, soit environ 4 à 5 quêtes par niveau.

### Calcul des niveaux
- `xpTotal` : seule valeur de progression stockée.
- `niveau = floor(xpTotal / 1000)` et `xpDansLeNiveau = xpTotal % 1000`.
- On commence au **niveau 0** (décision validée) : à 0 XP, l'en-tête affiche « Niv. 0 ».
- La barre de l'en-tête affiche `xpDansLeNiveau / 1000`.
- Le niveau n'est **jamais stocké**, uniquement calculé.
- Quand une validation fait franchir un niveau : animation de la barre jusqu'à 100 %, puis départ du niveau suivant, bulle « Niveau N atteint ! », son `level-up`.

### Jour de référence
`jourClé` = date locale du moment, sauf si l'heure **affichée sur la montre** est avant 4 h : on prend alors la veille. Une validation à 2 h du matin compte pour la veille. On ne retire pas « 4 heures réelles » : le jour du passage à l'heure d'été (nuit de 23 heures), 4 h 30 tomberait à tort sur la veille. Ce calcul est fait dans `core/gamification`, jamais dans l'interface.

## Quêtes

### Statuts et transitions
| Statut | Signification | Transitions possibles |
|---|---|---|
| `active` | La quête en cours (une seule à la fois) | → `reserve`, → `aside`, → `done` |
| `reserve` | Rangée, prête à être piochée | → `active`, → `aside`, → `archived` |
| `aside` | Mise de côté volontairement | → `reserve`, → `active`, → `archived` |
| `done` | Terminée | → `reserve` (refaire plus tard), → `archived` |
| `archived` | Archivée (réversible) | → `reserve` |

Règles :
- Une quête `active` ne s'archive pas directement : on la range ou on la met de côté d'abord (décision validée).
- On passe en `done` uniquement en validant la dernière micro-étape, ou par « Terminer cette quête » (+100 XP) pour une quête sans micro-étape **restante** : quête sans étapes, ou dont l'étape restante a été supprimée en la modifiant (décision validée).
- On ne modifie qu'une quête `active`, `reserve` ou `aside`.
- **Une seule quête `active`** à la fois. En activer une autre renvoie l'ancienne en `reserve`, **sans perdre les micro-étapes déjà faites**.
- **Refaire une quête terminée** (`done` → `reserve`) : ses micro-étapes repartent à zéro (`doneAt` vidé, `completedAt` vidé) et elle rapporte de nouveau de l'XP normalement. Les événements passés restent dans le journal. (Décision validée.)
- **Pas de décochage** : une micro-étape validée ne peut pas être décochée.
- **Supprimer une micro-étape déjà faite ne retire jamais d'XP** : son événement reste dans le journal.
- Aucune notion de retard, d'échéance dépassée ou d'expiration.
- Les statuts sont **neutres** dans l'interface (voir `screens.md`).

### Tirage au sort
Entrée : énergie choisie (`low`, `normal`, `high`).
1. Candidates = quêtes `reserve` dont l'énergie est **égale ou inférieure** à l'énergie choisie (ordre : `low` < `normal` < `high`).
2. Exclure la quête qui vient d'être proposée (si d'autres existent).
3. Tirage **uniforme** parmi les candidates.
4. Aucune candidate : renvoyer « aucune », l'interface propose de créer une quête.

Le générateur aléatoire est **injectable** (pour les tests).

## Modèle de données

### Quest (quête)
| Champ | Type | Remarque |
|---|---|---|
| `id` | texte unique | |
| `title` | texte | 1 à 80 caractères, obligatoire |
| `energy` | `low` / `normal` / `high` | défaut `normal` |
| `durationMin` | `5` / `10` / `25` / aucune | facultatif |
| `status` | voir ci-dessus | |
| `steps` | liste de Step | peut être vide, maximum 10 en V0 |
| `createdAt` | date | |
| `completedAt` | date ou vide | |
| `sourceBrainDumpId` | texte ou vide | si créée depuis un vide-cerveau |

### Step (micro-étape)
| Champ | Type |
|---|---|
| `id` | texte unique |
| `text` | texte court, 1 à 120 caractères |
| `doneAt` | date ou vide (horodatage de validation) |

Pour tous les textes saisis (titre, étape, idée), les espaces autour sont retirés avant de vérifier la longueur : un texte fait d'espaces seulement compte comme vide. Un emoji compte pour un caractère.

### BrainDump (vide-cerveau)
| Champ | Type | Remarque |
|---|---|---|
| `id` | texte unique | |
| `text` | texte | 1 à 500 caractères |
| `createdAt` | date | |
| `state` | `inbox` / `converted` / `archived` | |
| `questId` | texte ou vide | renseigné quand converti |

### GameEvent (journal d'événements)
Chaque validation écrit **un événement horodaté** et ne le modifie jamais. C'est ce qui permettra d'ajouter les combos plus tard sans toucher à la base.

| Champ | Type | Remarque |
|---|---|---|
| `id` | texte unique | |
| `type` | `step_done` / `quest_done` / `braindump_captured` | |
| `at` | date | heure exacte |
| `dayKey` | texte `AAAA-MM-JJ` | jour de référence (règle des 4 h) |
| `xp` | nombre | XP réellement gagnée (0 si plafond atteint) |

Chaque type porte **uniquement** ses propres champs (décision validée) :

| Type | Champs en plus |
|---|---|
| `step_done` | `questId`, `stepId`, `critical` (booléen, `true` si coup critique) |
| `quest_done` | `questId` |
| `braindump_captured` | `brainDumpId` |

Les dates sont stockées en texte ISO (`2026-12-10T16:35:00.000Z`) et une valeur absente vaut `null`.

`xpTotal` peut toujours être **recalculé** en sommant les événements (utile pour vérifier une sauvegarde importée).

### Progression
`xpTotal` (nombre). C'est tout.

### Settings (réglages)
| Champ | Défaut |
|---|---|
| `companion` | `raccoon` (`raccoon`, `otter`, `red-panda`) |
| `soundOn` | `true` |
| `volume` | `0.3` (30 %, sur une échelle de 0 à 1) |
| `hapticsOn` | `true` |
| `reducedMotion` | `auto` (suit le téléphone) ; autres valeurs : `on` (toujours réduites), `off` (jamais) |
| `onboardingDone` | `false` |
| `stepsTipSeen` | `false` (conseil des micro-étapes déjà affiché, une seule fois pour toujours) |

## Sauvegarde

- **Export** : un fichier JSON contenant `schemaVersion`, la date d'export, les quêtes, les vide-cerveaux, les événements, la progression et les réglages.
- **Import** : valider le format et la version avant d'écrire quoi que ce soit ; demander une confirmation (« Cela remplacera tes données actuelles. ») ; en cas de fichier invalide, ne rien modifier et afficher un message neutre.
- **Version du format** : `schemaVersion` vaut `1`. Un fichier d'une version inconnue (par exemple venant d'une version future de l'appli) est refusé sans rien modifier.
- **Vérification complète avant écriture** : chaque quête, étape, idée et événement est vérifié (types, limites, dates), ainsi que l'absence d'identifiants en double et de plusieurs quêtes actives. Les champs inconnus sont ignorés.
- **Réglages** : un réglage absent du fichier prend sa valeur par défaut ; un réglage présent mais invalide fait refuser le fichier.
- **Écart d'XP à l'import** : si le `xpTotal` du fichier ne correspond pas à la somme des événements, on garde la **somme des événements** (décision validée).
- Aucun serveur, aucun compte : les données restent sur l'appareil de l'utilisateur.

## Tests prioritaires (Vitest)

- XP d'une étape, d'une quête (avec et sans étapes), d'une capture, avec plafond de 10 par jour.
- Passage de niveau et impossibilité de baisser l'XP.
- Coup critique avec un générateur aléatoire imposé (déclenche à 1/8, double seulement l'étape).
- `dayKey` autour de 4 h du matin et au changement d'heure.
- Tirage au sort : filtrage par énergie, exclusion de la dernière proposée, cas sans candidate.
- Une seule quête active, avec conservation de la progression des étapes.
- Export puis import : les données identiques ressortent.
