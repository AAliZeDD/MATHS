-- =============================================================
-- MathEssai · Migration 2 : fonctions, triggers et vue de statut
-- =============================================================

-- Création automatique du profil à l'inscription d'un compte -------
-- Tout nouveau compte est "eleve". L'admin est désigné à la main (voir README).
create or replace function public.creer_profil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profils (id, nom)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'nom', ''));
  return new;
end;
$$;

create trigger creer_profil_apres_inscription
  after insert on auth.users
  for each row execute function public.creer_profil();

-- Est-ce que l'utilisateur connecté est admin ? --------------------
create or replace function public.est_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profils
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- L'élève connecté peut-il voir indices, solution et points clés ? --
-- Oui seulement si SA DERNIÈRE tentative sur cet exercice a été envoyée.
-- Donc "Refaire" (nouvelle tentative vide) reverrouille la correction.
create or replace function public.peut_voir_correction(p_exercice_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select t.envoyee_at is not null
    from public.tentatives t
    where t.exercice_id = p_exercice_id
      and t.eleve_id = (select auth.uid())
    order by t.numero desc
    limit 1
  ), false);
$$;

revoke execute on function public.est_admin() from public, anon;
revoke execute on function public.peut_voir_correction(uuid) from public, anon;
revoke execute on function public.creer_profil() from public, anon, authenticated;
grant execute on function public.est_admin() to authenticated;
grant execute on function public.peut_voir_correction(uuid) to authenticated;

-- updated_at automatique -------------------------------------------
create or replace function public.maj_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger exercices_updated_at before update on public.exercices
  for each row execute function public.maj_updated_at();
create trigger solutions_updated_at before update on public.solutions
  for each row execute function public.maj_updated_at();
create trigger tentatives_updated_at before update on public.tentatives
  for each row execute function public.maj_updated_at();

-- Nouvelle tentative : numéro automatique, une seule tentative ouverte --
create or replace function public.avant_insert_tentative()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  derniere record;
begin
  -- Verrou par (exercice, élève) pour éviter deux numéros identiques
  perform pg_advisory_xact_lock(hashtextextended(new.exercice_id::text || new.eleve_id::text, 0));

  select numero, envoyee_at into derniere
  from public.tentatives
  where exercice_id = new.exercice_id and eleve_id = new.eleve_id
  order by numero desc
  limit 1;

  if found and derniere.envoyee_at is null then
    raise exception 'Une tentative est déjà en cours pour cet exercice'
      using errcode = 'P0001';
  end if;

  new.numero := coalesce(derniere.numero, 0) + 1;
  -- Une tentative commence toujours vide
  new.brouillon_texte := coalesce(new.brouillon_texte, '');
  new.envoyee_at := null;
  new.solution_vue_at := null;
  new.auto_evaluation := null;
  new.mon_erreur := null;
  new.created_at := now();
  return new;
end;
$$;

create trigger tentatives_avant_insert before insert on public.tentatives
  for each row execute function public.avant_insert_tentative();

-- Modification d'une tentative : règles du parcours ----------------
create or replace function public.avant_update_tentative()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Champs jamais modifiables
  if new.exercice_id <> old.exercice_id or new.eleve_id <> old.eleve_id
     or new.numero <> old.numero or new.created_at <> old.created_at then
    raise exception 'Champ non modifiable' using errcode = 'P0001';
  end if;

  if old.envoyee_at is not null then
    -- Brouillon déjà envoyé : il est figé
    if new.brouillon_texte is distinct from old.brouillon_texte
       or new.envoyee_at is distinct from old.envoyee_at then
      raise exception 'Le brouillon a déjà été envoyé' using errcode = 'P0001';
    end if;
  elsif new.envoyee_at is not null then
    -- Envoi du brouillon : il faut un texte ou au moins une photo
    if length(trim(new.brouillon_texte)) = 0
       and not exists (select 1 from public.photos_brouillon p where p.tentative_id = new.id) then
      raise exception 'Le brouillon est vide' using errcode = 'P0001';
    end if;
    new.envoyee_at := now();  -- heure du serveur, pas celle du client
  end if;

  -- Solution, auto-évaluation et "Mon erreur" : seulement après l'envoi
  if new.envoyee_at is null and (
       new.solution_vue_at is not null
       or new.auto_evaluation is not null
       or new.mon_erreur is not null) then
    raise exception 'Envoie d''abord ton brouillon' using errcode = 'P0001';
  end if;

  -- solution_vue_at : posé une seule fois, à l'heure du serveur
  if old.solution_vue_at is not null then
    new.solution_vue_at := old.solution_vue_at;
  elsif new.solution_vue_at is not null then
    new.solution_vue_at := now();
  end if;

  return new;
end;
$$;

create trigger tentatives_avant_update before update on public.tentatives
  for each row execute function public.avant_update_tentative();

-- Vue : exercices avec leur statut -----------------------------------
-- security_invoker : la vue applique le RLS de la personne connectée.
-- L'élève voit son statut ; l'admin voit celui de l'élève (un seul élève prévu).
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
  end as statut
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
