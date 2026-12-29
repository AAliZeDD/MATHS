# Base de données MathEssai (Supabase)

## 1. Appliquer les migrations

Dans Supabase > **SQL Editor** > **New query**, coller puis exécuter (bouton Run) chaque fichier, **dans cet ordre**, une seule fois :

1. `migrations/20261220000001_schema.sql` : tables et types
2. `migrations/20261220000002_fonctions.sql` : fonctions, triggers, vue de statut
3. `migrations/20261220000003_rls_storage.sql` : sécurité RLS et bucket privé `brouillons`
4. `migrations/20261220000004_un_seul_admin.sql` : un seul compte admin possible
5. `migrations/20261227000005_v2.sql` : exercices bilingues et type d'erreur (sans elle, le site marche, mais sans traduction ni type d'erreur)
6. `migrations/20261227000006_matieres.sql` : toutes les matières (sans elle, le site marche, mais tout reste en maths). Elle contient aussi la 5 : si la 5 n'a pas été collée, la 6 suffit
7. `migrations/20261227000007_lecons_sujets.sql` : leçons et sujets d'examen. Elle contient aussi les 5 et 6 : si elles n'ont pas été collées, la 7 suffit
8. `migrations/20261229000008_suivi.sql` : notes, planning, examens, commentaires lus. Elle contient aussi les 5, 6 et 7 : si elles n'ont pas été collées, la 8 suffit

Chaque exécution doit afficher « Success. No rows returned ».

## 2. Fermer les inscriptions

Authentication > **Sign In / Providers** : désactiver **Allow new users to sign up**. Le site reste ainsi privé : seuls les comptes que tu crées existent.

## 3. Créer les comptes depuis le site

1. Dans Vercel, ajouter la variable `SUPABASE_SECRET_KEY` (Supabase > Project Settings > API Keys > secret key). Jamais de préfixe `NEXT_PUBLIC_`.
2. Ouvrir le site : tant qu'aucun admin n'existe, il redirige vers `/installation`. Y créer ton compte : il devient admin, et la page se ferme définitivement.
3. Dans le menu **Comptes** (réservé à l'admin), créer le compte de l'élève. On peut aussi y changer son mot de passe.

## Règles de sécurité appliquées

- Sans connexion : aucun accès.
- L'élève voit les exercices publiés, jamais ceux en préparation (`publie = false`).
- Indices, solution et points clés : visibles par l'élève seulement si **sa dernière tentative** a été envoyée. « Refaire » les reverrouille.
- Un brouillon envoyé ne peut plus être modifié ; l'envoi exige un texte ou une photo ; les heures d'envoi et de « solution vue » sont celles du serveur.
- Photos : bucket privé, chacun dans son dossier `{eleve_id}/{tentative_id}/`, ajout possible seulement avant l'envoi, 1 Mo max, JPEG ou WebP.
- L'élève ne peut pas changer son rôle ; seuls `nom`, `langue_preferee` et `theme_prefere` sont modifiables.
- Commentaires : écrits par l'admin, lus par l'élève concerné.
- Notes, objectifs et examens : écrits par l'admin, lus par l'élève concerné. L'élève peut seulement cocher ses objectifs et marquer un commentaire comme lu.
