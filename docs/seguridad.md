# Seguridad

## Quién puede hacer qué

| Acción | Integrante activa | Capitana (con segundo factor) |
|---|---|---|
| Ver perfiles, retos, módulos, CTFs y capturas del equipo | sí | sí |
| Crear, editar y borrar sus propios retos | sí | sí |
| Marcar y desmarcar sus propios módulos | sí | sí |
| Crear y editar CTFs y participantes | sí | sí |
| Borrar CTFs, revisar retos, invitar, desactivar, ver el historial | no | sí |

Sin sesión o con la cuenta desactivada no se lee ni se escribe nada.

## Cómo está protegido

- **Base de datos:** todas las tablas tienen control por integrante (RLS) y permisos por columna. Nadie puede
  cambiarse el rol ni reactivarse. El historial de cambios solo se puede ampliar.
- **Cuentas:** solo por invitación. Contraseña de 12 caracteres o más. La capitana entra con segundo factor,
  y la base de datos también lo exige.
- **Validación:** cada formulario se valida en el servidor. Los enlaces solo pueden ser `https`, sin usuario ni contraseña.
- **Fotos y capturas:** almacenamiento privado, máximo 2 MB, solo PNG, JPG o WebP reconocidos por su contenido.
- **Navegador:** política de contenido (CSP) con `nonce`, sin poder incrustar la app en otra página, HSTS y `nosniff`.
- **Salidas a internet:** el servidor solo consulta CTFtime; nunca visita enlaces escritos por las integrantes.
- **Claves:** viven en `.env.local` o en el proveedor. `SUPABASE_SECRET_KEY` salta la RLS y solo se usa en el
  servidor, en acciones de la capitana.

## Revisión del 2026-12-14

Revisión manual del código y las migraciones. `/security-review` no corrió porque el repositorio todavía no tiene
remoto; conviene ejecutarlo cuando lo tenga.

No se encontraron fallos graves ni medios. `npm audit`: 0 vulnerabilidades. No se hallaron claves en el historial de git.

### Límites aceptados

- Los puntos se basan en la confianza: la evidencia es opcional y, llamando directo a la base de datos, una
  integrante puede marcar módulos propios saltándose el orden. No puede tocar lo de otra.
- Cualquier integrante puede editar un CTF y sus participantes. Queda anotado en el historial.
- La primera vez, la capitana activa el segundo factor con solo su contraseña: hay que activarlo apenas se cree la cuenta.
- Los intentos de inicio de sesión los limita Supabase, no la app.

## Antes de publicar

La configuración de `supabase/config.jsonc` es la local. En el proyecto de Supabase en la nube hay que revisar a mano:

- [ ] Registro de cuentas nuevas desactivado y sin acceso anónimo.
- [ ] Contraseña mínima de 12 y cambio de contraseña con sesión reciente.
- [ ] Segundo factor TOTP activado, y la capitana ya inscrita.
- [ ] Migraciones aplicadas y avisos de seguridad del panel (Advisors) revisados.
- [ ] `APP_URL` con la dirección `https` real.
- [ ] Licencia de la voz de ElevenLabs confirmada.

## Si algo se filtra

1. Cambiar `SUPABASE_SECRET_KEY` en Supabase y en el proveedor.
2. Desactivar la cuenta afectada en Administración.
3. Revisar el historial de cambios.

## Revisión del 2026-12-15

Alcance: código, migraciones, historial de git, dependencias y configuración local. No es una prueba de intrusión.

Corregido: las cookies de sesión ahora son `httpOnly`, `SameSite=Lax` y, en producción, `Secure`.

Pendiente antes de publicar:

1. Replicar en el proyecto Supabase de producción: registro desactivado, contraseña mínima de 12, TOTP activado,
   cambio de contraseña con reautenticación y caducidad de enlaces de 24 horas.
2. Intentos de ingreso: la app llama a Supabase desde el servidor, así que el límite por IP es compartido.
   Poner un límite por visitante a `/login` en el firewall de Vercel.
3. Las sesiones no caducan por tiempo ni por inactividad.
4. `SUPABASE_SECRET_KEY` también firma el permiso de cambio de contraseña. Mejor una clave aparte.
5. El orden de los módulos de una ruta solo se comprueba en la app: por la API, cada una podría marcar
   los suyos en otro orden.
6. Cualquier integrante puede editar cualquier CTF y sus participantes. Confirmar que se quiere así.
