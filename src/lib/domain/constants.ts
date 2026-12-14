export const CATEGORIES = ['web', 'crypto', 'forense', 'reversing', 'pwn', 'osint', 'misc', 'logs_siem', 'respuesta_incidentes', 'malware'] as const
export const PLATFORMS = ['tryhackme', 'picoctf', 'portswigger', 'htb', 'rootme', 'cyberdefenders', 'btlo', 'ctf', 'otra'] as const
export const DIFFICULTIES = ['facil', 'media', 'dificil', 'insana'] as const
export const HELPS = ['sola', 'pistas', 'writeup'] as const
export const KINDS = ['reto', 'avance'] as const
export const REVIEW = ['sin_revisar', 'revisado', 'observado'] as const
export const FORMATS = ['jeopardy', 'attack_defense', 'otro', 'simulacro'] as const

export type Category = (typeof CATEGORIES)[number]
export type Platform = (typeof PLATFORMS)[number]
export type Difficulty = (typeof DIFFICULTIES)[number]
export type Help = (typeof HELPS)[number]
export type Kind = (typeof KINDS)[number]
export type Review = (typeof REVIEW)[number]
export type Format = (typeof FORMATS)[number]

export const DIFFICULTY: Record<Difficulty, number> = { facil: 1, media: 2, dificil: 3, insana: 4 }
export const HELP: Record<Help, number> = { sola: 1, pistas: 0.6, writeup: 0.3 }

export const LABELS = {
  category: { web: 'Web', crypto: 'Crypto', forense: 'Forense', reversing: 'Reversing', pwn: 'Pwn', osint: 'OSINT', misc: 'Misc', logs_siem: 'Logs y SIEM', respuesta_incidentes: 'Respuesta a incidentes', malware: 'Malware' },
  platform: { tryhackme: 'TryHackMe', picoctf: 'picoCTF', portswigger: 'PortSwigger', htb: 'Hack The Box', rootme: 'Root-Me', cyberdefenders: 'CyberDefenders', btlo: 'Blue Team Labs Online', ctf: 'Competencia (CTF)', otra: 'Otra' },
  difficulty: { facil: 'Fácil', media: 'Media', dificil: 'Difícil', insana: 'Insana' },
  help: { sola: 'Sola', pistas: 'Con pistas', writeup: 'Siguiendo un writeup' },
  kind: { reto: 'Reto resuelto', avance: 'Avance de estudio' },
  review: { sin_revisar: 'Sin revisar', revisado: 'Revisado', observado: 'Observado' },
  format: { jeopardy: 'Jeopardy', attack_defense: 'Attack-defense', otro: 'Otro', simulacro: 'Simulacro' },
} as const
