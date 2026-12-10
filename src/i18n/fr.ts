/**
 * Tous les textes visibles de TinyPal (docs/screens.md).
 * Tutoiement, ton chaleureux, toujours formulé en positif.
 * Aucun texte n'est écrit en dur dans les composants : tout vient d'ici.
 */
import type { CompanionId, DurationMin, Energy } from '../core/models';

/** Choisit le singulier ou le pluriel. */
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export const fr = {
  appName: 'TinyPal',

  common: {
    back: 'Retour',
    undo: 'Annuler',
    cancel: 'Annuler',
    save: 'Enregistrer',
    close: 'Fermer',
    xp: (n: number) => `+${n} XP`,
  },

  header: {
    level: (n: number) => `Niv. ${n}`,
    xpRatio: (inLevel: number, perLevel: number) => `${inLevel}/${perLevel} XP`,
    drawer: 'Tiroir',
    companionAlt: 'Ton compagnon',
    openSettings: 'Ton compagnon : ouvrir les réglages',
  },

  bottomBar: {
    brainDump: 'Vide-cerveau',
    home: 'Accueil',
  },

  energy: {
    label: {
      low: 'Batterie faible',
      normal: 'Mode normal',
      high: 'Grosse patate',
    } satisfies Record<Energy, string>,
    duration: (min: DurationMin) => `~ ${min} min`,
  },

  companions: {
    name: {
      racoon: 'Raton',
      otter: 'Loutre',
      'red-panda': 'Panda roux',
    } satisfies Record<CompanionId, string>,
  },

  // 01 · première ouverture
  firstUse: {
    bubble: 'Bienvenue sur TinyPal',
    title: 'On commence ?',
    subtitle: 'Crée ta première quête et laisse TinyPal t’aider à mieux t’organiser au quotidien ^^',
    create: 'Créer ma première quête',
  },

  // 02 · aucune quête active
  noQuest: {
    title: 'Qu’est-ce qu’on fait maintenant ?',
    subtitle: 'Pioche une quête selon ton énergie, ou crée-en une nouvelle.',
    bubbles: ['Un petit pas suffit pour démarrer.', 'Quand tu veux, je suis là.', 'On y va à ton rythme.'],
    pick: 'Piocher une quête',
    create: 'Créer une nouvelle quête',
    emptyReserveSubtitle: 'Ta réserve est vide, c’est le moment d’en créer une.',
    /** Réserve vide : un seul bouton (décision validée). */
    emptyReserveCreate: 'Créer une quête',
  },

  // 03 · quête active
  activeQuest: {
    stepOf: (current: number, total: number) => `Étape ${current} sur ${total}`,
    validateStep: 'Valider cette micro-étape',
    finishQuest: 'Terminer cette quête',
    setAside: 'Mettre cette quête de côté',
    stepDoneBubble: (stepNumber: number, xp: number, remaining: number) =>
      `Étape ${stepNumber} terminée ! +${xp} XP. ${
        remaining === 1 ? 'Plus qu’une étape !' : `Plus que ${remaining} étapes !`
      }`,
    criticalBubble: (xp: number) => `Coup critique de focus ! +${xp} XP`,
  },

  // 04 · quête terminée
  questFinished: {
    title: 'Quête terminée',
    subtitle: 'Félicitations, tu viens de terminer une quête !',
    /** Jamais affiché quand le compteur est à zéro. */
    todayCount: (n: number) => `Déjà ${n} ${plural(n, 'quête', 'quêtes')} aujourd’hui`,
    levelReached: (level: number) => `Niveau ${level} atteint !`,
    pickNew: 'Piocher une nouvelle quête',
    create: 'Créer une nouvelle quête',
  },

  // 05 · vide-cerveau
  brainDump: {
    bubble: 'Vide ta tête, je garde ça pour plus tard.',
    placeholder: 'Qu’est-ce qui te passe par la tête ?',
    save: 'Noter',
    saved: 'C’est noté !',
    done: 'Terminer',
    turnIntoQuest: 'Transformer en quête',
  },

  // 06 · tirage
  pickQuest: {
    bubble: 'Choisis ton niveau de batterie du moment, puis pioche une petite quête.',
    energyLabel: 'Mon énergie du moment :',
    select: 'Sélectionner cette quête',
    redraw: 'Repiocher une quête',
    nothingForEnergy: 'Rien en réserve pour cette énergie.',
    createQuest: 'Créer une quête',
    otherQuestInReserve: 'L’autre quête t’attend en réserve',
  },

  // 07 · éditeur de quête
  questEditor: {
    bubble: 'Un titre suffit, on affinera plus tard.',
    titleLabel: 'Titre de la quête',
    titlePlaceholder: 'Par exemple : ranger mon bureau',
    startNow: 'Commencer maintenant',
    putInReserve: 'Mettre en réserve',
    energyLabel: 'Énergie',
    durationLabel: 'Durée',
    noDuration: 'Pas de durée',
    durationChip: (min: DurationMin) => `${min} min`,
    stepPlaceholder: (n: number) => `Micro-étape ${n}`,
    stepsLabel: 'Micro-étapes',
    addStep: '+ Ajouter une micro-étape',
    removeStep: 'Retirer cette micro-étape',
    stepsTip: 'Des étapes toutes petites, c’est le secret.',
    fromIdeaTitle: 'Transformer en quête',
    storedInReserve: 'Rangée en réserve',
    keepDraft: 'Garder cette quête en brouillon ?',
    keepDraftYes: 'Oui, la garder',
    keepDraftNo: 'Non, l’oublier',
    // Mode modification (depuis le tiroir)
    editTitle: 'Modifier la quête',
    stepDone: 'Faite',
    keepChanges: 'Enregistrer tes changements ?',
    keepChangesYes: 'Oui, enregistrer',
    keepChangesNo: 'Non, laisser comme avant',
  },

  // 08 · tiroir
  drawer: {
    title: 'Tiroir',
    tabQuests: 'Quêtes',
    tabIdeas: 'Vide-cerveaux',
    statusReserve: 'En réserve',
    statusAside: 'Mise de côté',
    actionStart: 'Commencer',
    actionEdit: 'Modifier',
    actionSetAside: 'Mettre de côté',
    actionBackToReserve: 'Remettre en réserve',
    actionArchive: 'Archiver',
    accomplished: 'Ce que tu as accompli',
    doneWhen: (when: string) => `Terminée ${when}`,
    archives: 'Archives',
    ideaUnarchive: 'Ressortir des archives',
    deleteForGood: 'Supprimer pour de bon',
    emptyQuests: 'Rien dans le tiroir pour l’instant. C’est très bien comme ça.',
    ideaTurnIntoQuest: 'Transformer en quête',
    ideaEditText: 'Modifier le texte',
    emptyIdeas: 'Aucune idée en attente. Ta tête est bien rangée.',
    archived: 'Rangé.',
    deleteConfirm: 'Supprimer pour de bon ? Tu ne pourras pas revenir en arrière.',
    deleteKeep: 'Garder',
    deleteConfirmButton: 'Supprimer',
    today: 'aujourd’hui',
    yesterday: 'hier',
    daysAgo: (n: number) => `il y a ${n} jours`,
    lastWeek: 'la semaine dernière',
    longAgo: 'il y a un moment',
  },

  // 09 · réglages
  settings: {
    title: 'Réglages',
    changeCompanion: 'Changer de compagnon',
    validate: 'Valider',
    sounds: 'Sons',
    volume: 'Volume',
    vibrations: 'Vibrations',
    reducedMotion: 'Animations réduites',
    reducedMotionAuto: 'Auto',
    reducedMotionOn: 'Oui',
    reducedMotionOff: 'Non',
    myData: 'Mes données',
    export: 'Exporter une sauvegarde',
    import: 'Importer une sauvegarde',
    importConfirm: 'Cela remplacera tes données actuelles.',
    importConfirmButton: 'Remplacer',
    importCancel: 'Garder mes données',
    importDone: 'Sauvegarde importée.',
    importInvalid: 'Ce fichier ne ressemble pas à une sauvegarde TinyPal. Rien n’a été modifié.',
    about: 'À propos',
    version: (v: string) => `Version ${v}`,
    underConstruction: 'TinyPal est en cours de construction',
    resetAll: 'Tout remettre à zéro',
    resetConfirm1: 'Tout effacer et repartir de zéro ?',
    resetConfirm2: 'Vraiment tout ? Quêtes, idées, XP et réglages.',
    resetConfirmButton: 'Oui, tout effacer',
    resetCancel: 'Non, garder',
  },

  /** Écrans pas encore construits (remplacés au fil des étapes 13 à 17). */
  comingSoon: {
    title: {
      settings: 'Réglages',
    },
    text: 'Cet écran arrive bientôt.',
  },

  /** Outils de développement, visibles seulement avec « bun run dev ». */
  dev: {
    seed: 'Ajouter 3 quêtes d’exemple',
    seedStart: 'Ajouter une quête d’exemple et la commencer',
    seedDone: 'Quêtes d’exemple ajoutées.',
    samples: [
      { title: 'Ranger mon bureau', energy: 'low', durationMin: 10, steps: ['Vider la tasse', 'Ranger les stylos', 'Passer un coup de chiffon'] },
      { title: 'Appeler le dentiste', energy: 'normal', durationMin: 5, steps: [] },
      { title: 'Préparer la lessive', energy: 'high', durationMin: 25, steps: ['Trier le linge', 'Lancer la machine'] },
    ],
  },
} as const;

export type Texts = typeof fr;
