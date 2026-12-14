# Écrans de la V0

Les maquettes PNG sont dans `tinypal-assets/screens/` (thème sombre uniquement). Ce document donne, pour chaque écran, l'**intention**, les **états**, les **textes français** (corrigés), les **actions** et les **animations**.

Légende : **[maquette]** = écran dessiné par l'utilisateur. **[proposé]** = écran non dessiné, spécifié ici dans le style des maquettes, à valider par l'utilisateur.

## Structure commune

Tous les écrans partagent trois zones.

1. **En-tête**
   - À gauche : tuile avec le **compagnon** (son état change selon l'écran), puis `Niv. N`, la barre d'XP du niveau en cours et `xp/1000 XP`.
   - À droite : bouton contour `Tiroir`, **sans badge de compteur** (voir `corrections.md`).
2. **Carte centrale** : le seul contenu de l'écran. Elle est centrée verticalement.
3. **Barre du bas** : deux boutons, `Vide-cerveau` et `Accueil`. Règle proposée : le bouton bleu plein indique **l'écran où l'on se trouve** (`Accueil` sur 01, 02, 03, 04 et 06 ; `Vide-cerveau` sur 05). L'autre est en gris.

**Bulle du compagnon** : bulle orange avec queue, réservée aux messages courts d'encouragement. Elle pointe vers le compagnon qui parle : celui de la carte (écran 01 et 02) ou celui de l'en-tête (autres écrans). Maximum deux lignes. Une bulle disparaît seule après environ 4 secondes ou au prochain tap.

**État du compagnon dans l'en-tête** : `neutral` par défaut, `focused` quand une quête est active, `celebrate` sur la fin de quête, `happy` après une capture ou une validation.

---

## 01 · home-first-use [maquette]

- **Intention** : première ouverture. Accueillir sans submerger. Une seule action possible.
- **Compagnon** : `neutral`, dans la carte. En-tête : `Niv. 0`, `0/1000 XP`, barre vide.
- **Bulle** : « Bienvenue sur TinyPal »
- **Titre** : « On commence ? »
- **Sous-titre** : « Crée ta première quête et laisse TinyPal t'aider à mieux t'organiser au quotidien ^^ »
- **Bouton principal** : « Créer ma première quête » → écran 07 (mode minimal)
- **Tiroir** : `0`. Ne pas afficher de pastille.
- **Après la première quête créée**, cet écran ne réapparaît plus. Ensuite, l'accueil dépend de l'état (02, 03 ou 04).

## 02 · home-no-quest [maquette, textes à finaliser]

- **Intention** : aucune quête active. Inviter doucement à en piocher une, sans pression.
- **Compagnon** : `neutral`.
- **Titre** : « Qu'est-ce qu'on fait maintenant ? » (décision validée)
- **Sous-titre** (remplace le lorem ipsum) : « Pioche une quête selon ton énergie, ou crée-en une nouvelle. »
- **Bulle** (variante 02a-chat, remplace le lorem ipsum), une phrase au hasard parmi :
  - « Un petit pas suffit pour démarrer. »
  - « Quand tu veux, je suis là. » (version neutre, décision validée)
  - « On y va à ton rythme. »
- **Boutons** : « Piocher une quête » (principal) → écran 06 ; « Créer une nouvelle quête » (secondaire) → écran 07.
- **Cas réserve vide** : un seul bouton « Créer une quête » (décision validée : pas de doublon, pas de « de la journée »), et le sous-titre devient « Ta réserve est vide, c'est le moment d'en créer une. »

## 03 · home-quest-active [maquette]

- **Intention** : en 3 secondes, savoir quelle est la prochaine micro-étape, et pouvoir la valider d'un tap.
- **Compagnon** : `focused` dans l'en-tête.
- **Carte** :
  - Pastille d'énergie (icône + libellé) à gauche, durée à droite : « ~ 10 min » (5, 10 ou 25 min, ou rien si non renseignée).
  - Titre de la quête.
  - « Étape 2 sur 5 » (masqué si la quête n'a pas de micro-étapes).
  - Zone centrale : le texte de la micro-étape en cours.
  - Bouton principal : « Valider cette micro-étape ».
- **Quête sans micro-étapes** : la zone centrale affiche le titre, et le bouton devient « Terminer cette quête ».
- **Variante 03b avec bulle** après une validation : « Étape 1 terminée ! +25 XP. Plus que 4 étapes ! » (accord : « terminée »). Si l'étape était un coup critique : « Coup critique de focus ! +50 XP ». Dernière étape : pas de bulle, on enchaîne vers l'écran 04.
- **Animation à la validation** : la micro-étape se « dépose » (légère translation vers le haut et fondu), la suivante arrive depuis le bas, la barre d'XP monte, courtes étincelles. Son `step-complete`, vibration `validate`. Critique : étincelles dorées plus larges, son `critical`, vibration `celebrate`.
- **Timer** : en V0, **pas de minuteur actif**. Seule la durée estimée est affichée. Le minuteur doux viendra après.
- **Mettre de côté** : un petit lien discret « Mettre cette quête de côté » sous la carte, qui la renvoie en réserve sans aucune perte.

## 04 · home-quest-finish [maquette]

- **Intention** : célébrer, sans pression de continuer.
- **Compagnon** : `celebrate`, dans la carte et dans l'en-tête.
- **Titre** : « Quête terminée »
- **Sous-titre** : « Félicitations, tu viens de terminer une quête ! » puis la ligne du **total gagné avec la dernière validation** : `+125 XP` (dernière étape + bonus de quête), `+150 XP` si la dernière étape était un coup critique, `+100 XP` pour une quête sans micro-étapes.
- **Compteur du jour** (décision validée) : petite ligne « Déjà N quêtes aujourd'hui », affichée seulement à partir de la 2e quête du jour.
- **Boutons** : « Piocher une nouvelle quête » (principal) → 06 ; « Créer une nouvelle quête » (secondaire) → 07.
- **Animation** : la barre d'XP **monte** du même total (+125, +150 ou +100 ; la maquette ne le montre pas). Confettis légers, son `quest-complete`, vibration `celebrate`. Si le niveau augmente : la bulle indique « Niveau 5 atteint ! » et l'animation de barre passe par 100 % puis repart.
- Au tap sur un bouton ou après environ 8 secondes sans action, l'écran revient à l'état 02.

## 05 · brain-dump (vide-cerveau) [proposé]

- **Intention** : noter une idée en moins de 2 secondes, sans rien décider d'autre.
- **Accès** : bouton `Vide-cerveau` de la barre du bas, depuis n'importe quel écran. Le bouton devient bleu.
- **Compagnon** : `neutral` (en-tête). Aucune carte de quête sur cet écran.
- **Bulle** : « Vide ta tête, je garde ça pour plus tard. »
- **Clavier** ouvert automatiquement, curseur dans le champ.

### 05 · état vide
- Carte avec un seul champ de texte multiligne, hauteur d'environ 4 lignes.
- Placeholder : « Qu'est-ce qui te passe par la tête ? »
- Bouton « Noter » : **désactivé** (gris, non cliquable).
- Aucun autre champ (pas de catégorie, de priorité, de date).

### 05b · état saisie
- Le texte apparaît. Le bouton « Noter » devient bleu (actif).
- Aucun compteur de caractères visible. Limite technique : 500 caractères.

### 05c · état capturé
- Le champ se vide, le compagnon passe en `happy`, la carte affiche une coche douce.
- Texte : « C'est noté ! » avec, en petit, `+5 XP` (uniquement tant que le plafond de 10 captures récompensées du jour n'est pas atteint ; au-delà, seulement « C'est noté ! »).
- Après environ 1,2 seconde, la carte revient à l'état vide avec le clavier ouvert, prête pour une autre idée. Bouton secondaire « Terminer » **toujours visible**, qui revient à l'écran précédent (décision validée).
- Pas de « Transformer en quête » ici (l'état capturé est trop court) : la transformation se fait depuis le tiroir. Une idée tapée mais pas notée n'est pas retenue en quittant l'écran (décision validée : l'écran reste ultra-rapide).
- Son `capture` (très discret), vibration `tap` légère.

## 06 · pick-quest [maquette]

- **Intention** : lever la paralysie du choix. L'énergie du moment filtre, le hasard décide.
- **Compagnon** : `neutral` (en-tête).
- **Bulle** : « Choisis ton niveau de batterie du moment, puis pioche une petite quête. »
- **Carte** :
  - Libellé : « Mon énergie du moment : »
  - Trois pastilles : « Batterie faible » / « Mode normal » / « Grosse patate ». L'énergie sélectionnée a une bordure d'accent. Par défaut : « Mode normal ».
  - **Une seule quête proposée à la fois** (choix de la maquette, garder). Pastille d'énergie et durée, titre.
  - Boutons : « Sélectionner cette quête » (principal) ; « Repiocher une quête » (secondaire).
- Règle de tirage : voir `gamification-and-data.md`. Changer d'énergie retire immédiatement la proposition et en pioche une nouvelle.
- **Aucune quête compatible** : à la place de la proposition, « Rien en réserve pour cette énergie. » avec un bouton « Créer une quête ». S'il n'y a qu'une seule quête compatible, « Repiocher une quête » est masqué.
- **Sélection** : la quête devient active, retour à l'écran 03. Si une autre quête était active, elle repart en réserve (toast « L'autre quête t'attend en réserve »).
- **Animation du tirage** : la carte de quête « retourne » rapidement (200 ms) pour donner un effet de tirage. Vibration `tap`.

## 07 · quest-editor [proposé]

- **Intention** : créer ou modifier une quête sans corvée. Un titre suffit.
- **Accès** : depuis 01, 02, 04, 05c (« Transformer en quête »), et depuis le tiroir (« Modifier »).
- **Compagnon** : `neutral`. **Bulle** : « Un titre suffit, on affinera plus tard. »

### Un seul écran, tout visible (décision validée : pas de « Plus d'options » ni de « Moins d'options »)
- Un champ « Titre de la quête » (placeholder : « Par exemple : ranger mon bureau »). Maximum 80 caractères.
- Boutons : « Commencer maintenant » (principal, actif dès qu'il y a un titre) et « Mettre en réserve » (secondaire).

### Champs facultatifs, toujours affichés sous le titre
- **Énergie** : trois pastilles, `Mode normal` sélectionné par défaut.
- **Durée** : puces « 5 min », « 10 min », « 25 min », « Pas de durée » (par défaut).
- **Micro-étapes** : liste de champs courts, bouton « + Ajouter une micro-étape ». Chaque étape peut être supprimée. Recommandation affichée **une seule fois pour toujours** (réglage invisible `stepsTipSeen`, décision validée) : « Des étapes toutes petites, c'est le secret. » Maximum 10 étapes en V0.
- **Ordre des micro-étapes (1.0.1)** : poignée ⠿ à gauche de chaque étape à faire ; on la fait glisser (doigt ou souris) pour changer l'ordre, les autres étapes se poussent en douceur (sans mouvement si animations réduites). Flèches haut / bas au clavier sur la poignée. Les étapes **déjà faites (✓) restent fixes en haut** (décision validée), pour que l'étape affichée à l'accueil et « Étape X sur Y » restent justes. Poignée masquée s'il y a moins de deux étapes à faire. Règles dans `core/rules/stepOrder.ts`.
- **Champs du titre et des étapes (1.0.1)** : zones de texte d'une ligne (`src/ui/components/SingleLineField.svelte`) et non des `<input>`, pour que Chrome sur Android n'affiche pas sa barre de remplissage automatique (clé, carte, adresse) au-dessus du clavier. Entrée valide le formulaire, un texte collé sur plusieurs lignes est remis sur une ligne, un texte long passe à la ligne à l'écran.
- **Transformation d'un vide-cerveau** : le titre est prérempli avec le texte de l'idée, et le titre de l'écran devient « Transformer en quête ».
- **Après la création** : « Commencer maintenant » → écran 03 ; « Mettre en réserve » → retour à l'écran précédent avec un toast « Rangée en réserve ».
- Le bouton de retour (et tout changement d'écran) ne perd jamais ce qui a été tapé sans demander : « Garder cette quête en brouillon ? » (oui par défaut). **Oui = la quête est rangée en réserve** (décision validée, pas de brouillon séparé) ; sans titre, on reste dans l'éditeur pour le compléter. Non = on part sans rien garder.

## 08 · drawer (tiroir) [proposé]

- **Intention** : retrouver ce qu'on a mis de côté, sans que ça ressemble à une liste de choses en retard.
- **Accès** : bouton `Tiroir` de l'en-tête. Écran plein, bouton retour en haut à gauche, titre « Tiroir ».
- **Deux onglets** : « Quêtes » et « Vide-cerveaux ». **Pas de compteur sur les onglets.**

### Onglet Quêtes
- Liste de cartes compactes : icône d'énergie, titre, durée. Tri : en réserve d'abord, puis mises de côté.
- Puce de statut neutre : « En réserve » ou « Mise de côté » (jamais de rouge, jamais de « en retard »).
- Un tap ouvre une feuille d'actions : « Commencer », « Modifier », « Mettre de côté » ou « Remettre en réserve », « Archiver ».
- En bas, une section repliable « Ce que tu as accompli », qui contient les quêtes terminées avec leur date.
- **Vide** : « Rien dans le tiroir pour l'instant. C'est très bien comme ça. »

### Onglet Vide-cerveaux
- Liste des idées capturées, plus récentes en haut, avec la date en mots simples (« aujourd'hui », « hier », « la semaine dernière »).
- Un tap ouvre une feuille d'actions : « Transformer en quête » (principal, ouvre l'écran 07 prérempli), « Modifier le texte », « Archiver ».
- **Vide** : « Aucune idée en attente. Ta tête est bien rangée. »

### Archivage et suppression
- Préférer **archiver** (réversible) à supprimer.
- Après archivage : toast « Rangé. » avec bouton « Annuler » pendant environ 5 secondes.
- Suppression définitive (seulement depuis les archives) : confirmation « Supprimer pour de bon ? Tu ne pourras pas revenir en arrière. » Boutons « Garder » (principal) et « Supprimer ».
- **Où sont les archives** (décision validée) : dans chaque onglet, une section repliée « Archives » tout en bas (sous « Ce que tu as accompli » pour les quêtes). Un tap sur un élément archivé propose « Remettre en réserve » (quête) ou « Ressortir des archives » (idée), et « Supprimer pour de bon ».

### Implémentation (étape 16)
- Quêtes terminées : « Terminée hier », « Terminée il y a 3 jours »… Date en mots : aujourd'hui, hier, il y a N jours (2 à 6), la semaine dernière (7 à 13), il y a un moment (14 et plus), avec la règle des 4 h.
- Feuille d'actions d'une quête terminée : « Remettre en réserve » (étapes remises à zéro), « Archiver ».
- « Annuler » après un archivage remet la quête exactement comme avant (une quête terminée reste terminée).
- « Modifier » ouvre l'éditeur (07) en mode modification : titre « Modifier la quête », champs préremplis, étapes faites marquées d'un ✓ (on peut les renommer ou les retirer, l'XP ne bouge jamais), un seul bouton « Enregistrer ». En quittant avec des changements : « Enregistrer tes changements ? » → « Oui, enregistrer » / « Non, laisser comme avant ».
- « Modifier le texte » d'une idée : petite fenêtre avec le champ, « Enregistrer » / « Annuler ».
- L'onglet ouvert est gardé quand on revient au tiroir.

## 09 · settings (réglages) [maquette partielle + proposé]

- **Accès** : en touchant le compagnon de l'en-tête, en haut à gauche, depuis n'importe quel écran (décision validée). Bouton retour en haut à gauche.

### 09a · réglages (maquette : compagnon seulement)
- En haut : compagnon actuel en grand, bouton secondaire « Changer de compagnon ».
- Sections ajoutées (proposées), sous le compagnon :
  - **Sons** : interrupteur « Sons » (activé par défaut) ; curseur de volume (30 % par défaut).
  - **Vibrations** : interrupteur (activé par défaut).
  - **Animations réduites** : choix à trois positions, « Auto » (suit le réglage du téléphone, par défaut), « Oui », « Non ».
  - **Mes données** : « Exporter une sauvegarde » (fichier JSON), « Importer une sauvegarde » (avec confirmation : « Cela remplacera tes données actuelles. »).
  - **À propos** : numéro de version, « TinyPal est en cours de construction ».
  - **Tout remettre à zéro** : tout en bas, en texte discret, avec confirmation en deux étapes. Texte neutre, pas de rouge.

### 09b · choix du compagnon [maquette]
- Grand aperçu du compagnon survolé, bouton « Valider », puis les trois compagnons en dessous.
- **À ajouter** : indiquer clairement lequel est sélectionné (anneau d'accent autour de la tuile).
- Noms (décision validée) : « Raton », « Loutre », « Panda roux ».
- Le choix est modifiable à tout moment, sans coût, et conserve l'XP.
- Pendant la sélection, l'aperçu change avec une petite animation (le compagnon saute légèrement) et passe en `happy` au moment de valider.

### Implémentation (étape 17)
- 09a et 09b sont un seul écran : « Changer de compagnon » affiche le choix (titre « Changer de compagnon »), le bouton retour revient aux réglages.
- Volume par pas de 10 %, enregistré quand on lâche le curseur ; grisé quand les sons sont coupés.
- Import : le fichier est vérifié **avant** la question ; un fichier abîmé affiche directement « Ce fichier ne ressemble pas à une sauvegarde TinyPal. Rien n'a été modifié. »
- Import et remise à zéro : le bouton principal est toujours celui qui garde les données (« Garder mes données », « Non, garder »).
- Après « Tout remettre à zéro » : retour à l'accueil de première ouverture (01).
- Numéro de version : lu directement dans `package.json` (0.1.0 pour la V0), sans réglage Vite (qui demandait de relancer le serveur).

---

## Sons et haptique à prévoir

| Identifiant | Quand | Intention |
|---|---|---|
| `capture` | Idée notée | Très discret, quasi imperceptible |
| `step-complete` | Micro-étape validée | Court, net, satisfaisant |
| `critical` | Coup critique | Plus brillant et plus aigu que `step-complete` |
| `quest-complete` | Quête terminée | Petite fanfare douce |
| `level-up` | Niveau supérieur | Montée en trois notes |
| `timer-end` | Fin de minuteur (plus tard) | Doux, jamais strident |

Vibrations : `tap` (léger), `validate` (court), `celebrate` (motif en deux temps). Toutes désactivables dans les réglages.

### Implémentation (étape 18)
- Sons fabriqués par le code (`src/services/sounds.ts`), tous sous 1 s, jamais au-dessus de 2000 Hz, adoucis par un filtre. Remplaçables par des fichiers en gardant les mêmes identifiants.
- Récompenses (`src/app/feedback.ts`) :

| Moment | Son | Vibration | Effet |
|---|---|---|---|
| Idée notée | `capture` | `tap` | anneau + étincelles |
| Micro-étape | `step-complete` | `validate` | anneau doré + étincelles lumineuses depuis le bouton |
| Coup critique | `critical` | `celebrate` | grand éclat doré |
| Quête terminée | `quest-complete` | `celebrate` | confettis |
| Niveau atteint | `level-up` (0,7 s après le précédent) | `celebrate` | grand éclat doré |

- Effets dessinés sur un canevas transparent qui ne bloque jamais les taps ; couleurs lues dans les tokens. L'animation s'arrête dès qu'il n'y a plus rien à dessiner.
- Animations réduites : les particules ne bougent pas, elles apparaissent et s'effacent.
- Dans les réglages, lâcher le curseur de volume joue un aperçu (`step-complete`).
- Le son est préparé au premier toucher de l'écran (exigence des navigateurs).
