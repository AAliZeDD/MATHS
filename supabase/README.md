# Base de données MathEssai (Supabase)

## 1. Appliquer les migrations

Dans Supabase > **SQL Editor** > **New query**, coller puis exécuter (bouton Run) chaque fichier, **dans cet ordre**, une seule fois :

1. `migrations/20261220000001_schema.sql` : tables et types
2. `migrations/20261220000002_fonctions.sql` : fonctions, triggers, vue de statut
3. `migrations/20261220000003_rls_storage.sql` : sécurité RLS et bucket privé `brouillons`

Chaque exécution doit afficher « Success. No rows returned ».

## 2. Fermer les inscriptions

Authentication > **Sign In / Providers** : désactiver **Allow new users to sign up**. Le site reste ainsi privé : seuls les comptes que tu crées existent.

## 3. Créer les 2 comptes

Authentication > **Users** > **Add user** > **Create new user**, avec email + mot de passe et **Auto Confirm User** coché :

- ton compte (admin)
- le compte de ton frère (élève)

Un profil « élève » est créé automatiquement pour chaque compte.

## 4. Te donner le rôle admin

Dans le SQL Editor, en remplaçant l'email :

```sql
update public.profils
set role = 'admin', nom = 'Ali'
where id = (select id from auth.users where email = 'TON_EMAIL');
```

## Règles de sécurité appliquées

- Sans connexion : aucun accès.
- L'élève voit les exercices publiés, jamais ceux en préparation (`publie = false`).
- Indices, solution et points clés : visibles par l'élève seulement si **sa dernière tentative** a été envoyée. « Refaire » les reverrouille.
- Un brouillon envoyé ne peut plus être modifié ; l'envoi exige un texte ou une photo ; les heures d'envoi et de « solution vue » sont celles du serveur.
- Photos : bucket privé, chacun dans son dossier `{eleve_id}/{tentative_id}/`, ajout possible seulement avant l'envoi, 1 Mo max, JPEG ou WebP.
- L'élève ne peut pas changer son rôle ; seuls `nom`, `langue_preferee` et `theme_prefere` sont modifiables.
- Commentaires : écrits par l'admin, lus par l'élève concerné.
