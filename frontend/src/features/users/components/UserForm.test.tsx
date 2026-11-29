import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { User } from '../types/user'
import { UserForm, type UserProfileOption } from './UserForm'

type UserFormComponentProps = ComponentProps<typeof UserForm>

const profileOptions: readonly UserProfileOption[] = [
  { value: 1, label: 'Administrador' },
  { value: 2, label: 'Psicólogo' },
  { value: 3, label: 'Atendente' },
]

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 4,
    nome: 'Ana Souza',
    email: 'ana@psicogestao.com',
    perfil_id: 3,
    perfil: 'atendente',
    situacao: 'ativo',
    ultimo_login: null,
    criado_em: '2026-11-29T12:00:00.000Z',
    atualizado_em: '2026-11-29T12:00:00.000Z',
    ...overrides,
  }
}

function renderForm(overrides: Partial<UserFormComponentProps> = {}) {
  const props: UserFormComponentProps = {
    mode: 'create',
    profileOptions,
    submitLabel: 'Cadastrar usuário',
    onSubmit: vi.fn().mockResolvedValue(undefined),
    onCancel: vi.fn(),
    ...overrides,
  }

  return {
    props,
    ...render(
      <MemoryRouter>
        <UserForm {...props} />
      </MemoryRouter>,
    ),
  }
}

type UserEvent = ReturnType<typeof userEvent.setup>

async function fillValidCreateForm(user: UserEvent) {
  await user.type(screen.getByLabelText(/nome/i), 'Ana Souza')
  await user.type(screen.getByLabelText(/e-mail/i), 'ANA@PSICOGESTAO.COM')
  await user.selectOptions(screen.getByLabelText(/perfil/i), '3')
  await user.type(screen.getByLabelText(/senha/i), 'Senha@123')
}

