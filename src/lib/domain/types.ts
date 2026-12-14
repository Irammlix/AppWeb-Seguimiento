import type { Category, Difficulty, Format, Help, Kind, Platform } from './constants'

/** Columnas de `records` que usan los cálculos. */
export type RecordRow = {
  id: string; author_id: string; kind: Kind; platform: Platform; name: string; category: Category
  difficulty: Difficulty | null; help: Help | null; done_on: string; ctf_id: string | null
}

/** Columnas de `ctfs` más los ids de `ctf_participants`. */
export type CtfRow = {
  id: string; format: Format; starts_on: string; ends_on: string
  place: number | null; total_teams: number | null; planned_challenges: number | null; participant_ids: string[]
}
