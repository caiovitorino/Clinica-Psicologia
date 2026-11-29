import { describe, expect, it } from 'vitest'
import type { Patient } from '../../patients/types/patient'
import type { Psychologist } from '../../psychologists/types/psychologist'
import type { User } from '../../users/types/user'
import type { AdminDashboardMetrics } from '../types/dashboard'
import {
  calculateAdminDashboardMetrics,
  calculatePatientMetrics,
  calculatePsychologistMetrics,
  calculatePsychologistPatientMetrics,
  calculateUserMetrics,
} from './dashboardMetrics'

type PsychologistAccountSituation = Psychologist['usuario']['situacao']

function makeUser(
  overrides: Partial<User> & Pick<User, 'id' | 'nome' | 'email'>,
): User {
  return {
    perfil_id: 1,
    perfil: 'administrador',
    situacao: 'ativo',
    ultimo_login: '2026-11-29T10:00:00.000Z',
    criado_em: '2026-11-28T12:00:00.000Z',
    atualizado_em: '2026-11-28T12:00:00.000Z',
    ...overrides,
  }
}

function makePsychologist(
  id: number,
  situacao: PsychologistAccountSituation,
  overrides: Partial<Psychologist> = {},
): Psychologist {
  return {
    id,
    usuario_id: id + 100,
    crp: `CRP-${id}`,
    area_atuacao: 'Clínica geral',
    telefone: null,
    minibio: null,
    criado_em: '2026-11-28T12:00:00.000Z',
    atualizado_em: '2026-11-28T12:00:00.000Z',
    usuario: {
      id: id + 100,
      nome: `Psicólogo ${id}`,
      email: `psicologo${id}@exemplo.com`,
      perfil: 'psicologo',
      situacao,
    },
    ...overrides,
  }
}

function makePatient(
  overrides: Partial<Patient> & Pick<Patient, 'id' | 'nome' | 'data_nascimento'>,
): Patient {
  return {
    email: null,
    telefone: null,
    contato_emergencia: null,
    observacoes_administrativas: null,
    situacao: 'ativo',
    criado_em: '2026-11-28T12:00:00.000Z',
    atualizado_em: '2026-11-28T12:00:00.000Z',
    ...overrides,
  }
}

const usuarios: readonly User[] = [
  makeUser({
    id: 1,
    nome: 'Ana Souza',
    email: 'ana@psicogestao.com',
    perfil: 'administrador',
    situacao: 'ativo',
    ultimo_login: '2026-11-29T10:00:00.000Z',
  }),
  makeUser({
    id: 2,
    nome: 'Bruno Lima',
    email: 'bruno@psicogestao.com',
    perfil: 'psicologo',
    situacao: 'inativo',
    ultimo_login: null,
  }),
  makeUser({
    id: 3,
    nome: 'Carla Mendes',
    email: 'carla@psicogestao.com',
    perfil: 'atendente',
    situacao: 'bloqueado',
    ultimo_login: null,
  }),
  makeUser({
    id: 4,
    nome: 'Diego Rocha',
    email: 'diego@psicogestao.com',
    perfil: 'atendente',
    situacao: 'ativo',
    ultimo_login: '2026-11-29T11:00:00.000Z',
  }),
]

const psicologos: readonly Psychologist[] = [
  makePsychologist(1, 'ativo'),
  makePsychologist(2, 'ativo'),
  makePsychologist(3, 'inativo'),
  makePsychologist(4, 'bloqueado'),
]

const pacientes: readonly Patient[] = [
  makePatient({
    id: 1,
    nome: 'Marina Costa',
    data_nascimento: '1990-01-10T00:00:00.000Z',
    situacao: 'ativo',
  }),
  makePatient({
    id: 2,
    nome: 'Rafael Nunes',
    data_nascimento: '1992-03-15T00:00:00.000Z',
    situacao: 'ativo',
  }),
  makePatient({
    id: 3,
    nome: 'Helena Dias',
    data_nascimento: '1988-07-21T00:00:00.000Z',
    situacao: 'inativo',
  }),
]

