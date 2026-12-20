-- =============================================================
-- MathEssai · Migration 4 : un seul compte admin
-- Empêche la création d'un deuxième admin (protection de la page /installation).
-- =============================================================
create unique index profils_un_seul_admin
  on public.profils ((true))
  where role = 'admin';
