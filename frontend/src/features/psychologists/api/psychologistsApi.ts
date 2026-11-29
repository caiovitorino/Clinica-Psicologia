import { apiClient } from '../../../shared/api/client'
import {
  psychologistCreateSchema,
  psychologistListSchema,
  psychologistSchema,
} from '../schemas/psychologistSchema'
import type { Psychologist, PsychologistCreateInput } from '../types/psychologist'

function parsePsychologist(data: unknown): Psychologist {
  const parsed = psychologistSchema.safeParse(data)
  if (!parsed.success) {
    throw new Error('Resposta de psicólogo inválida', { cause: parsed.error })
  }
  return parsed.data
}

function parsePsychologistList(data: unknown): Psychologist[] {
  const parsed = psychologistListSchema.safeParse(data)
  if (!parsed.success) {
    throw new Error('Resposta de listagem de psicólogos inválida', { cause: parsed.error })
  }
  return parsed.data
}

export async function listPsychologists(): Promise<Psychologist[]> {
  const { data } = await apiClient.get<unknown>('/psychologists')
  return parsePsychologistList(data)
}

export async function createPsychologist(input: PsychologistCreateInput): Promise<Psychologist> {
  const parsed = psychologistCreateSchema.safeParse(input)
  if (!parsed.success) {
    throw new Error('Dados de psicólogo inválidos', { cause: parsed.error })
  }

  const body: PsychologistCreateInput = {
    usuario_id: parsed.data.usuario_id,
    crp: parsed.data.crp,
    area_atuacao: parsed.data.area_atuacao,
  }

  const { data } = await apiClient.post<unknown>('/psychologists', body)
  return parsePsychologist(data)
}
