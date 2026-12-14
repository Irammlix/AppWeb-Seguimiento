-- Seis categorías, evidencia opcional, capturas privadas, enlaces del perfil y ruta elegida.

-- Las categorías retiradas pasan a las seis que quedan (solo hay datos locales de prueba).
alter table public.records drop constraint records_category_check;
update public.records set category = case category when 'malware' then 'reversing' when 'misc' then 'osint' else 'forense' end
  where category in ('misc','logs_siem','respuesta_incidentes','malware');
alter table public.records add constraint records_category_check
  check (category in ('web','crypto','forense','reversing','pwn','osint'));

alter table public.profiles
  drop constraint profiles_primary_specialty_check,
  drop constraint profiles_secondary_specialty_check;
update public.profiles set
  primary_specialty = case primary_specialty when 'logs_siem' then 'forense' when 'respuesta_incidentes' then 'forense'
    when 'malware' then 'reversing' when 'misc' then null else primary_specialty end,
  secondary_specialty = case secondary_specialty when 'logs_siem' then 'forense' when 'respuesta_incidentes' then 'forense'
    when 'malware' then 'reversing' when 'misc' then null else secondary_specialty end;
alter table public.profiles
  add constraint profiles_primary_specialty_check check (primary_specialty in ('web','crypto','forense','reversing','pwn','osint')),
  add constraint profiles_secondary_specialty_check check (secondary_specialty in ('web','crypto','forense','reversing','pwn','osint'));

-- Evidencia: un enlace, una captura o nada. La captura vive en la carpeta de su autora.
alter table public.records
  alter column evidence_url drop not null,
  add column capture_path text,
  add constraint records_capture_path_check check (
    capture_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(png|jpg|webp)$' and starts_with(capture_path, author_id::text || '/'));
grant insert (capture_path), update (capture_path) on public.records to authenticated;

create or replace function app.guard_record() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.done_on > (now() at time zone 'America/Lima')::date then
    raise exception 'La fecha no puede ser futura' using errcode = '23514';
  end if;
  -- Si cambia el contenido, la revisión anterior deja de valer.
  if tg_op = 'UPDATE' and
     (new.kind, new.platform, new.name, new.category, new.difficulty, new.help, new.evidence_url, new.capture_path, new.done_on, new.notes, new.ctf_id)
     is distinct from
     (old.kind, old.platform, old.name, old.category, old.difficulty, old.help, old.evidence_url, old.capture_path, old.done_on, old.notes, old.ctf_id)
  then
    new.version := old.version + 1;
    new.review_status := 'sin_revisar';
    new.review_comment := null;
    new.reviewed_by := null;
    new.reviewed_at := null;
  end if;
  return new;
end
$$;

-- Ruta de Hack The Box y enlaces del perfil (solo https, sin usuario ni contraseña).
alter table public.profiles
  add column route text check (route in ('cjca','soc','pent','web','ad','ai')),
  add column htb_url text check (char_length(htb_url) <= 2048 and htb_url ~ '^https://[^[:space:]@/]+([/?#][^[:space:]]*)?$'),
  add column thm_url text check (char_length(thm_url) <= 2048 and thm_url ~ '^https://[^[:space:]@/]+([/?#][^[:space:]]*)?$'),
  add column github_url text check (char_length(github_url) <= 2048 and github_url ~ '^https://[^[:space:]@/]+([/?#][^[:space:]]*)?$'),
  add column linkedin_url text check (char_length(linkedin_url) <= 2048 and linkedin_url ~ '^https://[^[:space:]@/]+([/?#][^[:space:]]*)?$');
grant update (route, htb_url, thm_url, github_url, linkedin_url) on public.profiles to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('evidence', 'evidence', false, 2097152, array['image/png', 'image/jpeg', 'image/webp']);

-- Las ven las integrantes activas; cada una sube y borra solo en su carpeta. Sin reemplazo.
create policy evidence_read on storage.objects for select to authenticated
  using (bucket_id = 'evidence' and app.is_member());
create policy evidence_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'evidence' and app.is_member() and starts_with(name, auth.uid()::text || '/'));
create policy evidence_delete on storage.objects for delete to authenticated
  using (bucket_id = 'evidence' and app.is_member() and starts_with(name, auth.uid()::text || '/'));
