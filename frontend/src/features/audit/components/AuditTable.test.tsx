import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { AuditLog } from '../types/audit'
import { NO_AUDIT_DETAILS_MESSAGE } from '../utils/auditDetails'
import { AuditTable } from './AuditTable'

const EXPECTED_FIELDS = [
  'Data/hora',
  'Usuário ID',
  'Ação',
  'Entidade',
  'ID da entidade',
  'IP de origem',
] as const

function makeLog(overrides: Partial<AuditLog> = {}): AuditLog {
  return {
    id: 7,
    usuario_id: 1,
    acao: 'LOGIN',
    entidade: 'usuarios',
    entidade_id: 1,
    detalhes: { resultado: 'sucesso' },
    ip_origem: '127.0.0.1',
    criado_em: '2026-11-28T12:00:00.000Z',
    ...overrides,
  }
}

function renderTable(logs: AuditLog[] = [makeLog()]) {
  return render(<AuditTable logs={logs} />)
}

function getTable() {
  return screen.getByRole('table', { name: 'Registros de auditoria' })
}

function getMobileList() {
  return screen.getByRole('list', { name: 'Registros de auditoria' })
}

function getDetailsContainers(id: number) {
  const desktopSummary = within(getTable()).getByLabelText(`Detalhes do registro ${id}`)
  const mobileSummary = within(getMobileList()).getByLabelText(`Detalhes do registro ${id}`)

  return {
    desktopSummary,
    mobileSummary,
    desktop: desktopSummary.closest('details') as HTMLDetailsElement,
    mobile: mobileSummary.closest('details') as HTMLDetailsElement,
  }
}

