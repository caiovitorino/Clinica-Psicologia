import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AuditFilterForm, buildFilters } from './AuditFilterForm'

function setup() {
  const onApply = vi.fn()
  const onClear = vi.fn()
  const user = userEvent.setup()

  render(<AuditFilterForm onApply={onApply} onClear={onClear} />)

  return { onApply, onClear, user }
}

const LABELS = ['Usuário ID', 'Ação', 'Entidade', 'Data inicial', 'Data final'] as const

describe('AuditFilterForm', () => {
  it('renderiza os cinco campos', () => {
    setup()

    LABELS.forEach((label) => {
      expect(screen.getByLabelText(label)).toBeInTheDocument()
    })
    expect(screen.getByRole('form', { name: 'Filtros de auditoria' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Filtrar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Limpar filtros' })).toBeInTheDocument()
  })

  it('associa corretamente os labels aos campos', () => {
    setup()

    LABELS.forEach((label) => {
      const input = screen.getByLabelText(label)
      const labelElement = screen.getByText(label)

      expect(labelElement.tagName).toBe('LABEL')
      expect(labelElement).toHaveAttribute('for', input.id)
    })

    expect(screen.getByLabelText('Usuário ID')).toHaveAttribute('type', 'number')
    expect(screen.getByLabelText('Ação')).toHaveAttribute('type', 'text')
    expect(screen.getByLabelText('Entidade')).toHaveAttribute('type', 'text')
    expect(screen.getByLabelText('Data inicial')).toHaveAttribute('type', 'datetime-local')
    expect(screen.getByLabelText('Data final')).toHaveAttribute('type', 'datetime-local')
  })

  it('submete os filtros preenchidos', async () => {
    const { onApply, user } = setup()

    fireEvent.change(screen.getByLabelText('Usuário ID'), { target: { value: '12' } })
    fireEvent.change(screen.getByLabelText('Ação'), { target: { value: 'LOGIN' } })
    fireEvent.change(screen.getByLabelText('Entidade'), { target: { value: 'usuarios' } })
    fireEvent.change(screen.getByLabelText('Data inicial'), {
      target: { value: '2026-11-28T08:30' },
    })
    fireEvent.change(screen.getByLabelText('Data final'), {
      target: { value: '2026-11-29T18:45' },
    })

    await user.click(screen.getByRole('button', { name: 'Filtrar' }))

    expect(onApply).toHaveBeenCalledTimes(1)
    expect(onApply).toHaveBeenCalledWith({
      usuario_id: 12,
      acao: 'LOGIN',
      entidade: 'usuarios',
      de: '2026-11-28T08:30:00',
      ate: '2026-11-29T18:45:00',
    })
  })

  it('remove espaços nas extremidades de ação e entidade', async () => {
    const { onApply, user } = setup()

    fireEvent.change(screen.getByLabelText('Ação'), { target: { value: '  LOGIN  ' } })
    fireEvent.change(screen.getByLabelText('Entidade'), { target: { value: '  usuarios  ' } })

    await user.click(screen.getByRole('button', { name: 'Filtrar' }))

    expect(onApply).toHaveBeenCalledWith({ acao: 'LOGIN', entidade: 'usuarios' })
  })

  it('respeita o limite de 60 caracteres em ação e entidade', async () => {
    const { onApply, user } = setup()
    const value60 = 'A'.repeat(60)
    const acaoInput = screen.getByLabelText('Ação')
    const entidadeInput = screen.getByLabelText('Entidade')

    expect(acaoInput).toHaveAttribute('maxLength', '60')
    expect(entidadeInput).toHaveAttribute('maxLength', '60')

    fireEvent.change(acaoInput, { target: { value: 'A'.repeat(80) } })
    fireEvent.change(entidadeInput, { target: { value: 'B'.repeat(80) } })

    expect(acaoInput).toHaveValue(value60)
    expect(entidadeInput).toHaveValue('B'.repeat(60))

    await user.click(screen.getByRole('button', { name: 'Filtrar' }))

    expect(onApply).toHaveBeenCalledWith({ acao: value60, entidade: 'B'.repeat(60) })
  })

  it('omite usuário vazio', async () => {
    const { onApply, user } = setup()

    await user.click(screen.getByRole('button', { name: 'Filtrar' }))

    expect(onApply).toHaveBeenCalledWith({})
  })

  it.each(['0', '-2', '1.5'])(
    'não envia usuário inválido pelo formulário (%s)',
    async (invalidValue) => {
      const { onApply, user } = setup()
      const input = screen.getByLabelText('Usuário ID')

      fireEvent.change(input, { target: { value: invalidValue } })
      await user.click(screen.getByRole('button', { name: 'Filtrar' }))

      expect(onApply).not.toHaveBeenCalled()
      expect(input).toHaveAttribute('aria-invalid', 'true')
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Informe um ID de usuário válido (inteiro positivo).',
      )
    },
  )

  it.each(['NaN', 'Infinity', 'abc'])(
    'rejeita usuário não numérico ou não finito na normalização (%s)',
    (invalidValue) => {
      const result = buildFilters({
        usuario_id: invalidValue,
        acao: '',
        entidade: '',
        de: '',
        ate: '',
      })

      expect(result.filters).toBeNull()
      if (result.error === null) {
        throw new Error('Era esperado erro de validação')
      }
      expect(result.error.fields).toContain('usuario_id')
    },
  )

  it('omite datas vazias', async () => {
    const { onApply, user } = setup()
    const deInput = screen.getByLabelText('Data inicial')
    const ateInput = screen.getByLabelText('Data final')

    fireEvent.change(deInput, { target: { value: '2026-11-28T08:30' } })
    fireEvent.change(ateInput, { target: { value: '2026-11-29T18:45' } })
    fireEvent.change(deInput, { target: { value: '' } })
    fireEvent.change(ateInput, { target: { value: '' } })

    await user.click(screen.getByRole('button', { name: 'Filtrar' }))

    expect(onApply).toHaveBeenCalledWith({})
  })

  it('preserva as datas informadas sem conversão UTC', async () => {
    const { onApply, user } = setup()

    fireEvent.change(screen.getByLabelText('Data inicial'), {
      target: { value: '2026-11-28T14:35' },
    })
    fireEvent.change(screen.getByLabelText('Data final'), {
      target: { value: '2026-11-29T09:05' },
    })

    await user.click(screen.getByRole('button', { name: 'Filtrar' }))

    expect(onApply).toHaveBeenCalledWith({
      de: '2026-11-28T14:35:00',
      ate: '2026-11-29T09:05:00',
    })
  })

  it('limpa os campos e notifica a limpeza', async () => {
    const { onApply, onClear, user } = setup()
    const fields = LABELS.map((label) => screen.getByLabelText(label) as HTMLInputElement)

    fireEvent.change(fields[0], { target: { value: '12' } })
    fireEvent.change(fields[1], { target: { value: 'LOGIN' } })
    fireEvent.change(fields[2], { target: { value: 'usuarios' } })
    fireEvent.change(fields[3], { target: { value: '2026-11-28T08:30' } })
    fireEvent.change(fields[4], { target: { value: '2026-11-29T18:45' } })

    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }))

    fields.forEach((field) => expect(field.value).toBe(''))
    expect(onClear).toHaveBeenCalledTimes(1)
    expect(onApply).not.toHaveBeenCalled()
  })

  it('permite submissão pelo teclado', async () => {
    const { onApply, user } = setup()

    await user.type(screen.getByLabelText('Ação'), 'LOGOUT{Enter}')

    expect(onApply).toHaveBeenCalledTimes(1)
    expect(onApply).toHaveBeenCalledWith({ acao: 'LOGOUT' })
  })
})