describe('UserForm', () => {
  it('renderiza os campos de cadastro', () => {
    renderForm()

    expect(screen.getByLabelText(/nome/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/e-mail/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/perfil/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/senha/i)).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /cadastrar usuário/i }),
    ).toBeInTheDocument()
  })

  it('renderiza edição sem campo de senha e com os dados do usuário', () => {
    renderForm({
      mode: 'edit',
      user: makeUser(),
      submitLabel: 'Salvar alterações',
    })

    expect(screen.getByLabelText(/nome/i)).toHaveValue('Ana Souza')
    expect(screen.getByLabelText(/e-mail/i)).toHaveValue('ana@psicogestao.com')
    expect(screen.getByLabelText(/perfil/i)).toHaveValue('3')
    expect(screen.queryByLabelText(/senha/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/situação/i)).not.toBeInTheDocument()
  })

  it('valida campos obrigatórios sem chamar onSubmit', async () => {
    const user = userEvent.setup()
    const { props } = renderForm()

    await user.click(screen.getByRole('button', { name: /cadastrar usuário/i }))

    expect(await screen.findByText('Nome deve ter ao menos 2 caracteres')).toBeInTheDocument()
    expect(await screen.findByText('Informe um e-mail válido')).toBeInTheDocument()
    expect(await screen.findByText('ID de perfil deve ser positivo')).toBeInTheDocument()
    expect(await screen.findByText('Senha deve ter ao menos 8 caracteres')).toBeInTheDocument()
    expect(props.onSubmit).not.toHaveBeenCalled()
  })

  it('envia UserCreateInput com o payload correto', async () => {
    const user = userEvent.setup()
    const { props } = renderForm()

    await fillValidCreateForm(user)
    await user.click(screen.getByRole('button', { name: /cadastrar usuário/i }))

    await waitFor(() => expect(props.onSubmit).toHaveBeenCalledTimes(1))
    expect(props.onSubmit).toHaveBeenCalledWith({
      nome: 'Ana Souza',
      email: 'ana@psicogestao.com',
      perfil_id: 3,
      senha: 'Senha@123',
    })
  })

  it('envia UserUpdateInput sem senha e sem situação', async () => {
    const user = userEvent.setup()
    const { props } = renderForm({
      mode: 'edit',
      user: makeUser(),
      submitLabel: 'Salvar alterações',
    })

    await user.clear(screen.getByLabelText(/nome/i))
    await user.type(screen.getByLabelText(/nome/i), 'Ana Maria Souza')
    await user.selectOptions(screen.getByLabelText(/perfil/i), '1')
    await user.click(screen.getByRole('button', { name: /salvar alterações/i }))

    await waitFor(() => expect(props.onSubmit).toHaveBeenCalledTimes(1))
    const payload = vi.mocked(props.onSubmit).mock.calls[0][0]
    expect(payload).toEqual({
      nome: 'Ana Maria Souza',
      email: 'ana@psicogestao.com',
      perfil_id: 1,
    })
    expect(payload).not.toHaveProperty('senha')
    expect(payload).not.toHaveProperty('situacao')
  })

  it('exibe erro amigável preservando os dados digitados', async () => {
    const user = userEvent.setup()
    const { props } = renderForm()
    vi.mocked(props.onSubmit).mockRejectedValueOnce({
      error: { code: 'CONFLICT', message: 'duplicado' },
    })

    await fillValidCreateForm(user)
    await user.click(screen.getByRole('button', { name: /cadastrar usuário/i }))

    expect(await screen.findByText('E-mail já cadastrado.')).toBeInTheDocument()
    expect(screen.getByLabelText(/nome/i)).toHaveValue('Ana Souza')
    expect(screen.getByLabelText(/e-mail/i)).toHaveValue('ANA@PSICOGESTAO.COM')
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

    await fillValidCreateForm(user)
    const button = screen.getByRole('button', { name: /cadastrar usuário/i })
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

    await user.type(screen.getByLabelText(/nome/i), 'Ana Souza')

    confirmSpy.mockReturnValue(false)
    await user.click(screen.getByRole('button', { name: /cancelar/i }))
    expect(confirmSpy).toHaveBeenCalledWith('Descartar as alterações não salvas?')
    expect(props.onCancel).not.toHaveBeenCalled()

    confirmSpy.mockReturnValue(true)
    await user.click(screen.getByRole('button', { name: /cancelar/i }))
    expect(props.onCancel).toHaveBeenCalledTimes(1)

    confirmSpy.mockRestore()
  })

  it('bloqueia o envio quando o perfil selecionado não está mais válido', async () => {
    const { props } = renderForm({
      mode: 'edit',
      user: makeUser({ perfil_id: 3 }),
      submitLabel: 'Salvar alterações',
      validProfileIds: new Set([1, 2]),
    })

    expect(
      await screen.findByText(
        'O perfil selecionado não está mais disponível. Escolha outro perfil.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /salvar alterações/i })).toBeDisabled()
    expect(props.onSubmit).not.toHaveBeenCalled()
  })

  it('bloqueia também a submissão programática quando o perfil foi removido', async () => {
    const { props, container } = renderForm({
      mode: 'edit',
      user: makeUser({ perfil_id: 3 }),
      submitLabel: 'Salvar alterações',
      validProfileIds: new Set([1, 2]),
    })

    const form = container.querySelector('form')
    if (!form) throw new Error('Formulário não encontrado')

    await act(async () => {
      fireEvent.submit(form)
    })

    expect(await screen.findByText(/não está mais disponível/i)).toBeInTheDocument()
    expect(props.onSubmit).not.toHaveBeenCalled()
  })

  it('libera o envio e preserva os demais campos ao escolher outro perfil válido', async () => {
    const user = userEvent.setup()
    const { props } = renderForm({
      mode: 'edit',
      user: makeUser(),
      submitLabel: 'Salvar alterações',
      validProfileIds: new Set([1, 2]),
    })

    await user.clear(screen.getByLabelText(/nome/i))
    await user.type(screen.getByLabelText(/nome/i), 'Ana Maria Souza')
    await user.selectOptions(screen.getByLabelText(/perfil/i), '1')

    expect(screen.queryByText(/não está mais disponível/i)).not.toBeInTheDocument()
    expect(screen.getByLabelText(/nome/i)).toHaveValue('Ana Maria Souza')
    expect(screen.getByLabelText(/e-mail/i)).toHaveValue('ana@psicogestao.com')
    expect(screen.queryByLabelText(/senha/i)).not.toBeInTheDocument()

    const button = screen.getByRole('button', { name: /salvar alterações/i })
    expect(button).toBeEnabled()

    await user.click(button)

    await waitFor(() => expect(props.onSubmit).toHaveBeenCalledTimes(1))
    const payload = vi.mocked(props.onSubmit).mock.calls[0][0]
    expect(payload).toEqual({
      nome: 'Ana Maria Souza',
      email: 'ana@psicogestao.com',
      perfil_id: 1,
    })
  })

  it('bloqueia o envio quando o catálogo não oferece dados confiáveis', async () => {
    renderForm({
      mode: 'edit',
      user: makeUser(),
      submitLabel: 'Salvar alterações',
      validProfileIds: null,
    })

    expect(
      await screen.findByText('Não foi possível validar o perfil selecionado. Tente novamente.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /salvar alterações/i })).toBeDisabled()
  })
})
