import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Patient } from '../types/patient'
import { PatientSituationAction } from './PatientSituationAction'

function makePatient(overrides: Partial<Patient> = {}): Patient {
  return {
    id: 7,
    nome: 'Marina Costa',
    email: null,
    telefone: null,
    data_nascimento: '1992-06-15T00:00:00.000Z',
    contato_emergencia: null,
    observacoes_administrativas: null,
    situacao: 'ativo',
    criado_em: '2026-11-29T12:00:00.000Z',
    atualizado_em: '2026-11-29T12:00:00.000Z',
    ...overrides,
  }
}

let confirmSpy: ReturnType<typeof vi.spyOn>

describe('PatientSituationAction', () => {
  beforeEach(() => {
    confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
  })

  afterEach(() => {
    confirmSpy.mockRestore()
  })

  it('exibe somente Desativar para paciente ativo', () => {
    render(
      <PatientSituationAction patient={makePatient()} onConfirm={vi.fn()} />,
    )

    expect(screen.getByRole('button', { name: 'Desativar' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /reativar/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /excluir/i })).not.toBeInTheDocument()
  })

  it('exibe somente Reativar para paciente inativo', () => {
    render(
      <PatientSituationAction
        patient={makePatient({ situacao: 'inativo' })}
        onConfirm={vi.fn()}
      />,
    )

    expect(screen.getByRole('button', { name: 'Reativar' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /desativar/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /excluir/i })).not.toBeInTheDocument()
  })

  it('pede confirmação específica antes de desativar', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()

    render(<PatientSituationAction patient={makePatient()} onConfirm={onConfirm} />)
    await user.click(screen.getByRole('button', { name: 'Desativar' }))

    expect(confirmSpy).toHaveBeenCalledWith(
      'Desativar paciente?\n\n"Marina Costa" será marcado como inativo. Os dados serão mantidos e continuarão disponíveis para consulta. Você poderá reativá-lo depois.',
    )
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('pede confirmação específica antes de reativar', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()

    render(
      <PatientSituationAction
        patient={makePatient({ situacao: 'inativo' })}
        onConfirm={onConfirm}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Reativar' }))

    expect(confirmSpy).toHaveBeenCalledWith(
      'Reativar paciente?\n\n"Marina Costa" voltará a ser exibido como ativo. Nenhum dado será excluído.',
    )
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('não executa o callback quando a confirmação é cancelada', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    confirmSpy.mockReturnValue(false)

    render(<PatientSituationAction patient={makePatient()} onConfirm={onConfirm} />)
    await user.click(screen.getByRole('button', { name: 'Desativar' }))

    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('desabilita o botão e expõe aria-busy durante o processamento', () => {
    render(<PatientSituationAction patient={makePatient()} isPending onConfirm={vi.fn()} />)

    const button = screen.getByRole('button', { name: 'Desativando...' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(confirmSpy).not.toHaveBeenCalled()
  })

  it('exibe o texto de processamento da reativação', () => {
    render(
      <PatientSituationAction
        patient={makePatient({ situacao: 'inativo' })}
        isPending
        onConfirm={vi.fn()}
      />,
    )

    const button = screen.getByRole('button', { name: 'Reativando...' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
  })
})
