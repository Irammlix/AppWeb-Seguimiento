# Centro de entrenamiento CTF

App privada para que el equipo siga su avance: retos resueltos, ruta de Hack The Box, escuadrón y CTFs.

Hecha con Next.js y Supabase. Se entra solo por invitación.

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

## Más

- [Plan](docs/plan.md)
- [Seguridad](docs/seguridad.md)
- [Despliegue](docs/despliegue.md)
