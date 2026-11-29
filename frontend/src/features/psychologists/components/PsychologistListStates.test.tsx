import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  PsychologistEmptyState,
  PsychologistErrorState,
  PsychologistLoadingState,
  PsychologistNoResultsState,
} from './PsychologistListStates'

describe('PsychologistLoadingState', () => {
  it('exibe status acessível de carregamento', () => {
    render(<PsychologistLoadingState />)

    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(status).toHaveTextContent('Carregando psicólogos...')
  })
})

describe('PsychologistErrorState', () => {
  it('exibe a mensagem recebida e permite tentar novamente', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(
      <PsychologistErrorState
        message="Não foi possível conectar ao servidor."
        isRetrying={false}
        onRetry={onRetry}
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar os psicólogos')
    expect(screen.getByText('Não foi possível conectar ao servidor.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /tentar novamente/i }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('desabilita o retry durante a nova tentativa', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(<PsychologistErrorState message="Erro interno" isRetrying onRetry={onRetry} />)

    const button = screen.getByRole('button', { name: /tentando/i })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(button).toHaveAttribute('aria-disabled', 'true')

    await user.click(button)
    expect(onRetry).not.toHaveBeenCalled()
  })
})

describe('PsychologistEmptyState', () => {
  it('diferencia lista vazia de busca sem resultados', () => {
    const { unmount } = render(<PsychologistEmptyState />)
    expect(screen.getByText('Nenhum psicólogo cadastrado.')).toBeInTheDocument()
    unmount()

    render(<PsychologistNoResultsState />)
    expect(screen.getByText('Nenhum psicólogo corresponde à busca.')).toBeInTheDocument()
  })
})