describe('AuditTable', () => {
  it('expõe o nome acessível da tabela por caption', () => {
    renderTable()

    expect(getTable()).toBeInTheDocument()
    expect(screen.getByText('Registros de auditoria')).toHaveClass('sr-only')
  })

  it('renderiza os seis cabeçalhos na ordem definida', () => {
    renderTable()

    const headers = within(getTable()).getAllByRole('columnheader')
    expect(headers.map((header) => header.textContent)).toEqual([...EXPECTED_FIELDS])
    headers.forEach((header) => expect(header).toHaveAttribute('scope', 'col'))
  })

  it('renderiza o registro nas versões desktop e mobile', () => {
    const { container } = renderTable()

    expect(container.querySelector('table')).toBeInTheDocument()
    expect(container.querySelector('ul')).toBeInTheDocument()
    expect(within(getTable()).getByText('LOGIN')).toBeInTheDocument()
    expect(within(getMobileList()).getByText('LOGIN')).toBeInTheDocument()
  })

  it('formata a data e mantém o ISO original no atributo dateTime', () => {
    renderTable([makeLog({ criado_em: '2026-11-29T23:30:00.000Z' })])

    const times = screen.getAllByText('29/11/2026 23:30')
    expect(times).toHaveLength(2)
    times.forEach((time) => {
      expect(time).toHaveAttribute('dateTime', '2026-11-29T23:30:00.000Z')
    })
    expect(screen.queryByText('2026-11-29T23:30:00.000Z')).not.toBeInTheDocument()
  })

  it('exibe travessão para entidade, ID da entidade e IP nulos', () => {
    renderTable([
      makeLog({ entidade: null, entidade_id: null, ip_origem: null }),
    ])

    expect(within(getTable()).getAllByText('—')).toHaveLength(3)
    expect(within(getMobileList()).getAllByText('—')).toHaveLength(3)
  })

  it('exibe Sistema / não identificado para usuario_id nulo', () => {
    renderTable([makeLog({ usuario_id: null, entidade_id: null })])

    expect(within(getTable()).getByText('Sistema / não identificado')).toBeInTheDocument()
    expect(within(getMobileList()).getByText('Sistema / não identificado')).toBeInTheDocument()
  })

  it('mantém a ordem recebida dos registros nas duas visões', () => {
    const logs = [
      makeLog(),
      makeLog({
        id: 8,
        usuario_id: null,
        acao: 'LOGIN_FALHOU',
        entidade: null,
        entidade_id: null,
        ip_origem: null,
        criado_em: '2026-12-01T01:05:00.000Z',
      }),
    ]
    renderTable(logs)

    const rows = within(getTable()).getAllByRole('row')
    expect(rows).toHaveLength(logs.length + 1)
    expect(within(rows[1]).getByText('LOGIN')).toBeInTheDocument()
    expect(within(rows[2]).getByText('LOGIN_FALHOU')).toBeInTheDocument()

    const items = within(getMobileList()).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(within(items[0]).getByText('LOGIN')).toBeInTheDocument()
    expect(within(items[1]).getByText('LOGIN_FALHOU')).toBeInTheDocument()
  })

  it('não renderiza detalhes proibidos nem dados pessoais presentes em detalhes', () => {
    const { container } = renderTable([
      makeLog({
        acao: 'CRIAR_PACIENTE',
        entidade: 'clientes_pacientes',
        entidade_id: 42,
        detalhes: {
          nome: 'Paciente Sensível',
          telefone: '(71) 99999-0001',
          data_nascimento: '1990-04-12',
          contato_emergencia: 'Contato Confidencial',
          observacoes_administrativas: 'Observação interna',
          resultado: 'sucesso',
        },
      }),
    ])

    expect(screen.queryByText('Paciente Sensível')).not.toBeInTheDocument()
    expect(screen.queryByText('(71) 99999-0001')).not.toBeInTheDocument()
    expect(screen.queryByText('1990-04-12')).not.toBeInTheDocument()
    expect(screen.queryByText('Contato Confidencial')).not.toBeInTheDocument()
    expect(screen.queryByText('Observação interna')).not.toBeInTheDocument()
    expect(screen.queryByText('sucesso')).not.toBeInTheDocument()
    expect(container.innerHTML).not.toContain('Paciente Sensível')
    expect(container.innerHTML).not.toContain('Contato Confidencial')
    expect(container.innerHTML).not.toContain('observacoes_administrativas')
  })

  it('usa lista, termos e descrições semânticos na visão mobile', () => {
    const { container } = renderTable()
    const list = container.querySelector('ul')
    const definitionList = list?.querySelector('dl')

    expect(list).toBeInTheDocument()
    expect(definitionList).toBeInTheDocument()

    const terms = Array.from(definitionList?.querySelectorAll('dt') ?? []).map(
      (term) => term.textContent,
    )
    expect(terms).toEqual([...EXPECTED_FIELDS])
    expect(definitionList?.querySelectorAll('dd')).toHaveLength(EXPECTED_FIELDS.length)
  })

  it('expõe summary acessível e identificável nas duas visões, inicialmente fechado', () => {
    renderTable()

    const { desktop, mobile } = getDetailsContainers(7)

    expect(desktop).toBeInTheDocument()
    expect(mobile).toBeInTheDocument()
    expect(desktop).not.toHaveAttribute('open')
    expect(mobile).not.toHaveAttribute('open')
  })

  it('expande por interação nativa e exibe os campos autorizados nas duas visões', async () => {
    const user = userEvent.setup()
    renderTable()

    const { desktopSummary, mobileSummary, desktop, mobile } = getDetailsContainers(7)
    await user.click(desktopSummary)
    await user.click(mobileSummary)

    expect(desktop).toHaveAttribute('open')
    expect(mobile).toHaveAttribute('open')

    expect(within(desktop).getByText('Resultado')).toBeInTheDocument()
    expect(within(desktop).getByText('sucesso')).toBeInTheDocument()
    expect(within(mobile).getByText('Resultado')).toBeInTheDocument()
    expect(within(mobile).getByText('sucesso')).toBeInTheDocument()
  })

  it('exibe o fallback exato quando não há detalhes consultáveis', () => {
    renderTable([
      makeLog({
        acao: 'CRIAR_PACIENTE',
        entidade: 'clientes_pacientes',
        detalhes: { nome: 'Paciente Sensível' },
      }),
    ])

    expect(within(getTable()).getByText(NO_AUDIT_DETAILS_MESSAGE)).toBeInTheDocument()
    expect(within(getMobileList()).getByText(NO_AUDIT_DETAILS_MESSAGE)).toBeInTheDocument()
  })

  it('não exibe CRP e mostra somente o ID da conta do psicólogo', async () => {
    const user = userEvent.setup()
    const { container } = renderTable([
      makeLog({
        id: 10,
        acao: 'CRIAR_PSICOLOGO',
        entidade: 'psicologos',
        detalhes: { usuario_id: 9, crp: 'CRP-12345' },
      }),
    ])

    const { desktopSummary, mobileSummary, desktop, mobile } = getDetailsContainers(10)
    await user.click(desktopSummary)
    await user.click(mobileSummary)

    expect(within(desktop).getByText('ID da conta do psicólogo')).toBeInTheDocument()
    expect(within(desktop).getByText('9')).toBeInTheDocument()
    expect(within(mobile).getByText('ID da conta do psicólogo')).toBeInTheDocument()
    expect(within(mobile).getByText('9')).toBeInTheDocument()
    expect(screen.queryByText('CRP-12345')).not.toBeInTheDocument()
    expect(container.innerHTML).not.toContain('CRP-12345')
    expect(container.innerHTML).not.toContain('crp')
  })

  it('ação correta com entidade incorreta não exibe detalhes', () => {
    renderTable([
      makeLog({
        id: 11,
        acao: 'LOGIN',
        entidade: 'clientes_pacientes',
        detalhes: { resultado: 'sucesso' },
      }),
    ])

    expect(within(getTable()).getByText(NO_AUDIT_DETAILS_MESSAGE)).toBeInTheDocument()
    expect(within(getMobileList()).getByText(NO_AUDIT_DETAILS_MESSAGE)).toBeInTheDocument()
    expect(screen.queryByText('sucesso')).not.toBeInTheDocument()
  })

  it('entidade correta com ação incorreta não exibe detalhes', () => {
    renderTable([
      makeLog({
        id: 12,
        acao: 'BLOQUEAR_USUARIO',
        entidade: 'usuarios',
        detalhes: { perfil_id: 3 },
      }),
    ])

    expect(within(getTable()).getByText(NO_AUDIT_DETAILS_MESSAGE)).toBeInTheDocument()
    expect(within(getMobileList()).getByText(NO_AUDIT_DETAILS_MESSAGE)).toBeInTheDocument()
    expect(screen.queryByText('ID do perfil')).not.toBeInTheDocument()
  })
})
