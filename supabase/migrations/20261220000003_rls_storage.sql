-- =============================================================
-- MathEssai · Migration 3 : sécurité (RLS) et stockage des photos
-- Règle générale : rien n'est accessible sans connexion (rôle anon).
-- =============================================================

alter table public.profils          enable row level security;
alter table public.chapitres        enable row level security;
alter table public.exercices        enable row level security;
alter table public.solutions        enable row level security;
alter table public.indices          enable row level security;
alter table public.points_cles      enable row level security;
alter table public.tentatives       enable row level security;
alter table public.photos_brouillon enable row level security;
alter table public.commentaires     enable row level security;

-- Aucun accès pour les visiteurs non connectés
revoke all on all tables in schema public from anon;

-- ---------------- profils ----------------
create policy "profils: lire le sien, admin tout" on public.profils
  for select to authenticated
  using (id = (select auth.uid()) or (select public.est_admin()));

create policy "profils: modifier le sien" on public.profils
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- L'élève ne peut modifier que ses préférences, jamais son rôle
revoke insert, update, delete on public.profils from authenticated;
grant update (nom, langue_preferee, theme_prefere) on public.profils to authenticated;

-- ---------------- chapitres ----------------
create policy "chapitres: lecture" on public.chapitres
  for select to authenticated using (true);
create policy "chapitres: admin ajoute" on public.chapitres
  for insert to authenticated with check ((select public.est_admin()));
create policy "chapitres: admin modifie" on public.chapitres
  for update to authenticated using ((select public.est_admin())) with check ((select public.est_admin()));
create policy "chapitres: admin supprime" on public.chapitres
  for delete to authenticated using ((select public.est_admin()));

-- ---------------- exercices ----------------
create policy "exercices: publiés, ou admin" on public.exercices
  for select to authenticated using (publie or (select public.est_admin()));
create policy "exercices: admin ajoute" on public.exercices
  for insert to authenticated with check ((select public.est_admin()));
create policy "exercices: admin modifie" on public.exercices
  for update to authenticated using ((select public.est_admin())) with check ((select public.est_admin()));
create policy "exercices: admin supprime" on public.exercices
  for delete to authenticated using ((select public.est_admin()));

-- ---------------- solutions, indices, points clés ----------------
-- Lisibles par l'élève seulement après l'envoi du brouillon de sa dernière tentative.
create policy "solutions: après envoi, ou admin" on public.solutions
  for select to authenticated
  using ((select public.est_admin()) or public.peut_voir_correction(exercice_id));
create policy "solutions: admin ajoute" on public.solutions
  for insert to authenticated with check ((select public.est_admin()));
create policy "solutions: admin modifie" on public.solutions
  for update to authenticated using ((select public.est_admin())) with check ((select public.est_admin()));
create policy "solutions: admin supprime" on public.solutions
  for delete to authenticated using ((select public.est_admin()));

create policy "indices: après envoi, ou admin" on public.indices
  for select to authenticated
  using ((select public.est_admin()) or public.peut_voir_correction(exercice_id));
create policy "indices: admin ajoute" on public.indices
  for insert to authenticated with check ((select public.est_admin()));
create policy "indices: admin modifie" on public.indices
  for update to authenticated using ((select public.est_admin())) with check ((select public.est_admin()));
create policy "indices: admin supprime" on public.indices
  for delete to authenticated using ((select public.est_admin()));

create policy "points_cles: après envoi, ou admin" on public.points_cles
  for select to authenticated
  using ((select public.est_admin()) or public.peut_voir_correction(exercice_id));
create policy "points_cles: admin ajoute" on public.points_cles
  for insert to authenticated with check ((select public.est_admin()));
create policy "points_cles: admin modifie" on public.points_cles
  for update to authenticated using ((select public.est_admin())) with check ((select public.est_admin()));
create policy "points_cles: admin supprime" on public.points_cles
  for delete to authenticated using ((select public.est_admin()));

-- ---------------- tentatives ----------------
create policy "tentatives: les siennes, admin tout" on public.tentatives
  for select to authenticated
  using (eleve_id = (select auth.uid()) or (select public.est_admin()));

create policy "tentatives: l'élève commence un exercice publié" on public.tentatives
  for insert to authenticated
  with check (
    eleve_id = (select auth.uid())
    and exists (select 1 from public.exercices e where e.id = exercice_id and e.publie)
  );

create policy "tentatives: l'élève modifie les siennes" on public.tentatives
  for update to authenticated
  using (eleve_id = (select auth.uid()))
  with check (eleve_id = (select auth.uid()));

create policy "tentatives: admin supprime" on public.tentatives
  for delete to authenticated using ((select public.est_admin()));

-- ---------------- photos du brouillon ----------------
create policy "photos: propriétaire ou admin" on public.photos_brouillon
  for select to authenticated
  using (
    (select public.est_admin())
    or exists (select 1 from public.tentatives t
               where t.id = tentative_id and t.eleve_id = (select auth.uid()))
  );

-- Ajout ou suppression seulement avant l'envoi, et dans son propre dossier
create policy "photos: ajout avant envoi" on public.photos_brouillon
  for insert to authenticated
  with check (
    exists (select 1 from public.tentatives t
            where t.id = tentative_id
              and t.eleve_id = (select auth.uid())
              and t.envoyee_at is null)
    and storage_path like (select auth.uid())::text || '/' || tentative_id::text || '/%'
  );

create policy "photos: suppression avant envoi" on public.photos_brouillon
  for delete to authenticated
  using (
    exists (select 1 from public.tentatives t
            where t.id = tentative_id
              and t.eleve_id = (select auth.uid())
              and t.envoyee_at is null)
  );

-- ---------------- commentaires ----------------
create policy "commentaires: admin, ou élève de la tentative" on public.commentaires
  for select to authenticated
  using (
    (select public.est_admin())
    or exists (select 1 from public.tentatives t
               where t.id = tentative_id and t.eleve_id = (select auth.uid()))
  );
create policy "commentaires: admin écrit" on public.commentaires
  for insert to authenticated
  with check ((select public.est_admin()) and auteur_id = (select auth.uid()));
create policy "commentaires: admin modifie" on public.commentaires
  for update to authenticated
  using ((select public.est_admin())) with check ((select public.est_admin()));
create policy "commentaires: admin supprime" on public.commentaires
  for delete to authenticated using ((select public.est_admin()));

-- =============================================================
-- Stockage : bucket privé "brouillons"
-- Chemin des fichiers : {eleve_id}/{tentative_id}/{nom}.jpg
-- 1 Mo maximum par fichier, JPEG ou WebP seulement.
-- =============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('brouillons', 'brouillons', false, 1048576, array['image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "brouillons: lire ses photos, admin tout" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'brouillons'
    and ((storage.foldername(name))[1] = (select auth.uid())::text
         or (select public.est_admin()))
  );

create policy "brouillons: envoyer avant l'envoi du brouillon" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'brouillons'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.tentatives t
                where t.id::text = (storage.foldername(name))[2]
                  and t.eleve_id = (select auth.uid())
                  and t.envoyee_at is null)
  );

create policy "brouillons: supprimer avant l'envoi du brouillon" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'brouillons'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.tentatives t
                where t.id::text = (storage.foldername(name))[2]
                  and t.eleve_id = (select auth.uid())
                  and t.envoyee_at is null)
  );
