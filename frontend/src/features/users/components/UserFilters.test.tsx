import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { USER_PROFILE_FILTERS, USER_SITUATION_FILTERS } from '../utils/userFilters'
import { UserFilters } from './UserFilters'

type UserFiltersComponentProps = ComponentProps<typeof UserFilters>

function makeProps(
  overrides: Partial<UserFiltersComponentProps> = {},
): UserFiltersComponentProps {
  return {
    search: '',
    profile: 'todos',
    situation: 'todos',
    resultCount: 2,
    onSearchChange: vi.fn(),
    onProfileChange: vi.fn(),
    onSituationChange: vi.fn(),
    ...overrides,
  }
}

function renderFilters(overrides: Partial<UserFiltersComponentProps> = {}) {
  const props = makeProps(overrides)
  return { props, ...render(<UserFilters {...props} />) }
}

describe('UserFilters', () => {
  it('exibe labels associados aos campos', () => {
    renderFilters()

    expect(screen.getByLabelText(/buscar usuários/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/perfil/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/situação/i)).toBeInTheDocument()
  })

  it('exibe as opções derivadas dos utils de filtro', () => {
    renderFilters()

    for (const option of USER_PROFILE_FILTERS) {
      expect(screen.getAllByRole('option', { name: option.label }).length).toBeGreaterThan(0)
    }

    for (const option of USER_SITUATION_FILTERS) {
      expect(screen.getAllByRole('option', { name: option.label }).length).toBeGreaterThan(0)
    }
  })

  it('notifica alterações de busca, perfil e situação', async () => {
    const user = userEvent.setup()
    const { props } = renderFilters()

    fireEvent.change(screen.getByLabelText(/buscar usuários/i), { target: { value: 'ana' } })
    expect(props.onSearchChange).toHaveBeenCalledWith('ana')

    await user.selectOptions(screen.getByLabelText(/perfil/i), 'atendente')
    expect(props.onProfileChange).toHaveBeenCalledWith('atendente')

    await user.selectOptions(screen.getByLabelText(/situação/i), 'bloqueado')
    expect(props.onSituationChange).toHaveBeenCalledWith('bloqueado')
  })

  it('exibe contagem com aria-live e associa a busca ao texto', () => {
    renderFilters({ resultCount: 2 })

    const count = screen.getByText('2 usuários encontrados')
    expect(count).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByLabelText(/buscar usuários/i)).toHaveAttribute(
      'aria-describedby',
      count.id,
    )
  })

  it('usa singular e oculta a contagem quando não há resultado informado', () => {
    const { rerender } = renderFilters({ resultCount: 1 })
    expect(screen.getByText('1 usuário encontrado')).toBeInTheDocument()

    rerender(<UserFilters {...makeProps({ resultCount: null })} />)
    expect(screen.queryByText(/usuário(s)? encontrado(s)?/i)).not.toBeInTheDocument()
  })
})
