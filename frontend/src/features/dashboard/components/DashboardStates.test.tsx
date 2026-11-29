import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  DashboardBackgroundUpdate,
  DashboardEmptyState,
  DashboardErrorState,
  DashboardLoadingState,
} from './DashboardStates'

describe('DashboardLoadingState', () => {
  it('exibe status acessível de carregamento sem indicadores', () => {
    render(<DashboardLoadingState />)

    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(status).toHaveTextContent('Carregando indicadores...')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('aceita mensagem objetiva personalizada', () => {
    render(<DashboardLoadingState message="Carregando pacientes..." />)

    expect(screen.getByRole('status')).toHaveTextContent('Carregando pacientes...')
  })
})

describe('DashboardErrorState', () => {
  it('exibe mensagem clara e permite tentar novamente', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(
      <DashboardErrorState
        message="Não foi possível conectar ao servidor."
        isRetrying={false}
        onRetry={onRetry}
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível carregar os indicadores.',
    )
    expect(screen.getByText('Não foi possível conectar ao servidor.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /tentar novamente/i }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('desabilita o botão durante uma nova tentativa', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(
      <DashboardErrorState message="Erro interno" isRetrying onRetry={onRetry} />,
    )

    const button = screen.getByRole('button', { name: /tentando/i })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(button).toHaveAttribute('aria-disabled', 'true')

    await user.click(button)
    expect(onRetry).not.toHaveBeenCalled()
  })
})

describe('DashboardEmptyState', () => {
  it('trata lista vazia como ausência de dados, sem erro ou valores inventados', () => {
    render(<DashboardEmptyState />)

    expect(screen.getByText('Nenhum dado disponível para os indicadores.')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('aceita mensagem personalizada', () => {
    render(<DashboardEmptyState message="Nenhum paciente vinculado." />)

    expect(screen.getByText('Nenhum paciente vinculado.')).toBeInTheDocument()
  })
})

describe('DashboardBackgroundUpdate', () => {
  it('mantém o conteúdo anterior visível e anuncia a atualização', () => {
    render(
      <>
        <p>Valor anterior: 10</p>
        <DashboardBackgroundUpdate />
      </>,
    )

    expect(screen.getByText('Valor anterior: 10')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('status')).toHaveTextContent('Atualizando indicadores...')
  })
})
