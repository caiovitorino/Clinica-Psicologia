import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '../../../shared/api/client'
import type { AuditFilters, AuditLog } from '../types/audit'
import { NO_AUDIT_DETAILS_MESSAGE } from '../utils/auditDetails'
import { AuditPage } from './AuditPage'

const auditHook = vi.hoisted(() => ({
  useAuditLogs: vi.fn(),
}))

vi.mock('../hooks/useAuditLogs', () => ({
  useAuditLogs: auditHook.useAuditLogs,
}))

const INITIAL_FILTERS: AuditFilters = { limit: 20, offset: 0 }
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

const logs: AuditLog[] = [makeLog()]

function mockSuccess(data: AuditLog[] = logs, refetch = vi.fn()) {
  auditHook.useAuditLogs.mockReturnValue({
    data,
    error: null,
    isPending: false,
    isError: false,
    isFetching: false,
    refetch,
  })
  return refetch
}

function mockPending() {
  auditHook.useAuditLogs.mockReturnValue({
    data: undefined,
    error: null,
    isPending: true,
    isError: false,
    isFetching: true,
    refetch: vi.fn(),
  })
}

function mockError(error: unknown = new Error('falha'), refetch = vi.fn()) {
  auditHook.useAuditLogs.mockReturnValue({
    data: undefined,
    error,
    isPending: false,
    isError: true,
    isFetching: false,
    refetch,
  })
  return refetch
}

function mockFetching(data: AuditLog[] = logs) {
  auditHook.useAuditLogs.mockReturnValue({
    data,
    error: null,
    isPending: false,
    isError: false,
    isFetching: true,
    refetch: vi.fn(),
  })
}

function makeFullPage(): AuditLog[] {
  return Array.from({ length: 20 }, (_, index) => makeLog({ id: index + 1 }))
}

function getPagination() {
  return screen.getByRole('navigation', { name: 'Paginação de auditoria' })
}

function getForm() {
  return screen.getByRole('form', { name: 'Filtros de auditoria' })
}

function getTable() {
  return screen.getByRole('table', { name: 'Registros de auditoria' })
}

function getMobileList() {
  return screen.getByRole('list', { name: 'Registros de auditoria' })
}

function fillFilters() {
  fireEvent.change(screen.getByLabelText('Usuário ID'), { target: { value: '12' } })
  fireEvent.change(screen.getByLabelText('Ação'), { target: { value: 'LOGIN' } })
  fireEvent.change(screen.getByLabelText('Entidade'), { target: { value: 'usuarios' } })
  fireEvent.change(screen.getByLabelText('Data inicial'), {
    target: { value: '2026-11-28T08:30' },
  })
  fireEvent.change(screen.getByLabelText('Data final'), {
    target: { value: '2026-11-29T18:45' },
  })
}

let getSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  auditHook.useAuditLogs.mockReset()
  getSpy = vi.spyOn(apiClient, 'get')
  mockSuccess()
})

afterEach(() => {
  getSpy.mockRestore()
})

