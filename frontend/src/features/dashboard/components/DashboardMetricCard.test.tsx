import { render, screen } from '@testing-library/react'
import { Users } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { DashboardMetricCard } from './DashboardMetricCard'

describe('DashboardMetricCard', () => {
  it('renderiza título e valor recebidos por props', () => {
    render(<DashboardMetricCard title="Total de usuários" value={4} />)

    expect(screen.getByRole('article', { name: 'Total de usuários' })).toBeInTheDocument()
    expect(screen.getByText('4')).toBeInTheDocument()
  })

  it('formata valores numéricos reais sem inventar conteúdo', () => {
    render(<DashboardMetricCard title="Total de pacientes" value={1234} />)

    expect(screen.getByText('1.234')).toBeInTheDocument()
  })

  it('renderiza descrição opcional apenas quando informada', () => {
    const { rerender } = render(
      <DashboardMetricCard title="Usuários ativos" value={2} />,
    )

    expect(screen.queryByText('Contas habilitadas para acesso.')).not.toBeInTheDocument()

    rerender(
      <DashboardMetricCard
        title="Usuários ativos"
        value={2}
        description="Contas habilitadas para acesso."
      />,
    )

    expect(screen.getByText('Contas habilitadas para acesso.')).toBeInTheDocument()
  })

  it('renderiza ícone opcional sem expor imagem acessível', () => {
    const { rerender } = render(<DashboardMetricCard title="Usuários" value={1} />)

    expect(screen.getByRole('article', { name: 'Usuários' }).querySelector('svg')).toBeNull()

    rerender(<DashboardMetricCard title="Usuários" value={1} icon={Users} />)

    const article = screen.getByRole('article', { name: 'Usuários' })
    expect(article.querySelector('svg')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('apresenta zero como valor real', () => {
    render(<DashboardMetricCard title="Pacientes inativos" value={0} />)

    expect(screen.getByText('0')).toBeInTheDocument()
    expect(screen.queryByText('—')).not.toBeInTheDocument()
  })

  it('oferece acessibilidade básica ao associar título e valor', () => {
    render(<DashboardMetricCard title="Psicólogos" value={3} />)

    const article = screen.getByRole('article', { name: 'Psicólogos' })
    const definitionList = article.querySelector('dl')

    expect(definitionList).toBeInTheDocument()
    expect(article.querySelector('dt')).toHaveTextContent('Psicólogos')
    expect(article.querySelector('dd')).toHaveTextContent('3')
  })
})
