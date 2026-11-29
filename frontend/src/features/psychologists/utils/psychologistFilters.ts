import type { Psychologist } from '../types/psychologist'

function normalizeSearch(value: string): string {
  return value.trim().toLowerCase()
}

function searchableText(psychologist: Psychologist): string {
  return [
    psychologist.usuario.nome,
    psychologist.usuario.email,
    psychologist.crp,
    psychologist.area_atuacao,
  ]
    .filter((value): value is string => typeof value === 'string' && value.length > 0)
    .join(' ')
    .toLowerCase()
}

export function filterPsychologists(
  psychologists: readonly Psychologist[],
  search: string,
): Psychologist[] {
  const term = normalizeSearch(search)
  if (!term) return [...psychologists]

  return psychologists.filter((psychologist) => searchableText(psychologist).includes(term))
}
