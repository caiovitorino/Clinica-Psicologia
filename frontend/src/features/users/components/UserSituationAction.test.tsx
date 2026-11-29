import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { User } from '../types/user'
import { UserSituationAction } from './UserSituationAction'

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 1,
    nome: 'Ana Souza',
    email: 'ana@psicogestao.com',
    perfil_id: 3,
    perfil: 'atendente',
    situacao: 'ativo',
    ultimo_login: '2026-11-28T12:34:00.000Z',
    criado_em: '2026-11-28T12:00:00.000Z',
    atualizado_em: '2026-11-28T12:00:00.000Z',
    ...overrides,
  }
}

let confirmSpy: ReturnType<typeof vi.spyOn>

describe('UserSituationAction', () => {
  beforeEach(() => {
    confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
  })

  afterEach(() => {
    confirmSpy.mockRestore()
  })

  it('inativa usuário ativo após confirmação específica', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()

    render(<UserSituationAction user={makeUser()} targetSituacao="inativo" onConfirm={onConfirm} />)
    await user.click(screen.getByRole('button', { name: /inativar ana souza/i }))

    expect(confirmSpy).toHaveBeenCalledWith(
      'Alterar situação de "Ana Souza"?\n\nO usuário será marcado como inativo. Essa alteração passa a valer no próximo login.',
    )
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('bloqueia usuário ativo após confirmação específica', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()

    render(<UserSituationAction user={makeUser()} targetSituacao="bloqueado" onConfirm={onConfirm} />)
    await user.click(screen.getByRole('button', { name: /bloquear ana souza/i }))

    expect(confirmSpy).toHaveBeenCalledWith(
      'Alterar situação de "Ana Souza"?\n\nO usuário será marcado como bloqueado. Essa alteração passa a valer no próximo login.',
    )
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('reativa usuário bloqueado após confirmação específica', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()

    render(
      <UserSituationAction
        user={makeUser({ situacao: 'bloqueado' })}
        targetSituacao="ativo"
        onConfirm={onConfirm}
      />,
    )
    await user.click(screen.getByRole('button', { name: /reativar ana souza/i }))

    expect(confirmSpy).toHaveBeenCalledWith(
      'Alterar situação de "Ana Souza"?\n\nO usuário será marcado como ativo. Essa alteração passa a valer no próximo login.',
    )
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('não executa a ação quando a confirmação é cancelada', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    confirmSpy.mockReturnValue(false)

    render(<UserSituationAction user={makeUser()} targetSituacao="bloqueado" onConfirm={onConfirm} />)
    await user.click(screen.getByRole('button', { name: /bloquear ana souza/i }))

    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('desabilita a ação e expõe aria-busy durante o processamento', () => {
    render(
      <UserSituationAction
        user={makeUser()}
        targetSituacao="bloqueado"
        isPending
        onConfirm={vi.fn()}
      />,
    )

    const button = screen.getByRole('button', { name: /bloquear ana souza/i })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(button).toHaveTextContent('Bloqueando...')
  })

  it('expõe aria-busy e aria-disabled quando outra operação está em andamento', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()

    render(
      <UserSituationAction
        user={makeUser()}
        targetSituacao="bloqueado"
        isBusy
        onConfirm={onConfirm}
      />,
    )

    const button = screen.getByRole('button', { name: /bloquear ana souza/i })
    expect(button).not.toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(button).toHaveAttribute('aria-disabled', 'true')

    await user.click(button)
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('não renderiza ação redundante quando a situação de destino é igual à atual', () => {
    const onConfirm = vi.fn()

    render(<UserSituationAction user={makeUser()} targetSituacao="ativo" onConfirm={onConfirm} />)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(confirmSpy).not.toHaveBeenCalled()
    expect(onConfirm).not.toHaveBeenCalled()
  })
})
