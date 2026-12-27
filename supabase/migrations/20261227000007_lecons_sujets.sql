-- =============================================================
-- MathEssai · Migration 7 : leçons et sujets d'examen
-- À coller en une fois dans Supabase > SQL Editor.
-- Contient aussi les migrations 5 et 6 : si elles n'ont pas été collées, celle-ci suffit.
-- N'efface rien. Peut être relancée sans risque.
-- =============================================================

-- 1. Matières (migration 6) -------------------------------------
-- Code de la matière (liste dans src/lib/matieres.ts). Ce qui existe déjà est rangé en maths.
alter table public.chapitres add column if not exists matiere text not null default 'maths';
alter table public.exercices add column if not exists matiere text not null default 'maths';
create index if not exists chapitres_matiere_idx on public.chapitres (matiere, ordre);

-- 2. Exercices bilingues et type d'erreur (migration 5) ----------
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
do $$ begin
  alter table public.tentatives add constraint tentatives_type_erreur_check check (
    type_erreur is null
    or (auto_evaluation is not null
        and type_erreur in ('cours', 'methode', 'calcul', 'enonce', 'redaction'))
  );
exception when duplicate_object then null; end $$;

-- 3. Sujets d'examen --------------------------------------------
-- Un sujet est un exercice d'un autre type : brouillon, correction verrouillée et bilan marchent pareil.
alter table public.exercices add column if not exists type text not null default 'exercice';
do $$ begin
  alter table public.exercices add constraint exercices_type_check check (type in ('exercice', 'sujet'));
exception when duplicate_object then null; end $$;

-- 4. Leçons -----------------------------------------------------
create table if not exists public.lecons (
  id           uuid primary key default gen_random_uuid(),
  titre        text not null check (length(trim(titre)) > 0),
  contenu      text not null default '',          -- Markdown + LaTeX
  titre_trad   text,                              -- version dans l'autre langue
  contenu_trad text,
  langue       public.langue not null default 'fr',
  matiere      text not null default 'maths',
  chapitre_id  uuid references public.chapitres (id) on delete set null,
  publie       boolean not null default false,    -- invisible pour l'élève tant que false
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists lecons_chapitre_idx on public.lecons (chapitre_id);

create or replace trigger lecons_updated_at before update on public.lecons
  for each row execute function public.maj_updated_at();

-- Sécurité : l'élève lit les leçons publiées, seul l'admin écrit, rien sans connexion
alter table public.lecons enable row level security;
revoke all on public.lecons from anon;
grant select, insert, update, delete on public.lecons to authenticated;
do $$ begin
  create policy "lecons: publiées, ou admin" on public.lecons
    for select to authenticated using (publie or (select public.est_admin()));
  create policy "lecons: admin ajoute" on public.lecons
    for insert to authenticated with check ((select public.est_admin()));
  create policy "lecons: admin modifie" on public.lecons
    for update to authenticated using ((select public.est_admin())) with check ((select public.est_admin()));
  create policy "lecons: admin supprime" on public.lecons
    for delete to authenticated using ((select public.est_admin()));
exception when duplicate_object then null; end $$;

-- 5. La vue de la liste : mêmes colonnes qu'avant, plus la matière et le type.
-- La matière du chapitre passe avant celle de l'exercice.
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
  coalesce(length(trim(e.enonce_trad)), 0) > 0 as bilingue,
  coalesce(c.matiere, e.matiere) as matiere,
  e.type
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
