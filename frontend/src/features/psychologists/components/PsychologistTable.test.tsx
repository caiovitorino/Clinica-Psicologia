import { render, screen, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { describe, expect, it } from 'vitest'
import type { Psychologist } from '../types/psychologist'
import { PsychologistTable } from './PsychologistTable'

type PsychologistTableComponentProps = ComponentProps<typeof PsychologistTable>

function makePsychologist(overrides: Partial<Psychologist> = {}): Psychologist {
  return {
    id: 1,
    usuario_id: 10,
    crp: 'CRP-12345',
    area_atuacao: 'Psicologia Clínica',
    telefone: null,
    minibio: null,
    criado_em: '2026-11-29T12:00:00.000Z',
    atualizado_em: '2026-11-29T12:00:00.000Z',
    usuario: {
      id: 10,
      nome: 'Dra. Carla Dias',
      email: 'carla@psicogestao.com',
      perfil: 'psicologo',
      situacao: 'ativo',
    },
    ...overrides,
  }
}

const psychologists: Psychologist[] = [
  makePsychologist(),
  makePsychologist({
    id: 2,
    usuario_id: 11,
    crp: 'CRP-98765',
    area_atuacao: 'Psicologia Escolar',
    usuario: {
      id: 11,
      nome: 'Dr. Bruno Lima',
      email: 'bruno@psicogestao.com',
      perfil: 'psicologo',
      situacao: 'bloqueado',
    },
  }),
  makePsychologist({
    id: 3,
    usuario_id: 12,
    crp: 'CRP-11111',
    area_atuacao: 'Neuropsicologia',
    usuario: {
      id: 12,
      nome: 'Dra. Ana Souza',
      email: 'ana@psicogestao.com',
      perfil: 'psicologo',
      situacao: 'inativo',
    },
  }),
]

function renderTable(overrides: Partial<PsychologistTableComponentProps> = {}) {
  const props: PsychologistTableComponentProps = { psychologists, ...overrides }
  return { props, ...render(<PsychologistTable {...props} />) }
}

function expectInBothViews(text: string) {
  expect(within(screen.getByRole('table')).getAllByText(text)).toHaveLength(1)
  expect(within(screen.getByRole('list')).getAllByText(text)).toHaveLength(1)
}

describe('PsychologistTable', () => {
  it('exibe nome, e-mail, CRP, área e situação nas versões desktop e mobile', () => {
    const { container } = renderTable()

    expect(screen.getByRole('table', { name: 'Psicólogos cadastrados' })).toBeInTheDocument()
    expect(container.querySelector('ul')).toBeInTheDocument()

    expectInBothViews('Dra. Carla Dias')
    expectInBothViews('carla@psicogestao.com')
    expectInBothViews('CRP-12345')
    expectInBothViews('Psicologia Clínica')
    expectInBothViews('Ativo')
    expectInBothViews('Bloqueado')
    expectInBothViews('Inativo')
  })

  it('mantém a ordem recebida e usa usuario_id como chave implícita da linha', () => {
    renderTable()

    const rows = within(screen.getByRole('table')).getAllByRole('row')
    expect(rows).toHaveLength(psychologists.length + 1)
    expect(within(rows[1]).getByText('Dra. Carla Dias')).toBeInTheDocument()
    expect(within(rows[2]).getByText('Dr. Bruno Lima')).toBeInTheDocument()
    expect(within(rows[3]).getByText('Dra. Ana Souza')).toBeInTheDocument()
  })

  it('não oferece detalhes, edição ou exclusão', () => {
    renderTable()

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /editar/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /excluir/i })).not.toBeInTheDocument()
  })

  it('renderiza lista vazia sem linhas', () => {
    renderTable({ psychologists: [] })

    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(1)
    expect(within(screen.getByRole('list')).queryAllByRole('listitem')).toHaveLength(0)
  })
})
