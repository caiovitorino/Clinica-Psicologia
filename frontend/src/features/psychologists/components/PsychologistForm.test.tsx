import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { PsychologistCreateInput } from '../types/psychologist'
import { PsychologistForm, type PsychologistUserOption } from './PsychologistForm'

type PsychologistFormComponentProps = ComponentProps<typeof PsychologistForm>

const userOptions: readonly PsychologistUserOption[] = [
  { value: 7, label: 'Dra. Carla Dias — carla@psicogestao.com (Ativo)' },
  { value: 8, label: 'Dr. Bruno Lima — bruno@psicogestao.com (Inativo)' },
]

function isBeforeUnloadBlocked() {
  const event = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(event)
  return event.defaultPrevented
}

function renderForm(overrides: Partial<PsychologistFormComponentProps> = {}) {
  const props: PsychologistFormComponentProps = {
    userOptions,
    validUserIds: new Set([7, 8]),
    submitLabel: 'Cadastrar psicólogo',
    onSubmit: vi.fn().mockResolvedValue(undefined),
    onCancel: vi.fn(),
    ...overrides,
  }

  return {
    props,
    ...render(
      <MemoryRouter>
        <PsychologistForm {...props} />
      </MemoryRouter>,
    ),
  }
}

type UserEvent = ReturnType<typeof userEvent.setup>

async function fillValidForm(user: UserEvent, usuarioId = '7') {
  await user.selectOptions(screen.getByLabelText(/usuário/i), usuarioId)
  await user.type(screen.getByLabelText(/^crp/i), '  CRP-12345  ')
  await user.type(screen.getByLabelText(/área de atuação/i), 'Psicologia Clínica')
}

describe('PsychologistForm', () => {
  it('renderiza somente os campos aceitos por POST /psychologists', () => {
    renderForm()

    expect(screen.getByLabelText(/usuário/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/^crp/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/área de atuação/i)).toBeInTheDocument()
    expect(screen.queryByLabelText(/telefone/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/minibio/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/senha/i)).not.toBeInTheDocument()
  })

  it('valida os campos obrigatórios sem chamar onSubmit', async () => {
    const user = userEvent.setup()
    const { props } = renderForm()

    await user.click(screen.getByRole('button', { name: /cadastrar psicólogo/i }))

    expect(await screen.findByText('ID de usuário deve ser positivo')).toBeInTheDocument()
    expect(await screen.findByText('CRP obrigatório')).toBeInTheDocument()
    expect(
      await screen.findByText('Área de atuação deve ter ao menos 2 caracteres'),
    ).toBeInTheDocument()
    expect(props.onSubmit).not.toHaveBeenCalled()
  })

  it('envia exatamente usuario_id, crp e area_atuacao normalizados', async () => {
    const user = userEvent.setup()
    const { props } = renderForm()

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: /cadastrar psicólogo/i }))

    await waitFor(() => expect(props.onSubmit).toHaveBeenCalledTimes(1))
    const payload = vi.mocked(props.onSubmit).mock.calls[0][0] as PsychologistCreateInput
    expect(payload).toEqual({
      usuario_id: 7,
      crp: 'CRP-12345',
      area_atuacao: 'Psicologia Clínica',
    })
    expect(Object.keys(payload).sort()).toEqual(['area_atuacao', 'crp', 'usuario_id'])
  })

  it('preserva a mensagem do backend em conflitos', async () => {
    const user = userEvent.setup()
    const { props } = renderForm()
    vi.mocked(props.onSubmit).mockRejectedValueOnce({
      error: { code: 'CONFLICT', message: 'CRP já cadastrado' },
    })

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: /cadastrar psicólogo/i }))

    expect(await screen.findByText('CRP já cadastrado')).toBeInTheDocument()
    expect(screen.getByLabelText(/^crp/i)).toHaveValue('  CRP-12345  ')
  })

  it('impede envio duplicado enquanto a submissão está em andamento', async () => {
    const user = userEvent.setup()
    let resolveSubmit: (() => void) | undefined
    const { props } = renderForm()
    vi.mocked(props.onSubmit).mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveSubmit = resolve
        }),
    )

    await fillValidForm(user)
    const button = screen.getByRole('button', { name: /cadastrar psicólogo/i })
    await user.click(button)

    await waitFor(() => expect(button).toBeDisabled())
    expect(button).toHaveAttribute('aria-busy', 'true')

    await user.click(button)
    expect(props.onSubmit).toHaveBeenCalledTimes(1)

    resolveSubmit?.()
    await waitFor(() => expect(button).not.toBeDisabled())
  })

  it('confirma o descarte de alterações não salvas ao cancelar', async () => {
    const user = userEvent.setup()
    const confirmSpy = vi.spyOn(window, 'confirm')
    const { props } = renderForm()

    expect(isBeforeUnloadBlocked()).toBe(false)
    await user.type(screen.getByLabelText(/^crp/i), 'CRP-12345')
    expect(isBeforeUnloadBlocked()).toBe(true)

    confirmSpy.mockReturnValue(false)
    await user.click(screen.getByRole('button', { name: /cancelar/i }))
    expect(confirmSpy).toHaveBeenCalledWith('Descartar as alterações não salvas?')
    expect(props.onCancel).not.toHaveBeenCalled()

    confirmSpy.mockReturnValue(true)
    await user.click(screen.getByRole('button', { name: /cancelar/i }))
    expect(props.onCancel).toHaveBeenCalledTimes(1)

    confirmSpy.mockRestore()
  })

  it('bloqueia o envio quando o usuário selecionado deixa de ser válido', async () => {
    const user = userEvent.setup()
    const { props, rerender } = renderForm({ validUserIds: new Set([7]) })

    await user.selectOptions(screen.getByLabelText(/usuário/i), '7')
    await user.type(screen.getByLabelText(/^crp/i), 'CRP-12345')
    await user.type(screen.getByLabelText(/área de atuação/i), 'Psicologia Clínica')

    rerender(
      <MemoryRouter>
        <PsychologistForm {...props} validUserIds={new Set([8])} />
      </MemoryRouter>,
    )

    expect(
      await screen.findByText(
        'O usuário selecionado não está mais disponível. Escolha outro usuário.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /cadastrar psicólogo/i })).toBeDisabled()

    const form = screen.getByLabelText(/usuário/i).closest('form')
    if (!form) throw new Error('Formulário não encontrado')
    await act(async () => {
      fireEvent.submit(form)
    })
    expect(props.onSubmit).not.toHaveBeenCalled()
  })

  it('bloqueia o envio e desabilita opções quando a listagem de usuários não é confiável', async () => {
    const { props } = renderForm({ validUserIds: null })

    expect(
      await screen.findByText('Não foi possível validar o usuário selecionado. Tente novamente.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /cadastrar psicólogo/i })).toBeDisabled()
    expect(screen.getByRole('option', { name: /dra\. carla dias/i })).toBeEnabled()
    expect(props.onSubmit).not.toHaveBeenCalled()
  })
})
