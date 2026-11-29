import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { PsychologistFilters } from './PsychologistFilters'

type PsychologistFiltersComponentProps = ComponentProps<typeof PsychologistFilters>

function makeProps(
  overrides: Partial<PsychologistFiltersComponentProps> = {},
): PsychologistFiltersComponentProps {
  return {
    search: '',
    resultCount: 2,
    onSearchChange: vi.fn(),
    ...overrides,
  }
}

function renderFilters(overrides: Partial<PsychologistFiltersComponentProps> = {}) {
  const props = makeProps(overrides)
  return { props, ...render(<PsychologistFilters {...props} />) }
}

describe('PsychologistFilters', () => {
  it('exibe label associado ao campo de busca', () => {
    renderFilters()

    expect(screen.getByLabelText(/buscar psicólogos/i)).toHaveValue('')
    expect(screen.queryByLabelText(/perfil/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/situação/i)).not.toBeInTheDocument()
  })

  it('notifica alterações de busca', async () => {
    const { props } = renderFilters()

    fireEvent.change(screen.getByLabelText(/buscar psicólogos/i), {
      target: { value: 'carla' },
    })

    expect(props.onSearchChange).toHaveBeenCalledTimes(1)
    expect(props.onSearchChange).toHaveBeenCalledWith('carla')
  })

  it('exibe contagem acessível e associa a busca ao texto', () => {
    renderFilters({ resultCount: 2 })

    const count = screen.getByText('2 psicólogos encontrados')
    expect(count).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByLabelText(/buscar psicólogos/i)).toHaveAttribute(
      'aria-describedby',
      count.id,
    )
  })

  it('usa singular e oculta contagem quando não há resultado informado', () => {
    const { rerender } = renderFilters({ resultCount: 1 })
    expect(screen.getByText('1 psicólogo encontrado')).toBeInTheDocument()

    rerender(<PsychologistFilters {...makeProps({ resultCount: null })} />)
    expect(screen.queryByText(/psicólogo(s)? encontrado(s)?/i)).not.toBeInTheDocument()
  })
})
