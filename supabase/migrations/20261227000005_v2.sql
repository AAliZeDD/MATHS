-- =============================================================
-- MathEssai · Migration 5 : exercices bilingues + type d'erreur
-- À coller en une fois dans Supabase > SQL Editor.
-- N'efface rien. Peut être relancée sans risque.
-- =============================================================

-- Traduction : chaque ligne garde sa version d'origine (langue = exercices.langue)
-- et peut avoir sa version dans l'autre langue. Comme ce sont des colonnes des mêmes
-- lignes, les règles RLS existantes s'appliquent : la solution traduite reste
-- verrouillée tant que le brouillon n'est pas envoyé.
alter table public.exercices   add column if not exists titre_trad   text;
alter table public.exercices   add column if not exists enonce_trad  text;
alter table public.solutions   add column if not exists contenu_trad text;
alter table public.indices     add column if not exists contenu_trad text;
alter table public.points_cles add column if not exists contenu_trad text;

-- Type d'erreur choisi par l'élève dans le bilan (pour les statistiques)
alter table public.tentatives  add column if not exists type_erreur text;
alter table public.tentatives  drop constraint if exists tentatives_type_erreur_check;
alter table public.tentatives  add constraint tentatives_type_erreur_check check (
  type_erreur is null
  or (auto_evaluation is not null
      and type_erreur in ('cours', 'methode', 'calcul', 'enonce', 'redaction'))
);

-- La vue de la liste : mêmes colonnes qu'avant, plus le titre traduit et « bilingue »
create or replace view public.exercices_avec_statut
with (security_invoker = true) as
select
  e.id,
  e.titre,
  e.chapitre_id,
  c.nom   as chapitre_nom,
  c.ordre as chapitre_ordre,
  e.difficulte,
  e.langue,
  e.publie,
  e.created_at,
  d.numero     as derniere_tentative_numero,
  d.created_at as derniere_tentative_at,
  case
    when d.id is null                 then 'nouveau'
    when d.auto_evaluation is null    then 'en_cours'
    when d.auto_evaluation = 'reussi' then 'reussi'
    else 'a_refaire'
  end as statut,
  e.titre_trad,
  coalesce(length(trim(e.enonce_trad)), 0) > 0 as bilingue
from public.exercices e
left join public.chapitres c on c.id = e.chapitre_id
left join lateral (
  select t.id, t.numero, t.created_at, t.auto_evaluation
  from public.tentatives t
  join public.profils p on p.id = t.eleve_id and p.role = 'eleve'
  where t.exercice_id = e.id
  order by t.numero desc
  limit 1
) d on true;

-- Prévenir l'API Supabase que des colonnes ont été ajoutées
notify pgrst, 'reload schema';
