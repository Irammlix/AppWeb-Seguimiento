/** Las cookies de sesión llevan los tokens: el navegador no las muestra a JavaScript y en producción solo viajan por HTTPS. */
export const SESSION_COOKIE = { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' } as const
