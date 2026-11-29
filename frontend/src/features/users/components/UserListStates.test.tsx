import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  UserEmptyState,
  UserErrorState,
  UserLoadingState,
  UserNoResultsState,
} from './UserListStates'

describe('UserLoadingState', () => {
  it('exibe status acessível de carregamento', () => {
    render(<UserLoadingState />)

    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(status).toHaveTextContent('Carregando usuários...')
  })
})

describe('UserErrorState', () => {
  it('exibe mensagem amigável e permite tentar novamente', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(<UserErrorState message="Não foi possível conectar ao servidor." isRetrying={false} onRetry={onRetry} />)

    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar os usuários')
    expect(screen.getByText('Não foi possível conectar ao servidor.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /tentar novamente/i }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('desabilita o retry durante a nova tentativa', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(<UserErrorState message="Erro interno" isRetrying onRetry={onRetry} />)

    const button = screen.getByRole('button', { name: /tentando/i })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(button).toHaveAttribute('aria-disabled', 'true')

    await user.click(button)
    expect(onRetry).not.toHaveBeenCalled()
  })
})

describe('UserEmptyState', () => {
  it('diferencia lista vazia de busca sem resultados', () => {
    const { unmount } = render(<UserEmptyState />)
    expect(screen.getByText('Nenhum usuário cadastrado.')).toBeInTheDocument()
    unmount()

    render(<UserNoResultsState />)
    expect(screen.getByText('Nenhum usuário corresponde à busca.')).toBeInTheDocument()
  })
})
