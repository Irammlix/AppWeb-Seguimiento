-- CTFs, participantes y registros de retos.
create table public.ctfs (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  url text check (char_length(url) <= 2048 and url ~ '^https://[^[:space:]@/]+([/?#][^[:space:]]*)?$'),
  starts_on date not null,
  ends_on date not null,
  format text not null check (format in ('jeopardy','attack_defense','otro','simulacro')),
  ctftime_id integer unique,
  place integer check (place >= 1),
  total_teams integer check (total_teams >= 1),
  points numeric check (points >= 0),
  planned_challenges integer check (planned_challenges between 1 and 100),
  created_by uuid default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on),
  check (place is null or total_teams is null or place <= total_teams),
  check (format <> 'simulacro' or planned_challenges is not null)
);

create table public.ctf_participants (
  ctf_id uuid not null references public.ctfs (id) on delete cascade,
  member_id uuid not null references public.profiles (id) on delete cascade,
  primary key (ctf_id, member_id)
);

create table public.records (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles (id),
  kind text not null check (kind in ('reto','avance')),
  platform text not null check (platform in ('tryhackme','picoctf','portswigger','htb','rootme','cyberdefenders','btlo','ctf','otra')),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  category text not null check (category in ('web','crypto','forense','reversing','pwn','osint','misc','logs_siem','respuesta_incidentes','malware')),
  difficulty text check (difficulty in ('facil','media','dificil','insana')),
  help text check (help in ('sola','pistas','writeup')),
  evidence_url text not null check (char_length(evidence_url) <= 2048 and evidence_url ~ '^https://[^[:space:]@/]+([/?#][^[:space:]]*)?$'),
  done_on date not null,
  notes text check (char_length(notes) <= 2000),
  ctf_id uuid references public.ctfs (id) on delete restrict,
  review_status text not null default 'sin_revisar' check (review_status in ('sin_revisar','revisado','observado')),
  review_comment text check (char_length(review_comment) <= 500),
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  version integer not null default 1, -- sube con cada cambio de contenido
  created_at timestamptz not null default now(),
  check (kind <> 'reto' or (difficulty is not null and help is not null))
);

create unique index records_unique_reto on public.records
  (author_id, platform, lower(btrim(name)), coalesce(ctf_id, '00000000-0000-0000-0000-000000000000'::uuid))
  where kind = 'reto';
create index records_ctf on public.records (ctf_id);

create function app.guard_record() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.done_on > (now() at time zone 'America/Lima')::date then
    raise exception 'La fecha no puede ser futura' using errcode = '23514';
  end if;
  -- Si cambia el contenido, la revisión anterior deja de valer.
  if tg_op = 'UPDATE' and
     (new.kind, new.platform, new.name, new.category, new.difficulty, new.help, new.evidence_url, new.done_on, new.notes, new.ctf_id)
     is distinct from
     (old.kind, old.platform, old.name, old.category, old.difficulty, old.help, old.evidence_url, old.done_on, old.notes, old.ctf_id)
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

create trigger records_guard before insert or update on public.records
  for each row execute function app.guard_record();
create trigger records_audit after insert or update or delete on public.records
  for each row execute function app.audit();
create trigger ctfs_audit after insert or update or delete on public.ctfs
  for each row execute function app.audit();
create trigger ctf_participants_audit after insert or update or delete on public.ctf_participants
  for each row execute function app.audit();

create function public.review_record(record_id uuid, status text, comment text, seen_version integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not app.is_captain() then
    raise exception 'Solo la capitana' using errcode = '42501';
  end if;
  update public.records
  set review_status = status, review_comment = nullif(btrim(comment), ''), reviewed_by = auth.uid(), reviewed_at = now()
  where id = record_id and version = seen_version;
  if not found then
    raise exception 'El registro cambió. Recárgalo antes de revisarlo' using errcode = 'P0001';
  end if;
end
$$;
revoke all on function public.review_record(uuid, text, text, integer) from public, anon;
grant execute on function public.review_record(uuid, text, text, integer) to authenticated;

alter table public.ctfs enable row level security;
alter table public.ctf_participants enable row level security;
alter table public.records enable row level security;
revoke all on public.ctfs, public.ctf_participants, public.records from anon, authenticated;

grant select, delete on public.ctfs, public.ctf_participants, public.records to authenticated;
grant insert (id, name, url, starts_on, ends_on, format, ctftime_id, place, total_teams, points, planned_challenges),
      update (name, url, starts_on, ends_on, format, place, total_teams, points, planned_challenges)
  on public.ctfs to authenticated;
grant insert on public.ctf_participants to authenticated;
grant insert (kind, platform, name, category, difficulty, help, evidence_url, done_on, notes, ctf_id),
      update (kind, platform, name, category, difficulty, help, evidence_url, done_on, notes, ctf_id)
  on public.records to authenticated;

create policy ctfs_read on public.ctfs for select to authenticated using ((select app.is_member()));
create policy ctfs_insert on public.ctfs for insert to authenticated with check ((select app.is_member()));
create policy ctfs_update on public.ctfs for update to authenticated
  using ((select app.is_member())) with check ((select app.is_member()));
create policy ctfs_delete on public.ctfs for delete to authenticated using ((select app.is_captain()));

create policy participants_read on public.ctf_participants for select to authenticated using ((select app.is_member()));
create policy participants_insert on public.ctf_participants for insert to authenticated with check ((select app.is_member()));
create policy participants_delete on public.ctf_participants for delete to authenticated using ((select app.is_member()));

create policy records_read on public.records for select to authenticated using ((select app.is_member()));
create policy records_insert on public.records for insert to authenticated
  with check (author_id = (select auth.uid()) and (select app.is_member()));
create policy records_update on public.records for update to authenticated
  using (author_id = (select auth.uid()) and (select app.is_member()))
  with check (author_id = (select auth.uid()));
create policy records_delete on public.records for delete to authenticated
  using (author_id = (select auth.uid()) and (select app.is_member()));
