-- Integrantes, historial de cambios y funciones de permisos.
create schema if not exists app;
revoke all on schema app from public;
grant usage on schema app to authenticated, service_role;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 40),
  role text not null default 'integrante' check (role in ('integrante', 'capitana')),
  primary_specialty text check (primary_specialty in ('web','crypto','forense','reversing','pwn','osint','misc','logs_siem','respuesta_incidentes','malware')),
  secondary_specialty text check (secondary_specialty in ('web','crypto','forense','reversing','pwn','osint','misc','logs_siem','respuesta_incidentes','malware')),
  active boolean not null default true,
  invited_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid,
  table_name text not null,
  row_id text not null,
  action text not null,
  old jsonb,
  new jsonb,
  at timestamptz not null default now()
);

-- security definer: lee profiles sin pasar por RLS (evita recursión).
create function app.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.active
      and (p.role <> 'capitana' or coalesce(auth.jwt() ->> 'aal', '') = 'aal2')
  )
$$;

create function app.is_captain() returns boolean
language sql stable security definer set search_path = '' as $$
  select app.is_member() and exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'capitana'
  )
$$;

create function app.audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  before_row jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  after_row jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  current_row jsonb := coalesce(after_row, before_row);
begin
  insert into public.audit_log (actor, table_name, row_id, action, old, new)
  values (auth.uid(), tg_table_name,
          coalesce(current_row ->> 'id', concat_ws(':', current_row ->> 'ctf_id', current_row ->> 'member_id')),
          tg_op, before_row, after_row);
  return null;
end
$$;

create function app.forbid_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'El historial solo se puede ampliar' using errcode = '42501';
end
$$;

create trigger audit_log_append_only before update or delete or truncate on public.audit_log
  for each statement execute function app.forbid_change();
create trigger profiles_audit after insert or update or delete on public.profiles
  for each row execute function app.audit();

create function app.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(left(btrim(new.raw_user_meta_data ->> 'display_name'), 40), ''), 'Integrante'));
  return new;
end
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function app.handle_new_user();

create function public.set_member_active(member uuid, is_active boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not app.is_captain() then
    raise exception 'Solo la capitana' using errcode = '42501';
  end if;
  if member = auth.uid() then
    raise exception 'No puedes desactivarte a ti misma' using errcode = '22023';
  end if;
  update public.profiles set active = is_active where id = member;
end
$$;

revoke all on all functions in schema app from public;
grant execute on function app.is_member(), app.is_captain() to authenticated;
revoke all on function public.set_member_active(uuid, boolean) from public, anon;
grant execute on function public.set_member_active(uuid, boolean) to authenticated;

alter table public.profiles enable row level security;
alter table public.audit_log enable row level security;
revoke all on public.profiles, public.audit_log from anon, authenticated;
grant select on public.profiles, public.audit_log to authenticated;
grant update (display_name, primary_specialty, secondary_specialty) on public.profiles to authenticated;

create policy profiles_read on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select app.is_member()));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid()) and (select app.is_member()))
  with check (id = (select auth.uid()));
create policy audit_read on public.audit_log for select to authenticated
  using ((select app.is_captain()));
