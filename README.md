# MathEssai

Site privé pour s'entraîner dans toutes les matières de 2AS : l'élève essaie l'exercice (brouillon) avant d'avoir accès aux indices et à la solution.

Stack : Next.js (App Router) + TypeScript + Tailwind CSS, Supabase (Auth, Postgres, Storage), KaTeX, next-intl, Vercel.

## Fonctionnement

- Comptes : `/installation` crée le premier compte (admin), puis l'admin crée le compte élève dans « Comptes ».
- Base : voir `supabase/README.md` (migrations SQL à coller dans le SQL Editor).
- Variables Vercel : voir `.env.example`.
- Un cron Vercel appelle `/api/ping` chaque jour pour éviter la mise en pause du projet Supabase gratuit.

## Lancer en local

```bash
npm install
npm run dev
```

Puis ouvrir http://localhost:3000.

## Thèmes

- Couleurs définies par des variables CSS dans `src/app/globals.css` (mode clair `:root`, mode sombre `.dark`).
- Dans les composants, utiliser uniquement les classes `bg-bg`, `bg-card`, `border-border`, `text-text`, `text-muted`, `bg-accent`, `text-accent`, `text-on-accent`. Jamais de couleur en dur.
- Choix enregistré dans le cookie `theme` ; sans choix, le site suit le réglage de l'appareil.

## Avancement

- [x] Étape 1 : socle, thèmes clair/sombre, polices
- [x] Étape 2 : langues (fr / ar, RTL)
- [x] Étape 3 : base de données (migrations SQL + RLS)
- [x] Étape 4 : connexion
- [x] Étape 5 : rendu des exercices (KaTeX, feuille A4)
- [x] Étape 6 : admin, exercices
- [x] Étape 7 : élève, liste
- [x] Étape 8 : élève, fiche exercice
- [x] Étape 9 : admin, tentatives + impression
- [x] Étape 10 : QR code + déploiement
- [x] V2 : accueil « À réviser / À faire », exercices bilingues, import rapide, statistiques

## Rubriques

Chaque matière a des leçons (table `lecons`, lecture libre), des exercices et des sujets d'examen (table `exercices`, colonne `type`). Dans l'import rapide : `@lecon`, `@exercice` ou `@sujet`.

## Matières

Liste, noms et coefficients dans `src/lib/matieres.ts`. La base garde seulement le code de la matière, sur le chapitre et sur l'exercice.

## Suivi du trimestre

- `/admin/suivi`, `/admin/notes`, `/admin/planning`, `/admin/examens` ; côté élève : accueil, `/notes`, `/examens`.
- Formule de la moyenne : `src/lib/notes.ts` (`POIDS`). Coefficients : `src/lib/matieres.ts`.
- La semaine commence le dimanche, dates à l'heure algérienne : `src/lib/calendrier.ts`.

## Révisions (répétition espacée)

Calculées depuis les tentatives dans `src/lib/revision.ts` : raté = 2 jours, à moitié = 4 jours, réussi après un échec = une vérification 7 jours plus tard.

## Import rapide

`/admin/exercices/import` : texte à balises (`@titre`, `@matiere`, `@enonce`, `@enonce:fr`…), format et exemple dans `src/lib/importExercice.ts`.
