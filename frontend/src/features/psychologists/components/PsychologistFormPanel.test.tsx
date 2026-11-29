import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { User } from '../../users/types/user'
import type { Psychologist } from '../types/psychologist'
import { PsychologistFormPanel } from './PsychologistFormPanel'

const hooks = vi.hoisted(() => ({
  useUsers: vi.fn(),
  usePsychologists: vi.fn(),
}))

vi.mock('../../users/hooks/useUsers', () => ({ useUsers: hooks.useUsers }))
vi.mock('../hooks/usePsychologists', () => ({ usePsychologists: hooks.usePsychologists }))

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 1,
    nome: 'Admin da Silva',
    email: 'admin@psicogestao.com',
    perfil_id: 1,
    perfil: 'administrador',
    situacao: 'ativo',
    ultimo_login: null,
    criado_em: '2026-11-29T12:00:00.000Z',
    atualizado_em: '2026-11-29T12:00:00.000Z',
    ...overrides,
  }
}

function psychologistUser(id: number, nome: string, situacao: User['situacao'] = 'ativo') {
  return makeUser({
    id,
    nome,
    email: `usuario-${id}@psicogestao.com`,
    perfil_id: 27,
    perfil: 'psicologo',
    situacao,
  })
}

const users: User[] = [
  makeUser(),
  psychologistUser(7, 'Dra. Carla Dias'),
  psychologistUser(8, 'Dr. Bruno Lima', 'inativo'),
  psychologistUser(9, 'Dra. Ana Souza', 'bloqueado'),
  makeUser({
    id: 10,
    nome: 'Atendente Souza',
    email: 'atendente@psicogestao.com',
    perfil_id: 3,
    perfil: 'atendente',
  }),
]

const newCandidate = psychologistUser(11, 'Dr. Felipe Nunes')

function makePsychologist(overrides: Partial<Psychologist> = {}): Psychologist {
  return {
    id: 100,
    usuario_id: 7,
    crp: 'CRP-12345',
    area_atuacao: 'Psicologia Clínica',
    telefone: null,
    minibio: null,
    criado_em: '2026-11-29T12:00:00.000Z',
    atualizado_em: '2026-11-29T12:00:00.000Z',
    usuario: {
      id: 7,
      nome: 'Dra. Carla Dias',
      email: 'usuario-7@psicogestao.com',
      perfil: 'psicologo',
      situacao: 'ativo',
    },
    ...overrides,
  }
}

const psychologists: Psychologist[] = [makePsychologist()]

function linkedTo(userId: number): Psychologist {
  return makePsychologist({
    id: 200 + userId,
    usuario_id: userId,
    crp: `CRP-${userId}`,
    area_atuacao: 'Psicologia Clínica',
    usuario: {
      id: userId,
      nome: `Usuário ${userId}`,
      email: `usuario-${userId}@psicogestao.com`,
      perfil: 'psicologo',
      situacao: 'ativo',
    },
  })
}

function queryStub<T>(overrides: Record<string, unknown> = {}) {
  return {
    data: undefined as T | undefined,
    error: null,
    isPending: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
    ...overrides,
  }
}

function mockValidSources(userData: readonly User[] = users, psychologistData = psychologists) {
  hooks.useUsers.mockReturnValue(queryStub<User>({ data: userData }))
  hooks.usePsychologists.mockReturnValue(queryStub<Psychologist>({ data: psychologistData }))
}

type Submit = (input: { usuario_id: number; crp: string; area_atuacao: string }) => Promise<void>

function panelElement(onSubmit: Submit) {
  return (
    <MemoryRouter>
      <PsychologistFormPanel
        submitLabel="Cadastrar psicólogo"
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />
    </MemoryRouter>
  )
}

function renderPanel(onSubmit: Submit = vi.fn().mockResolvedValue(undefined)) {
  return { onSubmit, ...render(panelElement(onSubmit)) }
}

