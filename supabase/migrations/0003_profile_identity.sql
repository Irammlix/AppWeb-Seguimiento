-- Username, nombre real y foto. El nombre real solo lo ven integrantes (profiles_read).
alter table public.profiles
  add column username text unique check (username ~ '^[a-z0-9_]{3,24}$'),
  add column real_name text check (char_length(btrim(real_name)) between 1 and 80),
  add column has_avatar boolean not null default false;

grant update (username, real_name, has_avatar) on public.profiles to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 2097152, array['image/png', 'image/jpeg', 'image/webp']);

-- Cada una escribe solo en <su id>/foto; todas las integrantes activas pueden ver.
create policy avatars_read on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and app.is_member());
create policy avatars_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and app.is_member() and name = auth.uid()::text || '/foto');
create policy avatars_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and app.is_member() and name = auth.uid()::text || '/foto')
  with check (bucket_id = 'avatars' and app.is_member() and name = auth.uid()::text || '/foto');
