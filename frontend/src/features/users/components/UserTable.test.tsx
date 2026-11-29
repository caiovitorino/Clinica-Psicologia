import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { User } from '../types/user'
import { UserTable } from './UserTable'

type UserTableComponentProps = ComponentProps<typeof UserTable>

const activeUser: User = {
  id: 1,
  nome: 'Ana Souza',
  email: 'ana@psicogestao.com',
  perfil_id: 3,
  perfil: 'atendente',
  situacao: 'ativo',
  ultimo_login: '2026-11-28T12:34:00.000Z',
  criado_em: '2026-11-28T12:00:00.000Z',
  atualizado_em: '2026-11-28T12:00:00.000Z',
}

const blockedUser: User = {
  ...activeUser,
  id: 2,
  nome: 'Bruno Lima',
  email: 'bruno@psicogestao.com',
  perfil_id: 2,
  perfil: 'psicologo',
  situacao: 'bloqueado',
  ultimo_login: null,
}

function renderTable(overrides: Partial<UserTableComponentProps> = {}) {
  const props: UserTableComponentProps = {
    users: [activeUser, blockedUser],
    canWrite: true,
    onEdit: vi.fn(),
    onSituationChange: vi.fn(),
    ...overrides,
  }

  return { props, ...render(<UserTable {...props} />) }
}

let confirmSpy: ReturnType<typeof vi.spyOn>

describe('UserTable', () => {
  beforeEach(() => {
    confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
  })

  afterEach(() => {
    confirmSpy.mockRestore()
  })

  it('exibe os dados nas versões desktop e mobile', () => {
    const { container } = renderTable()

    expect(container.querySelector('table')).toBeInTheDocument()
    expect(container.querySelector('ul')).toBeInTheDocument()
    expect(screen.getByText('Usuários cadastrados')).toBeInTheDocument()
    expect(screen.getAllByText('Ana Souza')).toHaveLength(2)
    expect(screen.getAllByText('ana@psicogestao.com')).toHaveLength(2)
    expect(screen.getAllByText('Atendente')).toHaveLength(2)
    expect(screen.getAllByText('28/11/2026 12:34')).toHaveLength(2)
    expect(screen.getAllByText('Ativo')).toHaveLength(2)
    expect(screen.getAllByText('Bloqueado')).toHaveLength(2)
    expect(screen.getAllByText('—')).toHaveLength(2)
  })

  it('notifica edição com o usuário correspondente', async () => {
    const user = userEvent.setup()
    const { props } = renderTable()

    await user.click(screen.getAllByRole('button', { name: /editar ana souza/i })[0])

    expect(props.onEdit).toHaveBeenCalledWith(activeUser)
    expect(props.onEdit).toHaveBeenCalledTimes(1)
  })

  it('notifica inativação, bloqueio e reativação com a situação de destino', async () => {
    const user = userEvent.setup()
    const { props } = renderTable()

    await user.click(screen.getAllByRole('button', { name: /inativar ana souza/i })[0])
    expect(props.onSituationChange).toHaveBeenLastCalledWith(activeUser, 'inativo')

    await user.click(screen.getAllByRole('button', { name: /bloquear ana souza/i })[0])
    expect(props.onSituationChange).toHaveBeenLastCalledWith(activeUser, 'bloqueado')

    await user.click(screen.getAllByRole('button', { name: /reativar bruno lima/i })[0])
    expect(props.onSituationChange).toHaveBeenLastCalledWith(blockedUser, 'ativo')
    expect(props.onSituationChange).toHaveBeenCalledTimes(3)
  })

  it('oculta ações de escrita quando canWrite é falso', () => {
    renderTable({ canWrite: false })

    expect(screen.queryByRole('button', { name: /editar/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /inativar/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /bloquear/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /reativar/i })).not.toBeInTheDocument()
    expect(screen.getAllByText('Ana Souza')).toHaveLength(2)
  })

  it('desabilita somente as ações do usuário pendente', () => {
    renderTable({ isSituationPending: true, pendingUserId: activeUser.id })

    const pendingButtons = screen.getAllByRole('button', {
      name: /inativar ana souza|bloquear ana souza/i,
    })
    expect(pendingButtons).toHaveLength(4)
    pendingButtons.forEach((button) => {
      expect(button).toBeDisabled()
      expect(button).toHaveAttribute('aria-busy', 'true')
    })

    const otherButton = screen.getAllByRole('button', { name: /reativar bruno lima/i })[0]
    expect(otherButton).not.toBeDisabled()
  })

  it('desabilita a edição e expõe estado ocupado nas ações durante outra escrita', async () => {
    const user = userEvent.setup()
    const { props } = renderTable({ isWriteBusy: true })

    const editButtons = screen.getAllByRole('button', { name: /editar ana souza/i })
    editButtons.forEach((button) => {
      expect(button).toBeDisabled()
      expect(button).toHaveAttribute('aria-busy', 'true')
    })

    const situationButtons = screen.getAllByRole('button', { name: /inativar ana souza/i })
    situationButtons.forEach((button) => {
      expect(button).not.toBeDisabled()
      expect(button).toHaveAttribute('aria-busy', 'true')
      expect(button).toHaveAttribute('aria-disabled', 'true')
    })

    await user.click(situationButtons[0])
    expect(props.onSituationChange).toHaveBeenCalledTimes(1)
  })

  it('não oferece detalhe nem exclusão', () => {
    renderTable()

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /excluir/i })).not.toBeInTheDocument()
  })
})