describe('AuditPage', () => {
  it('renderiza título e descrição', () => {
    render(<AuditPage />)

    expect(screen.getByRole('heading', { level: 2, name: 'Auditoria' })).toBeInTheDocument()
    expect(
      screen.getByText('Histórico das ações realizadas no sistema.'),
    ).toBeInTheDocument()
  })

  it('exibe carregamento acessível enquanto a consulta está pendente', () => {
    mockPending()

    render(<AuditPage />)

    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(status).toHaveTextContent('Carregando registros de auditoria...')
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: 'Paginação de auditoria' }),
    ).not.toBeInTheDocument()
  })

  it('exibe mensagem amigável de erro sem detalhes técnicos', () => {
    mockError({ message: 'stack interno', response: { status: 500 } })

    render(<AuditPage />)

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível carregar os registros de auditoria.',
    )
    expect(screen.queryByText('stack interno')).not.toBeInTheDocument()
    expect(screen.queryByText('500')).not.toBeInTheDocument()
  })

  it('chama refetch do hook ao clicar em Tentar novamente', async () => {
    const user = userEvent.setup()
    const refetch = mockError(new Error('falha'))

    render(<AuditPage />)
    await user.click(screen.getByRole('button', { name: /tentar novamente/i }))

    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('exibe estado vazio sem tabela quando a consulta retorna lista vazia', () => {
    mockSuccess([])

    render(<AuditPage />)

    expect(screen.getByText('Nenhum registro de auditoria encontrado.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('renderiza os registros em tabela semântica com os campos permitidos', () => {
    render(<AuditPage />)

    const table = getTable()
    const list = getMobileList()

    const headers = within(table).getAllByRole('columnheader')
    expect(headers.map((header) => header.textContent)).toEqual([...EXPECTED_FIELDS])
    const mobileFields = list.querySelector('dl')
    expect(
      Array.from(mobileFields?.querySelectorAll('dt') ?? []).map((term) => term.textContent),
    ).toEqual([...EXPECTED_FIELDS])

    expect(within(table).getByText('28/11/2026 12:00')).toBeInTheDocument()
    expect(within(list).getByText('28/11/2026 12:00')).toBeInTheDocument()
    expect(within(table).getAllByText('1')).toHaveLength(2)
    expect(within(list).getAllByText('1')).toHaveLength(2)
    expect(within(table).getByText('LOGIN')).toBeInTheDocument()
    expect(within(table).getByText('usuarios')).toBeInTheDocument()
    expect(within(table).getByText('127.0.0.1')).toBeInTheDocument()

    const times = screen.getAllByText('28/11/2026 12:00')
    expect(times).toHaveLength(2)
    times.forEach((time) => {
      expect(time).toHaveAttribute('dateTime', '2026-11-28T12:00:00.000Z')
    })

    expect(within(table).getByText('Resultado')).toBeInTheDocument()
    expect(within(table).getByText('sucesso')).toBeInTheDocument()
    expect(within(list).getByText('Resultado')).toBeInTheDocument()
    expect(within(list).getByText('sucesso')).toBeInTheDocument()
  })

  it('exibe — para entidade, ID da entidade e IP nulos', () => {
    mockSuccess([
      makeLog({
        id: 8,
        usuario_id: 1,
        acao: 'LOGIN_FALHOU',
        entidade: null,
        entidade_id: null,
        ip_origem: null,
      }),
    ])

    render(<AuditPage />)

    expect(within(getTable()).getAllByText('—')).toHaveLength(3)
    expect(within(getMobileList()).getAllByText('—')).toHaveLength(3)
  })

  it('exibe Sistema / não identificado para usuario_id nulo', () => {
    mockSuccess([makeLog({ id: 9, usuario_id: null, entidade_id: null })])

    render(<AuditPage />)

    const table = getTable()
    const list = getMobileList()
    expect(within(table).getByText('Sistema / não identificado')).toBeInTheDocument()
    expect(within(list).getByText('Sistema / não identificado')).toBeInTheDocument()
    expect(within(table).queryByText('1')).not.toBeInTheDocument()
    expect(within(list).queryByText('1')).not.toBeInTheDocument()
  })

  it('não renderiza detalhes sensíveis', () => {
    mockSuccess([
      makeLog({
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

    const { container } = render(<AuditPage />)

    expect(screen.queryByText('Paciente Sensível')).not.toBeInTheDocument()
    expect(screen.queryByText('(71) 99999-0001')).not.toBeInTheDocument()
    expect(screen.queryByText('1990-04-12')).not.toBeInTheDocument()
    expect(screen.queryByText('Contato Confidencial')).not.toBeInTheDocument()
    expect(screen.queryByText('Observação interna')).not.toBeInTheDocument()
    expect(container.innerHTML).not.toContain('Paciente Sensível')
    expect(container.innerHTML).not.toContain('Contato Confidencial')
    expect(within(getTable()).queryByText('observacoes_administrativas')).not.toBeInTheDocument()
    expect(within(getTable()).queryByText(NO_AUDIT_DETAILS_MESSAGE)).not.toBeInTheDocument()
    expect(within(getTable()).getByText('Resultado')).toBeInTheDocument()
  })

  it('inicia a consulta com limit 20 e offset 0', () => {
    render(<AuditPage />)

    expect(auditHook.useAuditLogs).toHaveBeenCalledWith(INITIAL_FILTERS)
  })

  it('não realiza chamada HTTP diretamente', () => {
    render(<AuditPage />)

    expect(getSpy).not.toHaveBeenCalled()
  })

  it('aplica os filtros e atualiza os parâmetros da consulta', async () => {
    const user = userEvent.setup()

    render(<AuditPage />)
    fillFilters()
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))

    expect(auditHook.useAuditLogs).toHaveBeenLastCalledWith({
      usuario_id: 12,
      acao: 'LOGIN',
      entidade: 'usuarios',
      de: '2026-11-28T08:30:00',
      ate: '2026-11-29T18:45:00',
      limit: 20,
      offset: 0,
    })
    expect(getSpy).not.toHaveBeenCalled()
  })

  it('não consulta novamente ao apenas alterar um campo', () => {
    render(<AuditPage />)

    expect(auditHook.useAuditLogs).toHaveBeenCalledTimes(1)
    fireEvent.change(screen.getByLabelText('Ação'), { target: { value: 'LOGIN' } })
    fireEvent.change(screen.getByLabelText('Data inicial'), {
      target: { value: '2026-11-28T08:30' },
    })

    expect(auditHook.useAuditLogs).toHaveBeenCalledTimes(1)
    expect(auditHook.useAuditLogs).toHaveBeenLastCalledWith(INITIAL_FILTERS)
  })

  it('reinicia offset em zero ao aplicar filtros', async () => {
    const user = userEvent.setup()

    render(<AuditPage />)
    fillFilters()
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))

    const calls = auditHook.useAuditLogs.mock.calls.map(([filters]) => filters)
    expect(calls[calls.length - 1]).toMatchObject({ offset: 0 })
    expect(calls.every((filters: AuditFilters) => filters.offset === 0)).toBe(true)
  })

  it('restaura a consulta inicial ao limpar os filtros', async () => {
    const user = userEvent.setup()

    render(<AuditPage />)
    fillFilters()
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))
    expect(auditHook.useAuditLogs).toHaveBeenLastCalledWith(
      expect.objectContaining({ acao: 'LOGIN', limit: 20, offset: 0 }),
    )

    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }))

    expect(auditHook.useAuditLogs).toHaveBeenLastCalledWith(INITIAL_FILTERS)
    expect(getSpy).not.toHaveBeenCalled()
  })

  it('mantém o formulário e a tabela presentes apenas no estado de sucesso', () => {
    const { rerender } = render(<AuditPage />)
    expect(getForm()).toBeInTheDocument()
    expect(getTable()).toBeInTheDocument()
    expect(getMobileList()).toBeInTheDocument()

    mockPending()
    rerender(<AuditPage />)
    expect(getForm()).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Carregando registros de auditoria...',
    )
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()

    mockError()
    rerender(<AuditPage />)
    expect(getForm()).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível carregar os registros de auditoria.',
    )
    expect(screen.queryByRole('table')).not.toBeInTheDocument()

    mockSuccess([])
    rerender(<AuditPage />)
    expect(getForm()).toBeInTheDocument()
    expect(screen.getByText('Nenhum registro de auditoria encontrado.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()

    mockSuccess(logs)
    rerender(<AuditPage />)
    expect(getForm()).toBeInTheDocument()
    expect(getTable()).toBeInTheDocument()
    expect(getMobileList()).toBeInTheDocument()
  })

  it('exibe somente o ID da conta do psicólogo e bloqueia CRP', () => {
    mockSuccess([
      makeLog({
        id: 10,
        acao: 'CRIAR_PSICOLOGO',
        entidade: 'psicologos',
        detalhes: { usuario_id: 9, crp: 'CRP-12345' },
      }),
    ])

    const { container } = render(<AuditPage />)

    expect(within(getTable()).getByText('ID da conta do psicólogo')).toBeInTheDocument()
    expect(within(getTable()).getByText('9')).toBeInTheDocument()
    expect(within(getMobileList()).getByText('ID da conta do psicólogo')).toBeInTheDocument()
    expect(screen.queryByText('CRP-12345')).not.toBeInTheDocument()
    expect(container.innerHTML).not.toContain('CRP-12345')
    expect(container.innerHTML).not.toContain('crp')
  })

  it('exibe fallback para LOGIN_FALHOU sem revelar motivo', () => {
    mockSuccess([
      makeLog({
        acao: 'LOGIN_FALHOU',
        detalhes: { motivo: 'usuario_inexistente' },
      }),
    ])

    render(<AuditPage />)

    expect(within(getTable()).getByText(NO_AUDIT_DETAILS_MESSAGE)).toBeInTheDocument()
    expect(within(getMobileList()).getByText(NO_AUDIT_DETAILS_MESSAGE)).toBeInTheDocument()
    expect(screen.queryByText('usuario_inexistente')).not.toBeInTheDocument()
    expect(screen.queryByText('Motivo')).not.toBeInTheDocument()
  })

  it('inicia na primeira página com offset zero e Anterior desabilitado', () => {
    render(<AuditPage />)

    expect(auditHook.useAuditLogs).toHaveBeenCalledWith(INITIAL_FILTERS)
    expect(within(getPagination()).getByText('Página 1')).toBeInTheDocument()
    expect(within(getPagination()).getByRole('button', { name: 'Anterior' })).toBeDisabled()
  })

  it('habilita Próxima quando a página retorna 20 registros', () => {
    mockSuccess(makeFullPage())

    render(<AuditPage />)

    expect(within(getPagination()).getByRole('button', { name: 'Próxima' })).toBeEnabled()
  })

  it('desabilita Próxima quando a página retorna menos de 20 registros', () => {
    mockSuccess(makeFullPage().slice(0, 19))

    render(<AuditPage />)

    expect(within(getPagination()).getByRole('button', { name: 'Próxima' })).toBeDisabled()
  })

  it('aplica a heurística data.length === limit sem inventar total de páginas', () => {
    mockSuccess(makeFullPage())

    render(<AuditPage />)

    const pagination = getPagination()
    expect(within(pagination).getByRole('button', { name: 'Próxima' })).toBeEnabled()
    expect(within(pagination).getByText('Página 1')).toBeInTheDocument()
    expect(screen.queryByText(/de \d+ páginas/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/total de registros/i)).not.toBeInTheDocument()
  })

  it('posiciona os controles de paginação abaixo da tabela', () => {
    render(<AuditPage />)

    const tabela = getTable()
    const paginacao = getPagination()
    expect(tabela.compareDocumentPosition(paginacao) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('não apresenta dados da página anterior como se fossem da página atual', async () => {
    const user = userEvent.setup()
    const primeiraPagina = makeFullPage()
    auditHook.useAuditLogs.mockImplementation((filters: AuditFilters) => {
      if ((filters?.offset ?? 0) === 0) {
        return {
          data: primeiraPagina,
          error: null,
          isPending: false,
          isError: false,
          isFetching: false,
          refetch: vi.fn(),
        }
      }
      return {
        data: undefined,
        error: null,
        isPending: true,
        isError: false,
        isFetching: true,
        refetch: vi.fn(),
      }
    })

    render(<AuditPage />)
    expect(getTable()).toBeInTheDocument()

    await user.click(within(getPagination()).getByRole('button', { name: 'Próxima' }))

    expect(auditHook.useAuditLogs).toHaveBeenLastCalledWith({ limit: 20, offset: 20 })
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Registros de auditoria' })).not.toBeInTheDocument()
    expect(screen.getByText('Carregando registros de auditoria...')).toBeInTheDocument()
  })

  it('gera consultas com offsets distintos durante a navegação', async () => {
    const user = userEvent.setup()
    mockSuccess(makeFullPage())

    render(<AuditPage />)
    await user.click(within(getPagination()).getByRole('button', { name: 'Próxima' }))
    await user.click(within(getPagination()).getByRole('button', { name: 'Anterior' }))

    const offsets = auditHook.useAuditLogs.mock.calls.map((call: unknown[]) => {
      const filters = call[0] as AuditFilters | undefined
      return filters?.offset ?? 0
    })
    expect(offsets).toEqual([0, 20, 0])
  })

  it('avança o offset em 20 e atualiza o indicador para a página 2', async () => {
    const user = userEvent.setup()
    mockSuccess(makeFullPage())

    render(<AuditPage />)
    await user.click(within(getPagination()).getByRole('button', { name: 'Próxima' }))

    expect(auditHook.useAuditLogs).toHaveBeenLastCalledWith({ limit: 20, offset: 20 })
    expect(within(getPagination()).getByText('Página 2')).toBeInTheDocument()
    expect(within(getPagination()).getByRole('button', { name: 'Anterior' })).toBeEnabled()
  })

  it('retorna o offset para zero ao voltar da página 2', async () => {
    const user = userEvent.setup()
    mockSuccess(makeFullPage())

    render(<AuditPage />)
    await user.click(within(getPagination()).getByRole('button', { name: 'Próxima' }))
    await user.click(within(getPagination()).getByRole('button', { name: 'Anterior' }))

    expect(auditHook.useAuditLogs).toHaveBeenLastCalledWith(INITIAL_FILTERS)
    expect(within(getPagination()).getByText('Página 1')).toBeInTheDocument()
    expect(within(getPagination()).getByRole('button', { name: 'Anterior' })).toBeDisabled()
  })

  it('não permite offset negativo ao tentar voltar na primeira página', () => {
    render(<AuditPage />)

    fireEvent.click(within(getPagination()).getByRole('button', { name: 'Anterior' }))

    expect(auditHook.useAuditLogs).toHaveBeenCalledTimes(1)
    expect(auditHook.useAuditLogs).toHaveBeenLastCalledWith(INITIAL_FILTERS)
  })

  it('incrementa o offset em 20 a cada avanço após a consulta anterior concluir', async () => {
    const user = userEvent.setup()
    const pagina = makeFullPage()
    let primeiraConsultaConcluida = false
    auditHook.useAuditLogs.mockImplementation((filters: AuditFilters) => ({
      data: pagina,
      error: null,
      isPending: false,
      isError: false,
      isFetching: (filters?.offset ?? 0) > 0 && !primeiraConsultaConcluida,
      refetch: vi.fn(),
    }))

    const { rerender } = render(<AuditPage />)
    await user.click(within(getPagination()).getByRole('button', { name: 'Próxima' }))

    expect(auditHook.useAuditLogs).toHaveBeenLastCalledWith({ limit: 20, offset: 20 })
    expect(within(getPagination()).getByText('Página 2')).toBeInTheDocument()
    expect(within(getPagination()).getByRole('button', { name: 'Próxima' })).toBeDisabled()

    // Conclusão da consulta da página 2: a navegação volta a ficar disponível.
    primeiraConsultaConcluida = true
    rerender(<AuditPage />)
    expect(within(getPagination()).getByRole('button', { name: 'Próxima' })).toBeEnabled()

    await user.click(within(getPagination()).getByRole('button', { name: 'Próxima' }))

    expect(auditHook.useAuditLogs).toHaveBeenLastCalledWith({ limit: 20, offset: 40 })
    expect(within(getPagination()).getByText('Página 3')).toBeInTheDocument()
  })

  it('preserva usuario_id, acao, entidade, de e ate ao navegar', async () => {
    const user = userEvent.setup()
    mockSuccess(makeFullPage())

    render(<AuditPage />)
    fillFilters()
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))
    await user.click(within(getPagination()).getByRole('button', { name: 'Próxima' }))

    expect(auditHook.useAuditLogs).toHaveBeenLastCalledWith({
      usuario_id: 12,
      acao: 'LOGIN',
      entidade: 'usuarios',
      de: '2026-11-28T08:30:00',
      ate: '2026-11-29T18:45:00',
      limit: 20,
      offset: 20,
    })
    expect(getSpy).not.toHaveBeenCalled()
  })

  it('reinicia o offset ao aplicar novos filtros depois de navegar', async () => {
    const user = userEvent.setup()
    mockSuccess(makeFullPage())

    render(<AuditPage />)
    await user.click(within(getPagination()).getByRole('button', { name: 'Próxima' }))
    expect(auditHook.useAuditLogs).toHaveBeenLastCalledWith({ limit: 20, offset: 20 })

    fillFilters()
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))

    expect(auditHook.useAuditLogs).toHaveBeenLastCalledWith({
      usuario_id: 12,
      acao: 'LOGIN',
      entidade: 'usuarios',
      de: '2026-11-28T08:30:00',
      ate: '2026-11-29T18:45:00',
      limit: 20,
      offset: 0,
    })
  })

  it('restaura os filtros iniciais e o offset zero ao limpar após navegar', async () => {
    const user = userEvent.setup()
    mockSuccess(makeFullPage())

    render(<AuditPage />)
    fillFilters()
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))
    await user.click(within(getPagination()).getByRole('button', { name: 'Próxima' }))
    expect(auditHook.useAuditLogs).toHaveBeenLastCalledWith(
      expect.objectContaining({ acao: 'LOGIN', offset: 20 }),
    )

    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }))

    expect(auditHook.useAuditLogs).toHaveBeenLastCalledWith(INITIAL_FILTERS)
    expect(within(getPagination()).getByText('Página 1')).toBeInTheDocument()
    expect(getSpy).not.toHaveBeenCalled()
  })

  it('usa apenas o hook existente, sem consulta HTTP direta, ao navegar', async () => {
    const user = userEvent.setup()
    mockSuccess(makeFullPage())

    render(<AuditPage />)
    const chamadasAntes = auditHook.useAuditLogs.mock.calls.length
    await user.click(within(getPagination()).getByRole('button', { name: 'Próxima' }))

    expect(auditHook.useAuditLogs).toHaveBeenCalledTimes(chamadasAntes + 1)
    expect(getSpy).not.toHaveBeenCalled()
  })

  it('mantém a tabela e informa a atualização durante isFetching', async () => {
    const user = userEvent.setup()
    mockSuccess(makeFullPage())

    const { rerender } = render(<AuditPage />)
    await user.click(within(getPagination()).getByRole('button', { name: 'Próxima' }))

    mockFetching(makeFullPage())
    rerender(<AuditPage />)

    expect(getTable()).toBeInTheDocument()
    expect(getMobileList()).toBeInTheDocument()
    expect(screen.getByText('Atualizando registros de auditoria...')).toBeInTheDocument()
    expect(within(getPagination()).getByText('Página 2')).toBeInTheDocument()
    expect(within(getPagination()).getByRole('button', { name: 'Anterior' })).toBeDisabled()
    expect(within(getPagination()).getByRole('button', { name: 'Próxima' })).toBeDisabled()
  })

  it('não altera o offset nem consulta novamente ao tentar navegar durante isFetching', async () => {
    const user = userEvent.setup()
    mockSuccess(makeFullPage())

    const { rerender } = render(<AuditPage />)
    await user.click(within(getPagination()).getByRole('button', { name: 'Próxima' }))

    mockFetching(makeFullPage())
    rerender(<AuditPage />)
    const chamadasAntes = auditHook.useAuditLogs.mock.calls.length

    await user.click(within(getPagination()).getByRole('button', { name: 'Próxima' }))
    await user.click(within(getPagination()).getByRole('button', { name: 'Anterior' }))

    expect(auditHook.useAuditLogs).toHaveBeenCalledTimes(chamadasAntes)
    expect(auditHook.useAuditLogs).toHaveBeenLastCalledWith({ limit: 20, offset: 20 })
    expect(within(getPagination()).getByText('Página 2')).toBeInTheDocument()
    expect(getSpy).not.toHaveBeenCalled()
  })

  it('não substitui a tabela quando isPending coincide com dados disponíveis', () => {
    auditHook.useAuditLogs.mockReturnValue({
      data: logs,
      error: null,
      isPending: true,
      isError: false,
      isFetching: true,
      refetch: vi.fn(),
    })

    render(<AuditPage />)

    expect(getTable()).toBeInTheDocument()
    expect(screen.queryByText('Carregando registros de auditoria...')).not.toBeInTheDocument()
  })

  it('não exibe paginação nos estados de carregamento, erro e vazio', () => {
    const { rerender } = render(<AuditPage />)
    expect(getPagination()).toBeInTheDocument()

    mockPending()
    rerender(<AuditPage />)
    expect(screen.queryByRole('navigation', { name: 'Paginação de auditoria' })).not.toBeInTheDocument()

    mockError()
    rerender(<AuditPage />)
    expect(screen.queryByRole('navigation', { name: 'Paginação de auditoria' })).not.toBeInTheDocument()

    mockSuccess([])
    rerender(<AuditPage />)
    expect(screen.queryByRole('navigation', { name: 'Paginação de auditoria' })).not.toBeInTheDocument()
  })

  it('continua protegendo detalhes brutos após navegar', async () => {
    const user = userEvent.setup()
    const pagina = makeFullPage()
    pagina[0] = makeLog({
      id: 1,
      detalhes: {
        nome: 'Paciente Sensível',
        crp: 'CRP-12345',
        telefone: '(71) 99999-0001',
        observacoes_administrativas: 'Observação interna',
        resultado: 'sucesso',
      },
    })
    mockSuccess(pagina)

    const { container } = render(<AuditPage />)
    await user.click(within(getPagination()).getByRole('button', { name: 'Próxima' }))

    expect(within(getPagination()).getByText('Página 2')).toBeInTheDocument()
    expect(screen.queryByText('Paciente Sensível')).not.toBeInTheDocument()
    expect(screen.queryByText('CRP-12345')).not.toBeInTheDocument()
    expect(screen.queryByText('(71) 99999-0001')).not.toBeInTheDocument()
    expect(screen.queryByText('Observação interna')).not.toBeInTheDocument()
    expect(container.innerHTML).not.toContain('observacoes_administrativas')
    expect(container.innerHTML).not.toContain('crp')
  })
})
