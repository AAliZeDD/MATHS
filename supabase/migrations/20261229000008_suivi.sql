-- =============================================================
-- MathEssai · Migration 8 : suivi du trimestre (notes, planning, examens, commentaires lus)
-- À coller en une fois dans Supabase > SQL Editor.
-- Contient aussi les migrations 5, 6 et 7 : si elles n'ont pas été collées, celle-ci suffit.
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

-- 6. Notes de l'élève -------------------------------------------
-- Une note par case du tableau : matière + trimestre + type. annee : début de l'année scolaire (2026 pour 2026-2027).
create table if not exists public.notes (
  id         uuid primary key default gen_random_uuid(),
  eleve_id   uuid not null references public.profils (id) on delete cascade,
  annee      smallint not null,
  trimestre  smallint not null check (trimestre between 1 and 3),
  matiere    text not null,
  type       text not null check (type in ('continue', 'devoir1', 'devoir2', 'pratique', 'composition')),
  valeur     numeric(4, 2) not null check (valeur between 0 and 20),
  created_at timestamptz not null default now(),
  unique (eleve_id, annee, trimestre, matiere, type)
);

-- 7. Planning : objectifs d'une semaine (semaine = le dimanche qui la commence) --
create table if not exists public.objectifs (
  id         uuid primary key default gen_random_uuid(),
  eleve_id   uuid not null references public.profils (id) on delete cascade,
  semaine    date not null check (extract(dow from semaine) = 0),
  matiere    text not null,
  type       text not null check (type in ('exercice', 'lecon', 'sujet', 'autre')),
  nombre     smallint not null default 1 check (nombre between 1 and 20),
  faits      smallint not null default 0,
  detail     text,
  created_at timestamptz not null default now(),
  constraint objectifs_faits_check check (faits between 0 and nombre)
);
create index if not exists objectifs_semaine_idx on public.objectifs (eleve_id, semaine);

-- 8. Dates des devoirs et compositions ---------------------------
create table if not exists public.examens (
  id         uuid primary key default gen_random_uuid(),
  eleve_id   uuid not null references public.profils (id) on delete cascade,
  matiere    text not null,
  type       text not null check (type in ('devoir', 'composition')),
  jour       date not null,
  chapitres  uuid[] not null default '{}',        -- au programme ; vide = toute la matière
  created_at timestamptz not null default now()
);
create index if not exists examens_jour_idx on public.examens (eleve_id, jour);

-- 9. Sécurité : l'élève lit les siens, l'admin écrit. L'élève ne peut que cocher ses objectifs (faits).
alter table public.notes     enable row level security;
alter table public.objectifs enable row level security;
alter table public.examens   enable row level security;
revoke all on public.notes, public.objectifs, public.examens from anon, authenticated;
grant select, insert, update, delete on public.notes to authenticated;
grant select, insert, delete on public.objectifs, public.examens to authenticated;
grant update (faits) on public.objectifs to authenticated;

do $$
declare
  nom text;
begin
  foreach nom in array array['notes', 'objectifs', 'examens'] loop
    execute format('drop policy if exists "suivi: lire les siens, admin tout" on public.%I', nom);
    execute format('create policy "suivi: lire les siens, admin tout" on public.%I for select to authenticated
      using (eleve_id = (select auth.uid()) or (select public.est_admin()))', nom);
    execute format('drop policy if exists "suivi: admin ajoute" on public.%I', nom);
    execute format('create policy "suivi: admin ajoute" on public.%I for insert to authenticated
      with check ((select public.est_admin()))', nom);
    execute format('drop policy if exists "suivi: admin modifie" on public.%I', nom);
    execute format('create policy "suivi: admin modifie" on public.%I for update to authenticated
      using ((select public.est_admin())) with check ((select public.est_admin()))', nom);
    execute format('drop policy if exists "suivi: admin supprime" on public.%I', nom);
    execute format('create policy "suivi: admin supprime" on public.%I for delete to authenticated
      using ((select public.est_admin()))', nom);
  end loop;
end $$;

drop policy if exists "objectifs: l'élève coche les siens" on public.objectifs;
create policy "objectifs: l'élève coche les siens" on public.objectifs
  for update to authenticated
  using (eleve_id = (select auth.uid())) with check (eleve_id = (select auth.uid()));

-- 10. Commentaires : savoir si l'élève les a lus ------------------
alter table public.commentaires add column if not exists lu_at timestamptz;

-- L'élève marque comme lu un commentaire écrit sur SA tentative, et ne peut rien changer d'autre
create or replace function public.marquer_commentaire_lu(p_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.commentaires c set lu_at = now()
  where c.id = p_id and c.lu_at is null
    and exists (select 1 from public.tentatives t
                where t.id = c.tentative_id and t.eleve_id = (select auth.uid()));
$$;
revoke execute on function public.marquer_commentaire_lu(uuid) from public, anon;
grant execute on function public.marquer_commentaire_lu(uuid) to authenticated;

-- Prévenir l'API Supabase que des tables et des colonnes ont été ajoutées
notify pgrst, 'reload schema';
