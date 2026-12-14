begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

create function pg_temp.as_user(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'aal', 'aal1')::text, true),
         set_config('role', 'authenticated', true);
$$;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a9', 'p1@example.test'),
  ('00000000-0000-0000-0000-0000000000b9', 'p2@example.test');

select pg_temp.as_user('00000000-0000-0000-0000-0000000000a9');
select lives_ok($$ update public.profiles set username = 'zz_test_nyx', real_name = 'Prueba' where id = '00000000-0000-0000-0000-0000000000a9' $$, 'guarda su username y nombre real');
select throws_ok($$ update public.profiles set username = 'Con Espacio' where id = '00000000-0000-0000-0000-0000000000a9' $$, '23514', null, 'username con formato inválido');
select lives_ok($$ insert into storage.objects (bucket_id, name, owner_id) values ('avatars', '00000000-0000-0000-0000-0000000000a9/foto', '00000000-0000-0000-0000-0000000000a9') $$, 'sube su foto');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('avatars', '00000000-0000-0000-0000-0000000000b9/foto') $$, '42501', null, 'no sube en la carpeta de otra');
select lives_ok($$ update public.profiles set route = 'cjca', htb_url = 'https://app.hackthebox.com/users/1', thm_url = 'https://tryhackme.com/p/x', github_url = 'https://github.com/x', linkedin_url = 'https://www.linkedin.com/in/x' where id = '00000000-0000-0000-0000-0000000000a9' $$, 'guarda su ruta y sus enlaces');
select throws_ok($$ update public.profiles set route = 'inventada' where id = '00000000-0000-0000-0000-0000000000a9' $$, '23514', null, 'ruta desconocida');
select throws_ok($$ update public.profiles set github_url = 'javascript:alert(1)' where id = '00000000-0000-0000-0000-0000000000a9' $$, '23514', null, 'enlace que no es https');
select lives_ok($$ insert into storage.objects (bucket_id, name, owner_id) values ('evidence', '00000000-0000-0000-0000-0000000000a9/c.png', '00000000-0000-0000-0000-0000000000a9') $$, 'sube su captura');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('evidence', '00000000-0000-0000-0000-0000000000b9/c.png') $$, '42501', null, 'no sube capturas en la carpeta de otra');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000b9');
select is_empty($$ update public.profiles set route = 'soc', github_url = 'https://evil.example' where id = '00000000-0000-0000-0000-0000000000a9' returning 1 $$, 'nadie cambia la ruta ni los enlaces de otra');
select throws_ok($$ update public.profiles set username = 'zz_test_nyx' where id = '00000000-0000-0000-0000-0000000000b9' $$, '23505', null, 'username repetido');
select is((select count(*)::int from storage.objects where bucket_id = 'avatars' and name like '00000000-0000-0000-0000-0000000000a9/%'), 1, 'una integrante ve la foto de otra');
reset role;

set local role anon;
select is((select count(*)::int from storage.objects where bucket_id = 'avatars'), 0, 'anon no ve fotos');
reset role;

select is((select public from storage.buckets where id = 'avatars'), false, 'el bucket es privado');
select is((select file_size_limit from storage.buckets where id = 'avatars'), 2097152::bigint, 'límite de 2 MB');
set local role anon;
select is((select count(*)::int from storage.objects where bucket_id = 'evidence'), 0, 'anon no ve capturas');
reset role;
select is((select public::text || ' ' || file_size_limit from storage.buckets where id = 'evidence'), 'false 2097152', 'capturas privadas y con límite');
select * from finish();
rollback;
