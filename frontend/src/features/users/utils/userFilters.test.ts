import { describe, expect, it } from 'vitest'
import type { User } from '../types/user'
import { filterUsers, USER_PROFILE_FILTERS, USER_SITUATION_FILTERS } from './userFilters'

function makeUser(overrides: Partial<User> & Pick<User, 'id' | 'nome' | 'email'>): User {
  return {
    perfil_id: 1,
    perfil: 'administrador',
    situacao: 'ativo',
    ultimo_login: null,
    criado_em: '2026-11-28T12:00:00.000Z',
    atualizado_em: '2026-11-28T12:00:00.000Z',
    ...overrides,
  }
}

const users: readonly User[] = [
  makeUser({
    id: 1,
    nome: 'Ana Souza',
    email: 'ana@psicogestao.com',
    perfil: 'administrador',
    situacao: 'ativo',
  }),
  makeUser({
    id: 2,
    nome: 'Bruno Lima',
    email: 'bruno@psicogestao.com',
    perfil: 'atendente',
    situacao: 'bloqueado',
  }),
  makeUser({
    id: 3,
    nome: 'Carla Mendes',
    email: 'carla@psicogestao.com',
    perfil: 'psicologo',
    situacao: 'inativo',
  }),
]

function ids(result: readonly User[]): number[] {
  return result.map((user) => user.id)
}

describe('USER_PROFILE_FILTERS', () => {
  it('inclui todos os perfis com os rótulos compartilhados', () => {
    expect(USER_PROFILE_FILTERS).toEqual([
      { value: 'todos', label: 'Todos' },
      { value: 'administrador', label: 'Administrador' },
      { value: 'psicologo', label: 'Psicólogo' },
      { value: 'atendente', label: 'Atendente' },
    ])
  })
})

describe('USER_SITUATION_FILTERS', () => {
  it('inclui todas as situações, inclusive bloqueado', () => {
    expect(USER_SITUATION_FILTERS).toEqual([
      { value: 'todos', label: 'Todos' },
      { value: 'ativo', label: 'Ativo' },
      { value: 'inativo', label: 'Inativo' },
      { value: 'bloqueado', label: 'Bloqueado' },
    ])
  })
})

describe('filterUsers', () => {
  it('retorna todos os usuários com busca e filtros vazios', () => {
    const result = filterUsers(users, '', 'todos', 'todos')

    expect(ids(result)).toEqual([1, 2, 3])
    expect(result).not.toBe(users)
  })

  it('busca por nome', () => {
    expect(ids(filterUsers(users, 'bruno', 'todos', 'todos'))).toEqual([2])
  })

  it('busca por e-mail', () => {
    expect(ids(filterUsers(users, 'carla@psicogestao.com', 'todos', 'todos'))).toEqual([3])
  })

  it('ignora maiúsculas e espaços nas bordas da busca', () => {
    expect(ids(filterUsers(users, '  ANA SOUZA  ', 'todos', 'todos'))).toEqual([1])
    expect(ids(filterUsers(users, '  Ana@Psicogestao.COM ', 'todos', 'todos'))).toEqual([1])
  })

  it('filtra por perfil', () => {
    expect(ids(filterUsers(users, '', 'atendente', 'todos'))).toEqual([2])
  })

  it('filtra por situação', () => {
    expect(ids(filterUsers(users, '', 'todos', 'inativo'))).toEqual([3])
  })

  it('filtra usuários bloqueados', () => {
    expect(ids(filterUsers(users, '', 'todos', 'bloqueado'))).toEqual([2])
  })

  it('combina busca, perfil e situação', () => {
    expect(ids(filterUsers(users, 'bruno', 'atendente', 'bloqueado'))).toEqual([2])
    expect(ids(filterUsers(users, 'bruno', 'administrador', 'bloqueado'))).toEqual([])
  })

  it('retorna lista vazia quando nada corresponde', () => {
    expect(filterUsers(users, 'inexistente', 'todos', 'todos')).toEqual([])
  })

  it('não muta o array de entrada', () => {
    const original = users.map((user) => ({ ...user }))

    filterUsers(users, 'ana', 'administrador', 'ativo')

    expect(users).toEqual(original)
  })
})