describe('calculateUserMetrics', () => {
  it('conta o total de usuários', () => {
    expect(calculateUserMetrics(usuarios).total).toBe(4)
  })

  it('conta usuários por situação', () => {
    const metrics = calculateUserMetrics(usuarios)

    expect(metrics.ativos).toBe(2)
    expect(metrics.inativos).toBe(1)
    expect(metrics.bloqueados).toBe(1)
  })

  it('conta usuários por perfil', () => {
    const metrics = calculateUserMetrics(usuarios)

    expect(metrics.administradores).toBe(1)
    expect(metrics.psicologos).toBe(1)
    expect(metrics.atendentes).toBe(2)
  })

  it('conta usuários que nunca fizeram login usando somente null', () => {
    const comLoginVazio: readonly User[] = [
      makeUser({
        id: 10,
        nome: 'Usuário sem login',
        email: 'sem-login@exemplo.com',
        ultimo_login: null,
      }),
      makeUser({
        id: 11,
        nome: 'Usuário com login vazio',
        email: 'login-vazio@exemplo.com',
        ultimo_login: '',
      }),
    ]

    expect(calculateUserMetrics(comLoginVazio).semUltimoLogin).toBe(1)
  })
})

describe('calculatePsychologistMetrics', () => {
  it('conta o total de registros profissionais', () => {
    expect(calculatePsychologistMetrics(psicologos).total).toBe(4)
  })

  it('conta psicólogos pela situação da conta associada', () => {
    const metrics = calculatePsychologistMetrics(psicologos)

    expect(metrics.contasAtivas).toBe(2)
    expect(metrics.contasInativas).toBe(1)
    expect(metrics.contasBloqueadas).toBe(1)
  })
})

describe('calculatePatientMetrics', () => {
  it('conta o total de pacientes', () => {
    expect(calculatePatientMetrics(pacientes).total).toBe(3)
  })

  it('conta pacientes ativos e inativos', () => {
    const metrics = calculatePatientMetrics(pacientes)

    expect(metrics.ativos).toBe(2)
    expect(metrics.inativos).toBe(1)
  })
})

describe('calculatePsychologistPatientMetrics', () => {
  it('conta pacientes com telefone e e-mail informados', () => {
    const pacientesDoPsicologo: readonly Patient[] = [
      makePatient({
        id: 1,
        nome: 'Paciente com contatos',
        data_nascimento: '1990-01-10T00:00:00.000Z',
        email: 'com-contato@exemplo.com',
        telefone: '(71) 99999-0001',
        situacao: 'ativo',
      }),
      makePatient({
        id: 2,
        nome: 'Paciente sem contatos',
        data_nascimento: '1991-02-11T00:00:00.000Z',
        email: null,
        telefone: null,
        situacao: 'inativo',
      }),
      makePatient({
        id: 3,
        nome: 'Paciente com campos vazios',
        data_nascimento: '1992-03-12T00:00:00.000Z',
        email: '',
        telefone: '   ',
        situacao: 'ativo',
      }),
      makePatient({
        id: 4,
        nome: 'Outro paciente com contatos',
        data_nascimento: '1993-04-13T00:00:00.000Z',
        email: 'outro@exemplo.com',
        telefone: '(71) 88888-0002',
        situacao: 'ativo',
      }),
    ]

    expect(calculatePsychologistPatientMetrics(pacientesDoPsicologo)).toEqual({
      total: 4,
      ativos: 3,
      inativos: 1,
      comTelefone: 2,
      comEmail: 2,
    })
  })
})

describe('arrays vazios', () => {
  it('retorna zero em todos os indicadores', () => {
    expect(calculateUserMetrics([])).toEqual({
      total: 0,
      ativos: 0,
      inativos: 0,
      bloqueados: 0,
      administradores: 0,
      psicologos: 0,
      atendentes: 0,
      semUltimoLogin: 0,
    })

    expect(calculatePsychologistMetrics([])).toEqual({
      total: 0,
      contasAtivas: 0,
      contasInativas: 0,
      contasBloqueadas: 0,
    })

    expect(calculatePatientMetrics([])).toEqual({
      total: 0,
      ativos: 0,
      inativos: 0,
    })

    expect(calculatePsychologistPatientMetrics([])).toEqual({
      total: 0,
      ativos: 0,
      inativos: 0,
      comTelefone: 0,
      comEmail: 0,
    })
  })
})

describe('calculateAdminDashboardMetrics', () => {
  it('combina os indicadores administrativos sem misturar os domínios', () => {
    const resultado: AdminDashboardMetrics = calculateAdminDashboardMetrics(
      usuarios,
      psicologos,
      pacientes,
    )

    expect(resultado).toEqual({
      usuarios: calculateUserMetrics(usuarios),
      psicologos: calculatePsychologistMetrics(psicologos),
      pacientes: calculatePatientMetrics(pacientes),
    })
  })

  it('não modifica os arrays recebidos', () => {
    const antes = JSON.stringify({ usuarios, psicologos, pacientes })

    calculateAdminDashboardMetrics(usuarios, psicologos, pacientes)
    calculatePsychologistPatientMetrics(pacientes)

    expect(JSON.stringify({ usuarios, psicologos, pacientes })).toBe(antes)
  })
})
