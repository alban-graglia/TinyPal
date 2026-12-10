# TinyPal

Une appli du quotidien pensée pour les personnes avec un TDAH : une seule quête à la fois, des micro-étapes, un vide-cerveau en un tap, et des récompenses sans culpabilité.

- Fonctionne **hors-ligne**, sans compte : tout reste dans ton téléphone.
- **Installable** depuis le navigateur (Android, Chrome : menu ⋮ → « Installer l'application »).
- Sauvegarde et restauration par fichier JSON (Réglages → Mes données).

## Développement

Le projet utilise [Bun](https://bun.sh) :

```sh
bun install
bun run dev      # appli en développement
bun run test     # tests (Vitest)
bun run check    # vérification des types
bun run build    # version finale dans dist/
bun run preview  # essayer la version finale (hors-ligne compris)
```

Chaque envoi sur `main` met l'appli en ligne sur GitHub Pages (`.github/workflows/deploy.yml`), après les tests.
