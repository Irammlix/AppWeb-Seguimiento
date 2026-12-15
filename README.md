<div align="center">

# Centro de entrenamiento CTF

**Un lugar donde el equipo ve su avance, entrena con orden y se prepara para competir.**

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-3ECF8E?logo=supabase&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-São%20Paulo-000000?logo=vercel&logoColor=white)
![Acceso](https://img.shields.io/badge/acceso-solo%20por%20invitación-e63946)

</div>

---

## Para qué sirve

Un equipo nuevo de CTF necesita dos cosas que casi nunca están juntas: **constancia** para entrenar y **una forma
simple de ver si está avanzando**. Esta app las junta. Cada integrante registra lo que resuelve o estudia, sigue una
ruta de aprendizaje, y el equipo ve cómo va la semana, quién aporta en qué y qué CTF viene.

No busca inventar nada nuevo: busca que **entrenar sea un hábito visible** y que prepararse para competir (y para
las certificaciones) tenga orden.

## Qué hace

<table>
<tr>
<td width="33%" valign="top">

### Inicio
La misión del día, tus cifras de la semana, tu racha, tus habilidades y los días que faltan para el próximo CTF.
Una guía en 3D, Hachimi, te saluda y te propone qué practicar.

</td>
<td width="33%" valign="top">

### Mi camino
Tu ruta de estudio como una línea de módulos: **Junior Cybersecurity Analyst, SOC Analyst, Penetration Tester, Web
Penetration Tester, Active Directory y AI Red Teamer**. Marcas lo que terminas y ves dónde vas.

</td>
<td width="33%" valign="top">

### Escuadrón
Clasificación del equipo, meta semanal de 20 retos, habilidades por categoría y lo último que hizo cada una.
Cada integrante tiene su perfil.

</td>
</tr>
<tr>
<td width="33%" valign="top">

### Retos
Registras un reto resuelto o un avance de estudio, con su categoría, su dificultad y cuánta ayuda usaste. La captura
de evidencia es opcional y privada.

</td>
<td width="33%" valign="top">

### CTFs
Calendario del mes, próximos CTFs, resultados del equipo (puesto, retos y quién jugó) y simulacros para practicar.

</td>
<td width="33%" valign="top">

### Administración
La capitana invita al equipo, activa o desactiva cuentas, revisa retos y consulta el historial de cambios.

</td>
</tr>
</table>

**Categorías:** Web, Crypto, Forense, Reversing, Pwn y OSINT.
**Puntos:** salen de la dificultad (1 a 4) y de la ayuda usada: sola vale 100 %, con pistas 60 % y con un writeup
30 %. Las semanas van de lunes a domingo, hora de Lima.

## Seguridad

La app es privada y se pensó para que la seguridad se pueda comprobar, no solo prometer.

| Qué | Cómo |
|---|---|
| Cuentas | Solo por invitación. Contraseña de 12 caracteres o más. |
| Capitana | Segundo factor (TOTP) obligatorio, exigido también por la base de datos. |
| Datos | Cada tabla con control de acceso por integrante (RLS) y permisos por columna. Nadie se cambia el rol. |
| Historial | Registro de cambios que solo se puede ampliar. |
| Archivos | Fotos y capturas en almacenamiento privado: máximo 2 MB, solo PNG, JPG o WebP. |
| Navegador | Política de contenido (CSP) con `nonce`, HSTS, sin poder incrustarse en otra página y cookies de sesión `HttpOnly`. |
| Formularios | Se validan siempre en el servidor. Los enlaces solo pueden ser `https`. |

El análisis completo, con lo que se acepta y lo que falta, está en [docs/seguridad.md](docs/seguridad.md).

## Cómo está hecha

- **App:** Next.js 16, React 19 y TypeScript.
- **Datos, cuentas y archivos:** Supabase (Postgres).
- **Publicación:** Vercel, con las funciones en São Paulo.
- **Calidad:** pruebas de unidad, pruebas de la base de datos (pgTAP), pruebas de navegador (Playwright) y una CI
  que las corre en cada cambio.

## Levantarla en tu computadora

Necesitas Node 24 y Docker encendido.

```powershell
npm install
```

```powershell
npx supabase start
```

Copia `.env.example` a `.env.local` y llena las claves que muestra `npx supabase status`.

```powershell
npm run dev
```

Queda en http://localhost:3000.

## Pruebas

```powershell
npm run typecheck
```

```powershell
npm run lint
```

```powershell
npm test
```

```powershell
npx supabase test db
```

```powershell
npx playwright test
```

Las pruebas de navegador solo corren contra la base local y dejan datos falsos en ella.

---

<sub>Proyecto independiente. Las rutas de estudio siguen los nombres de las rutas de Hack The Box Academy, pero esta
app no tiene relación con esa empresa.</sub>
