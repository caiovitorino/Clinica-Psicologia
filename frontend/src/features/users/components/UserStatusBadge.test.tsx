import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { UserSituation } from '../types/user'
import { USER_SITUATION_LABELS } from '../utils/userFormatters'
import { UserStatusBadge } from './UserStatusBadge'

describe('UserStatusBadge', () => {
  it.each<UserSituation>(['ativo', 'inativo', 'bloqueado'])(
    'exibe o rótulo da situação %s',
    (situacao) => {
      render(<UserStatusBadge situacao={situacao} />)

      expect(screen.getByText(USER_SITUATION_LABELS[situacao])).toBeInTheDocument()
    },
  )

  it('exibe somente o rótulo da situação recebida', () => {
    render(<UserStatusBadge situacao="bloqueado" />)

    expect(screen.getByText('Bloqueado')).toBeInTheDocument()
    expect(screen.queryByText('Ativo')).not.toBeInTheDocument()
    expect(screen.queryByText('Inativo')).not.toBeInTheDocument()
  })
})
