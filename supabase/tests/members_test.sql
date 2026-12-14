begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

create function pg_temp.as_user(uid uuid, aal text default 'aal1') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'aal', aal)::text, true),
         set_config('role', 'authenticated', true);
$$;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'a@example.test', '{"display_name":"Ana","role":"capitana"}'),
  ('00000000-0000-0000-0000-0000000000b1', 'b@example.test', '{"display_name":"Bea"}'),
  ('00000000-0000-0000-0000-0000000000d1', 'd@example.test', '{}'),
  ('00000000-0000-0000-0000-0000000000c1', 'c@example.test', '{"display_name":"Cap"}');
select is((select role from public.profiles where display_name = 'Ana'), 'integrante', 'el metadato no da el rol de capitana');
update public.profiles set role = 'capitana' where id = '00000000-0000-0000-0000-0000000000c1';
update public.profiles set active = false where id = '00000000-0000-0000-0000-0000000000d1';

set local role anon;
select throws_ok('select * from public.profiles', '42501', null, 'anon no lee perfiles');
select throws_ok('select * from public.audit_log', '42501', null, 'anon no lee el historial');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select is((select count(*)::int from public.profiles where id::text like '00000000-0000-0000-0000-0000000000%'), 4, 'integrante ve todos los perfiles');
select lives_ok($$ update public.profiles set display_name = 'Ana 2', primary_specialty = 'forense' where id = '00000000-0000-0000-0000-0000000000a1' $$, 'cambia su nombre y especialidad');
select throws_ok($$ update public.profiles set role = 'capitana' where id = '00000000-0000-0000-0000-0000000000a1' $$, '42501', null, 'no cambia su rol');
select throws_ok($$ update public.profiles set active = true where id = '00000000-0000-0000-0000-0000000000a1' $$, '42501', null, 'no cambia active');
select is_empty($$ update public.profiles set display_name = 'x' where id = '00000000-0000-0000-0000-0000000000b1' returning 1 $$, 'no modifica otro perfil');
select is((select count(*)::int from public.audit_log), 0, 'integrante no ve el historial');
select throws_ok($$ insert into public.audit_log (table_name, row_id, action) values ('x','1','INSERT') $$, '42501', null, 'nadie inserta en el historial');
select throws_ok($$ select public.set_member_active('00000000-0000-0000-0000-0000000000b1', false) $$, '42501', null, 'integrante no desactiva');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
select is((select count(*)::int from public.profiles), 1, 'desactivada solo ve su perfil');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1', 'aal1');
select is((select count(*)::int from public.profiles), 1, 'capitana sin segundo factor solo ve su perfil');
select throws_ok($$ select public.set_member_active('00000000-0000-0000-0000-0000000000b1', false) $$, '42501', null, 'capitana sin segundo factor no desactiva');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1', 'aal2');
select lives_ok($$ select public.set_member_active('00000000-0000-0000-0000-0000000000b1', false) $$, 'capitana con aal2 desactiva');
select throws_ok($$ select public.set_member_active('00000000-0000-0000-0000-0000000000c1', false) $$, '22023', null, 'no se desactiva a sí misma');
select ok((select count(*) from public.audit_log where table_name = 'profiles') > 0, 'capitana lee el historial');
select throws_ok($$ delete from public.audit_log $$, '42501', null, 'capitana no borra el historial');
reset role;

select throws_ok($$ delete from public.audit_log $$, '42501', null, 'ni siquiera el dueño borra el historial');

select * from finish();
rollback;
