begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

create function pg_temp.as_user(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'aal', 'aal1')::text, true),
         set_config('role', 'authenticated', true);
$$;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a2', 'm1@example.test'),
  ('00000000-0000-0000-0000-0000000000b2', 'm2@example.test'),
  ('00000000-0000-0000-0000-0000000000d2', 'm3@example.test');
update public.profiles set active = false where id = '00000000-0000-0000-0000-0000000000d2';

select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
select lives_ok($$ insert into public.module_progress (module, done_on) values ('linux-fundamentals', '2026-01-10') $$, 'marca su módulo');
select throws_ok($$ insert into public.module_progress (module, done_on) values ('linux-fundamentals', '2026-01-11') $$, '23505', null, 'no lo marca dos veces');
select throws_ok($$ insert into public.module_progress (member_id, module, done_on) values ('00000000-0000-0000-0000-0000000000b2', 'footprinting', '2026-01-10') $$, '42501', null, 'no marca por otra');
select throws_ok($$ insert into public.module_progress (module, done_on) values ('footprinting', (now() at time zone 'America/Lima')::date + 1) $$, '23514', null, 'mañana no');
select throws_ok($$ insert into public.module_progress (module, done_on) values ('Con Espacios', '2026-01-10') $$, '23514', null, 'nombre de módulo con forma fija');
select throws_ok($$ insert into public.module_progress (module, done_on, evidence_url) values ('footprinting', '2026-01-10', 'http://example.com') $$, '23514', null, 'solo https');
select throws_ok($$ insert into public.module_progress (module, done_on, capture_path) values ('footprinting', '2026-01-10', '00000000-0000-0000-0000-0000000000b2/11111111-1111-1111-1111-111111111111.png') $$, '23514', null, 'no apunta a la captura de otra');
select throws_ok($$ insert into public.module_progress (module, done_on, created_at) values ('footprinting', '2026-01-10', '2020-01-01') $$, '42501', null, 'no falsea la fecha de registro');
select throws_ok($$ update public.module_progress set done_on = '2026-01-01' $$, '42501', null, 'no se edita');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
select is((select count(*)::int from public.module_progress where member_id = '00000000-0000-0000-0000-0000000000a2'), 1, 'el equipo ve el avance');
select is_empty($$ delete from public.module_progress returning 1 $$, 'no borra el de otra');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000d2');
select is((select count(*)::int from public.module_progress), 0, 'desactivada no lee');
select throws_ok($$ insert into public.module_progress (module, done_on) values ('footprinting', '2026-01-10') $$, '42501', null, 'desactivada no escribe');
reset role;

set local role anon;
select throws_ok('select * from public.module_progress', '42501', null, 'anon no lee');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
select isnt_empty($$ delete from public.module_progress returning 1 $$, 'quita su propia marca');
reset role;

select ok(exists(select 1 from public.audit_log where table_name = 'module_progress' and action = 'INSERT'), 'queda en el historial');
select ok(exists(select 1 from public.audit_log where table_name = 'module_progress' and action = 'DELETE'), 'el borrado también');

select * from finish();
rollback;
