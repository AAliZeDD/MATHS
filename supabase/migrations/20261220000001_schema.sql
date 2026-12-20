-- =============================================================
-- MathEssai · Migration 1 : tables, types et index
-- À coller dans Supabase > SQL Editor, AVANT les migrations 2 et 3.
-- =============================================================

-- Types ---------------------------------------------------------
create type public.role_utilisateur as enum ('admin', 'eleve');
create type public.langue as enum ('fr', 'ar');
create type public.theme as enum ('clair', 'sombre', 'systeme');
create type public.auto_evaluation as enum ('reussi', 'moitie', 'rate');

-- Profils (1 ligne par compte Supabase Auth) --------------------
create table public.profils (
  id              uuid primary key references auth.users (id) on delete cascade,
  role            public.role_utilisateur not null default 'eleve',
  nom             text not null default '',
  langue_preferee public.langue not null default 'fr',
  theme_prefere   public.theme not null default 'systeme',
  created_at      timestamptz not null default now()
);

-- Chapitres (libres, créés par l'admin) -------------------------
create table public.chapitres (
  id         uuid primary key default gen_random_uuid(),
  nom        text not null check (length(trim(nom)) > 0),
  ordre      integer not null default 0,
  created_at timestamptz not null default now()
);

-- Exercices (SANS la solution : elle est dans la table solutions) --
create table public.exercices (
  id          uuid primary key default gen_random_uuid(),
  titre       text not null check (length(trim(titre)) > 0),
  chapitre_id uuid references public.chapitres (id) on delete set null,
  difficulte  smallint not null default 1 check (difficulte between 1 and 5),
  langue      public.langue not null default 'fr',
  enonce      text not null default '',          -- Markdown + LaTeX
  publie      boolean not null default false,    -- invisible pour l'élève tant que false
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index exercices_chapitre_idx on public.exercices (chapitre_id);

-- Solutions (1 par exercice, table séparée pour le verrouillage RLS) --
create table public.solutions (
  exercice_id uuid primary key references public.exercices (id) on delete cascade,
  contenu     text not null default '',          -- Markdown + LaTeX
  updated_at  timestamptz not null default now()
);

-- Indices (optionnels, ordonnés) ---------------------------------
create table public.indices (
  id          uuid primary key default gen_random_uuid(),
  exercice_id uuid not null references public.exercices (id) on delete cascade,
  ordre       integer not null default 0,
  contenu     text not null
);
create index indices_exercice_idx on public.indices (exercice_id, ordre);

-- Points clés à retenir ------------------------------------------
create table public.points_cles (
  id          uuid primary key default gen_random_uuid(),
  exercice_id uuid not null references public.exercices (id) on delete cascade,
  ordre       integer not null default 0,
  contenu     text not null
);
create index points_cles_exercice_idx on public.points_cles (exercice_id, ordre);

-- Tentatives ------------------------------------------------------
create table public.tentatives (
  id              uuid primary key default gen_random_uuid(),
  exercice_id     uuid not null references public.exercices (id) on delete cascade,
  eleve_id        uuid not null default auth.uid() references public.profils (id) on delete cascade,
  numero          integer not null,                  -- rempli par un trigger (1, 2, 3...)
  brouillon_texte text not null default '',
  envoyee_at      timestamptz,                       -- rempli à l'envoi du brouillon : déverrouille la correction
  solution_vue_at timestamptz,
  auto_evaluation public.auto_evaluation,
  mon_erreur      text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (exercice_id, eleve_id, numero)
);
create index tentatives_eleve_idx on public.tentatives (eleve_id, exercice_id, numero desc);

-- Photos du brouillon (fichiers dans le bucket privé "brouillons") --
create table public.photos_brouillon (
  id           uuid primary key default gen_random_uuid(),
  tentative_id uuid not null references public.tentatives (id) on delete cascade,
  storage_path text not null unique,                 -- {eleve_id}/{tentative_id}/{nom}.jpg
  created_at   timestamptz not null default now()
);
create index photos_tentative_idx on public.photos_brouillon (tentative_id);

-- Commentaires de l'admin sur une tentative ----------------------
create table public.commentaires (
  id           uuid primary key default gen_random_uuid(),
  tentative_id uuid not null references public.tentatives (id) on delete cascade,
  auteur_id    uuid not null default auth.uid() references public.profils (id) on delete cascade,
  contenu      text not null check (length(trim(contenu)) > 0),
  created_at   timestamptz not null default now()
);
create index commentaires_tentative_idx on public.commentaires (tentative_id);
