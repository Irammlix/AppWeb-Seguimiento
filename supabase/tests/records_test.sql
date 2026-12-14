begin;
create extension if not exists pgtap with schema extensions;
select plan(38);

create function pg_temp.as_user(uid uuid, aal text default 'aal1') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'aal', aal)::text, true),
         set_config('role', 'authenticated', true);
$$;
-- Inserta un reto válido; extra permite sobrescribir columnas.
create function pg_temp.reto(nombre text, extra jsonb default '{}') returns text language sql as $$
  select format('insert into public.records (%s) select %s from jsonb_populate_record(null::public.records, %L::jsonb) r',
    string_agg(quote_ident(k), ', '), string_agg('r.' || quote_ident(k), ', '),
    (jsonb_build_object('kind','reto','platform','htb','name',nombre,'category','web','difficulty','facil','help','sola',
      'evidence_url','https://example.com/w','done_on','2026-01-10') || extra)::text)
  from jsonb_object_keys(jsonb_build_object('kind',1,'platform',1,'name',1,'category',1,'difficulty',1,'help',1,'evidence_url',1,'done_on',1) || extra) k;
$$;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'a@example.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'b@example.test'),
  ('00000000-0000-0000-0000-0000000000d1', 'd@example.test'),
  ('00000000-0000-0000-0000-0000000000c1', 'c@example.test');
update public.profiles set role = 'capitana' where id = '00000000-0000-0000-0000-0000000000c1';
update public.profiles set active = false where id = '00000000-0000-0000-0000-0000000000d1';

select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select lives_ok(pg_temp.reto('Example'), 'inserta lo suyo');
select throws_ok(pg_temp.reto('F1', '{"author_id":"00000000-0000-0000-0000-0000000000b1"}'), '42501', null, 'no falsea la autora');
select throws_ok(pg_temp.reto('F2', '{"review_status":"revisado"}'), '42501', null, 'no se auto-revisa');
select throws_ok(pg_temp.reto('F3', '{"created_at":"2020-01-01"}'), '42501', null, 'no falsea la fecha de registro');
select throws_ok(pg_temp.reto('  example '), '23505', null, 'no repite el reto');
select lives_ok(pg_temp.reto('Sala', '{"kind":"avance","difficulty":null,"help":null}'), 'avance');
select lives_ok(pg_temp.reto('SinEvidencia', '{"kind":"avance","difficulty":null,"help":null,"evidence_url":null}'), 'la evidencia es opcional');
select throws_ok(pg_temp.reto('Ajena', '{"capture_path":"00000000-0000-0000-0000-0000000000b1/11111111-1111-1111-1111-111111111111.png"}'), '23514', null, 'no apunta a la captura de otra');
select throws_ok(pg_temp.reto('Rara', '{"capture_path":"00000000-0000-0000-0000-0000000000a1/../x.png"}'), '23514', null, 'ruta de captura con forma fija');
select lives_ok(pg_temp.reto('ConCaptura', '{"kind":"avance","difficulty":null,"help":null,"evidence_url":null,"capture_path":"00000000-0000-0000-0000-0000000000a1/11111111-1111-1111-1111-111111111111.png"}'), 'captura propia');
select lives_ok(pg_temp.reto('Sala', '{"kind":"avance","difficulty":null,"help":null}'), 'avance repetido');
select lives_ok(pg_temp.reto('Hoy', jsonb_build_object('done_on', (now() at time zone 'America/Lima')::date)), 'hoy en Lima');
select throws_ok(pg_temp.reto('Futuro', jsonb_build_object('done_on', (now() at time zone 'America/Lima')::date + 1)), '23514', null, 'mañana no');
select throws_ok(pg_temp.reto('Http', '{"evidence_url":"http://example.com"}'), '23514', null, 'solo https');
select throws_ok(pg_temp.reto('SinDif', '{"difficulty":null}'), '23514', null, 'reto sin dificultad');
select throws_ok($$ select public.review_record((select id from public.records where name = 'Example'), 'revisado', null, 1) $$, '42501', null, 'integrante no revisa');

select lives_ok($$ insert into public.ctfs (id, name, starts_on, ends_on, format) values ('00000000-0000-0000-0000-00000000f001','CTF','2026-01-01','2026-01-02','jeopardy') $$, 'crea CTF sin resultado');
select throws_ok($$ insert into public.ctfs (name, starts_on, ends_on, format, ctftime_id) values ('e','2026-01-01','2026-01-02','jeopardy',7), ('e','2026-01-01','2026-01-02','jeopardy',7) $$, '23505', null, 'un evento de CTFtime no se duplica');
select throws_ok($$ insert into public.ctfs (name, starts_on, ends_on, format, place, total_teams) values ('x','2026-01-01','2026-01-02','jeopardy',5,4) $$, '23514', null, 'puesto mayor que total');
select throws_ok($$ insert into public.ctfs (name, starts_on, ends_on, format, place) values ('x','2026-01-01','2026-01-02','jeopardy',0) $$, '23514', null, 'puesto cero');
select throws_ok($$ insert into public.ctfs (name, starts_on, ends_on, format) values ('x','2026-01-02','2026-01-01','jeopardy') $$, '23514', null, 'fin antes del inicio');
select throws_ok($$ insert into public.ctfs (name, starts_on, ends_on, format) values ('x','2026-01-01','2026-01-02','simulacro') $$, '23514', null, 'simulacro sin retos');
select lives_ok($$ insert into public.ctf_participants values ('00000000-0000-0000-0000-00000000f001','00000000-0000-0000-0000-0000000000a1') $$, 'añade participante');
select lives_ok(pg_temp.reto('Flag', '{"platform":"ctf","ctf_id":"00000000-0000-0000-0000-00000000f001"}'), 'reto de CTF');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select is((select count(*)::int from public.records where author_id = '00000000-0000-0000-0000-0000000000a1'), 7, 'lee los de otra');
select is_empty($$ update public.records set notes = 'x' returning 1 $$, 'no edita ajenos');
select is_empty($$ delete from public.records returning 1 $$, 'no borra ajenos');
select lives_ok($$ update public.ctfs set place = 3, total_teams = 10 where name = 'CTF' $$, 'otra integrante edita el CTF');
select is_empty($$ delete from public.ctfs returning 1 $$, 'integrante no borra CTF');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1', 'aal2');
select is_empty($$ update public.records set notes = 'x' returning 1 $$, 'capitana no edita ajenos');
select throws_ok($$ select public.review_record((select id from public.records where name = 'Example'), 'revisado', null, 0) $$, 'P0001', null, 'no revisa una versión que ya cambió');
select lives_ok($$ select public.review_record((select id from public.records where name = 'Example'), 'observado', 'revisa el enlace', 1) $$, 'capitana revisa');
select throws_ok($$ delete from public.ctfs where name = 'CTF' $$, '23503', null, 'no se borra un CTF con registros');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
update public.records set notes = 'corregido' where name = 'Example';
select is((select review_status from public.records where name = 'Example'), 'sin_revisar', 'editar quita la revisión');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
select is((select count(*)::int from public.records) + (select count(*)::int from public.ctfs), 0, 'desactivada no lee');
select throws_ok(pg_temp.reto('Nada'), '42501', null, 'desactivada no escribe');
reset role;

set local role anon;
select throws_ok('select * from public.records', '42501', null, 'anon no lee');
reset role;

select ok(exists(select 1 from public.audit_log where table_name = 'records' and action = 'UPDATE' and old ->> 'name' = 'Example'), 'historial con valor anterior');

select * from finish();
rollback;