describe('PsychologistFormPanel', () => {
  beforeEach(() => {
    mockValidSources()
  })

  describe('elegibilidade', () => {
    it('oferece somente psicólogos não vinculados, inclusive inativos e bloqueados', async () => {
      renderPanel()

      expect(
        await screen.findByRole('option', { name: /dr\. bruno lima.*inativo/i }),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('option', { name: /dra\. ana souza.*bloqueado/i }),
      ).toBeInTheDocument()
      expect(screen.queryByRole('option', { name: /carla dias/i })).not.toBeInTheDocument()
      expect(screen.queryByRole('option', { name: /admin da silva/i })).not.toBeInTheDocument()
      expect(screen.queryByRole('option', { name: /atendente souza/i })).not.toBeInTheDocument()
    })

    it('não confunde o id do registro profissional com o usuario_id ao excluir vínculos', async () => {
      // O registro tem id 8, mas o vínculo é com o usuário 7. O usuário 8
      // continua elegível porque nenhum registro aponta para ele.
      mockValidSources(users, [makePsychologist({ id: 8, usuario_id: 7 })])
      renderPanel()

      expect(
        await screen.findByRole('option', { name: /dr\. bruno lima/i }),
      ).toBeInTheDocument()
      expect(screen.queryByRole('option', { name: /carla dias/i })).not.toBeInTheDocument()
    })
  })

  describe('estados iniciais', () => {
    it('exibe carregamento enquanto uma das fontes não responde', () => {
      hooks.usePsychologists.mockReturnValue(queryStub<Psychologist>({ isPending: true }))
      renderPanel()

      expect(screen.getByRole('status')).toHaveTextContent('Carregando usuários disponíveis...')
    })

    it('oferece retry quando não há dados para montar o catálogo', async () => {
      const user = userEvent.setup()
      const refetchUsers = vi.fn()
      const refetchPsychologists = vi.fn()
      const apiError = { error: { code: 'FORBIDDEN', message: 'Acesso negado' } }

      hooks.useUsers.mockReturnValue(
        queryStub<User>({ isError: true, error: apiError, refetch: refetchUsers }),
      )
      hooks.usePsychologists.mockReturnValue(
        queryStub<Psychologist>({ isError: true, error: apiError, refetch: refetchPsychologists }),
      )
      renderPanel()

      await user.click(screen.getByRole('button', { name: /tentar novamente/i }))

      expect(refetchUsers).toHaveBeenCalledTimes(1)
      expect(refetchPsychologists).toHaveBeenCalledTimes(1)
    })

    it('avisa quando não há usuário psicólogo elegível', () => {
      mockValidSources([makeUser()])
      renderPanel()

      expect(
        screen.getByText('Nenhum usuário psicólogo disponível para cadastro.'),
      ).toBeInTheDocument()
    })
  })

  describe('atualização dinâmica das opções', () => {
    it('mostra um novo candidato sem fechar o painel e sem remontar o formulário', async () => {
      const { rerender } = renderPanel()
      const originalForm = (await screen.findByLabelText(/^crp/i)).closest('form')
      if (!originalForm) throw new Error('Formulário não encontrado')

      mockValidSources([...users, newCandidate])
      rerender(panelElement(vi.fn().mockResolvedValue(undefined)))

      expect(
        await screen.findByRole('option', { name: /dr\. felipe nunes/i }),
      ).toBeInTheDocument()
      expect(screen.getByLabelText(/^crp/i).closest('form')).toBe(originalForm)
    })

    it('preserva os valores digitados quando as consultas mudam', async () => {
      const user = userEvent.setup()
      const { rerender } = renderPanel()
      const crpInput = await screen.findByLabelText(/^crp/i)
      const areaInput = screen.getByLabelText(/área de atuação/i)

      await user.type(crpInput, 'CRP-99999')
      await user.type(areaInput, 'Neuropsicologia')

      mockValidSources([...users, newCandidate], [...psychologists, linkedTo(9)])
      rerender(panelElement(vi.fn().mockResolvedValue(undefined)))

      expect(screen.getByLabelText(/^crp/i)).toBe(crpInput)
      expect(screen.getByLabelText(/^crp/i)).toHaveValue('CRP-99999')
      expect(screen.getByLabelText(/área de atuação/i)).toBe(areaInput)
      expect(screen.getByLabelText(/área de atuação/i)).toHaveValue('Neuropsicologia')
    })

    it('preserva uma seleção que continua elegível após a atualização', async () => {
      const user = userEvent.setup()
      const { rerender } = renderPanel()
      const select = await screen.findByLabelText(/usuário/i)

      await user.selectOptions(select, '8')
      expect(select).toHaveValue('8')

      mockValidSources([...users, newCandidate], psychologists)
      rerender(panelElement(vi.fn().mockResolvedValue(undefined)))

      expect(screen.getByLabelText(/usuário/i)).toHaveValue('8')
      expect(screen.getByRole('button', { name: /cadastrar psicólogo/i })).toBeEnabled()
    })

    it('bloqueia o envio quando o usuário selecionado deixa de ser elegível', async () => {
      const user = userEvent.setup()
      const { onSubmit, rerender } = renderPanel()
      const select = await screen.findByLabelText(/usuário/i)

      await user.selectOptions(select, '8')
      await user.type(screen.getByLabelText(/^crp/i), 'CRP-99999')
      await user.type(screen.getByLabelText(/área de atuação/i), 'Neuropsicologia')

      mockValidSources(users, [...psychologists, linkedTo(8)])
      rerender(panelElement(onSubmit))

      expect(screen.queryByRole('option', { name: /dr\. bruno lima/i })).not.toBeInTheDocument()
      expect(
        await screen.findByText(
          'O usuário selecionado não está mais disponível. Escolha outro usuário.',
        ),
      ).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /cadastrar psicólogo/i })).toBeDisabled()
      expect(screen.getByLabelText(/^crp/i)).toHaveValue('CRP-99999')
      expect(onSubmit).not.toHaveBeenCalled()
    })
  })

  describe('indisponibilidade e recuperação das fontes', () => {
    it('bloqueia o envio e preserva os dados quando faltam dados confiáveis', async () => {
      const user = userEvent.setup()
      const { rerender } = renderPanel()
      const crpInput = await screen.findByLabelText(/^crp/i)
      await user.type(crpInput, 'CRP-99999')
      await user.type(screen.getByLabelText(/área de atuação/i), 'Neuropsicologia')

      hooks.useUsers.mockReturnValue(queryStub<User>())
      rerender(panelElement(vi.fn().mockResolvedValue(undefined)))

      expect(
        await screen.findByText('Não foi possível validar o usuário selecionado. Tente novamente.'),
      ).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /cadastrar psicólogo/i })).toBeDisabled()
      expect(screen.getByLabelText(/^crp/i)).toHaveValue('CRP-99999')
      expect(screen.getByLabelText(/área de atuação/i)).toHaveValue('Neuropsicologia')
    })

    it('recupera as opções e libera o envio quando os dados voltam', async () => {
      const user = userEvent.setup()
      const onSubmit = vi.fn().mockResolvedValue(undefined)
      const { rerender } = renderPanel(onSubmit)
      const select = await screen.findByLabelText(/usuário/i)

      await user.selectOptions(select, '8')
      await user.type(screen.getByLabelText(/^crp/i), 'CRP-99999')
      await user.type(screen.getByLabelText(/área de atuação/i), 'Neuropsicologia')

      hooks.useUsers.mockReturnValue(queryStub<User>())
      rerender(panelElement(onSubmit))
      expect(screen.getByRole('button', { name: /cadastrar psicólogo/i })).toBeDisabled()

      mockValidSources([...users, newCandidate])
      rerender(panelElement(onSubmit))

      expect(
        await screen.findByRole('option', { name: /dr\. felipe nunes/i }),
      ).toBeInTheDocument()
      expect(screen.getByLabelText(/^crp/i)).toHaveValue('CRP-99999')
      expect(screen.getByLabelText(/área de atuação/i)).toHaveValue('Neuropsicologia')
      expect(screen.getByRole('button', { name: /cadastrar psicólogo/i })).toBeEnabled()

      await user.click(screen.getByRole('button', { name: /cadastrar psicólogo/i }))
      expect(onSubmit).toHaveBeenCalledWith({
        usuario_id: 8,
        crp: 'CRP-99999',
        area_atuacao: 'Neuropsicologia',
      })
    })

    it('avisa sobre falha de atualização quando ainda há dados utilizáveis', async () => {
      const user = userEvent.setup()
      const refetch = vi.fn()
      const { rerender } = renderPanel()
      const crpInput = await screen.findByLabelText(/^crp/i)
      await user.type(crpInput, 'CRP-99999')

      hooks.useUsers.mockReturnValue(
        queryStub<User>({
          data: users,
          isError: true,
          error: { error: { code: 'NETWORK_ERROR', message: 'Falha de rede' } },
          refetch,
        }),
      )
      rerender(panelElement(vi.fn().mockResolvedValue(undefined)))

      expect(
        await screen.findByText(/dados de usuários não puderam ser atualizados/i),
      ).toBeInTheDocument()
      expect(screen.getByLabelText(/^crp/i)).toHaveValue('CRP-99999')
      expect(screen.getByLabelText(/^crp/i).closest('form')).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: /tentar novamente/i }))
      expect(refetch).toHaveBeenCalledTimes(1)
    })
  })
})
