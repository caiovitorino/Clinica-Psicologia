import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DashboardMetricCard } from './DashboardMetricCard'
import { DashboardSection } from './DashboardSection'

describe('DashboardSection', () => {
  it('renderiza título obrigatório com semântica de seção', () => {
    render(
      <DashboardSection title="Usuários">
        <DashboardMetricCard title="Total" value={1} />
      </DashboardSection>,
    )

    expect(screen.getByRole('region', { name: 'Usuários' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Usuários' })).toBeInTheDocument()
  })

  it('renderiza descrição opcional apenas quando informada', () => {
    const { rerender } = render(
      <DashboardSection title="Pacientes">
        <DashboardMetricCard title="Total" value={1} />
      </DashboardSection>,
    )

    expect(screen.queryByText('Pacientes cadastrados no sistema.')).not.toBeInTheDocument()

    rerender(
      <DashboardSection title="Pacientes" description="Pacientes cadastrados no sistema.">
        <DashboardMetricCard title="Total" value={1} />
      </DashboardSection>,
    )

    expect(screen.getByText('Pacientes cadastrados no sistema.')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Pacientes' })).toHaveAccessibleDescription(
      'Pacientes cadastrados no sistema.',
    )
  })

  it('renderiza os children e é compatível com DashboardMetricCard', () => {
    render(
      <DashboardSection title="Indicadores">
        <DashboardMetricCard title="Ativos" value={2} />
        <DashboardMetricCard title="Inativos" value={1} />
      </DashboardSection>,
    )

    expect(screen.getByRole('article', { name: 'Ativos' })).toBeInTheDocument()
    expect(screen.getByRole('article', { name: 'Inativos' })).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText('1')).toBeInTheDocument()
  })
})
