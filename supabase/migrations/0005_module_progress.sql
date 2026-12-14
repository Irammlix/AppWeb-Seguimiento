-- Avance por módulo de Hack The Box. Un módulo terminado cuenta en todas las rutas que lo incluyen.
create table public.module_progress (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  module text not null check (module ~ '^[a-z0-9-]{1,80}$'),
  help text check (help in ('sola','pistas','writeup')),
  evidence_url text check (char_length(evidence_url) <= 2048 and evidence_url ~ '^https://[^[:space:]@/]+([/?#][^[:space:]]*)?$'),
  capture_path text check (capture_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(png|jpg|webp)$' and starts_with(capture_path, member_id::text || '/')),
  done_on date not null,
  created_at timestamptz not null default now(),
  unique (member_id, module)
);

create function app.guard_module() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.done_on > (now() at time zone 'America/Lima')::date then
    raise exception 'La fecha no puede ser futura' using errcode = '23514';
  end if;
  return new;
end
$$;
revoke all on function app.guard_module() from public;

create trigger module_progress_guard before insert on public.module_progress
  for each row execute function app.guard_module();
create trigger module_progress_audit after insert or update or delete on public.module_progress
  for each row execute function app.audit();

alter table public.module_progress enable row level security;
revoke all on public.module_progress from anon, authenticated;
grant select, delete on public.module_progress to authenticated;
grant insert (module, help, evidence_url, capture_path, done_on) on public.module_progress to authenticated;

create policy modules_read on public.module_progress for select to authenticated using ((select app.is_member()));
create policy modules_insert on public.module_progress for insert to authenticated
  with check (member_id = (select auth.uid()) and (select app.is_member()));
create policy modules_delete on public.module_progress for delete to authenticated
  using (member_id = (select auth.uid()) and (select app.is_member()));
