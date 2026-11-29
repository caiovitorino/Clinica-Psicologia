import { describe, expect, it } from 'vitest'
import type { AuditJsonValue, AuditLog } from '../types/audit'
import { NO_AUDIT_DETAILS_MESSAGE, selectAuditDetails } from './auditDetails'

function makeLog(overrides: Partial<AuditLog> = {}): AuditLog {
  return {
    id: 7,
    usuario_id: 1,
    acao: 'LOGIN',
    entidade: 'usuarios',
    entidade_id: 1,
    detalhes: { resultado: 'sucesso' },
    ip_origem: '127.0.0.1',
    criado_em: '2026-11-28T12:00:00.000Z',
    ...overrides,
  }
}

function detail(value: unknown): AuditJsonValue {
  return value as AuditJsonValue
}

describe('selectAuditDetails', () => {
  it('LOGIN + usuarios retorna somente Resultado: sucesso', () => {
    expect(selectAuditDetails(makeLog())).toEqual([
      { label: 'Resultado', value: 'sucesso' },
    ])
  })

  it('LOGOUT + usuarios retorna somente Resultado: sucesso', () => {
    expect(
      selectAuditDetails(
        makeLog({ acao: 'LOGOUT', detalhes: { resultado: 'sucesso' } }),
      ),
    ).toEqual([{ label: 'Resultado', value: 'sucesso' }])
  })

  it('CRIAR_USUARIO + usuarios retorna somente ID do perfil válido', () => {
    expect(
      selectAuditDetails(
        makeLog({ acao: 'CRIAR_USUARIO', detalhes: { perfil_id: 3 } }),
      ),
    ).toEqual([{ label: 'ID do perfil', value: '3' }])
  })

  it('CRIAR_PSICOLOGO + psicologos retorna somente ID da conta do psicólogo', () => {
    expect(
      selectAuditDetails(
        makeLog({
          acao: 'CRIAR_PSICOLOGO',
          entidade: 'psicologos',
          detalhes: { usuario_id: 9 },
        }),
      ),
    ).toEqual([{ label: 'ID da conta do psicólogo', value: '9' }])
  })

  it('CRP nunca é retornado', () => {
    const comCrpEUsuario = selectAuditDetails(
      makeLog({
        acao: 'CRIAR_PSICOLOGO',
        entidade: 'psicologos',
        detalhes: { usuario_id: 9, crp: 'CRP-12345' },
      }),
    )
    const somenteCrp = selectAuditDetails(
      makeLog({
        acao: 'CRIAR_PSICOLOGO',
        entidade: 'psicologos',
        detalhes: { crp: 'CRP-12345' },
      }),
    )

    expect(comCrpEUsuario).toEqual([
      { label: 'ID da conta do psicólogo', value: '9' },
    ])
    expect(somenteCrp).toEqual([])
  })

  it('ação correta com entidade incorreta retorna vazio', () => {
    expect(
      selectAuditDetails(
        makeLog({ acao: 'LOGIN', entidade: 'clientes_pacientes' }),
      ),
    ).toEqual([])
  })

  it('entidade correta com ação incorreta retorna vazio', () => {
    expect(
      selectAuditDetails(
        makeLog({ acao: 'BLOQUEAR_USUARIO', detalhes: { perfil_id: 3 } }),
      ),
    ).toEqual([])
  })

  it('LOGIN_FALHOU retorna vazio mesmo contendo motivo', () => {
    expect(
      selectAuditDetails(
        makeLog({ acao: 'LOGIN_FALHOU', detalhes: { motivo: 'situacao_bloqueado' } }),
      ),
    ).toEqual([])
  })

  it('BLOQUEAR_USUARIO retorna vazio', () => {
    expect(
      selectAuditDetails(
        makeLog({ acao: 'BLOQUEAR_USUARIO', detalhes: { perfil_id: 3 } }),
      ),
    ).toEqual([])
  })

  it('CRIAR_PACIENTE retorna vazio mesmo contendo nome', () => {
    expect(
      selectAuditDetails(
        makeLog({
          acao: 'CRIAR_PACIENTE',
          entidade: 'clientes_pacientes',
          detalhes: { nome: 'Paciente Sensível' },
        }),
      ),
    ).toEqual([])
  })

  it('CRIAR_VINCULO e REATIVAR_VINCULO retornam vazio', () => {
    for (const acao of ['CRIAR_VINCULO', 'REATIVAR_VINCULO']) {
      expect(
        selectAuditDetails(
          makeLog({
            acao,
            entidade: 'vinculos',
            detalhes: { psicologo_id: 2, paciente_id: 4 },
          }),
        ),
      ).toEqual([])
    }
  })

  it('ATUALIZAR_USUARIO, ATUALIZAR_PACIENTE e INATIVAR_PACIENTE retornam vazio', () => {
    const casos: Array<Partial<AuditLog>> = [
      {
        acao: 'ATUALIZAR_USUARIO',
        entidade: 'usuarios',
        detalhes: {
          campos: ['situacao'],
          antes: { situacao: 'ativo' },
          depois: { situacao: 'bloqueado' },
        } as AuditLog['detalhes'],
      },
      {
        acao: 'ATUALIZAR_PACIENTE',
        entidade: 'clientes_pacientes',
        detalhes: {
          campos: ['telefone'],
          antes: { telefone: '71' },
          depois: { telefone: '72' },
        } as AuditLog['detalhes'],
      },
      {
        acao: 'INATIVAR_PACIENTE',
        entidade: 'clientes_pacientes',
        detalhes: {
          campos: ['situacao'],
          antes: { situacao: 'ativo' },
          depois: { situacao: 'inativo' },
        } as AuditLog['detalhes'],
      },
    ]

    for (const caso of casos) {
      expect(selectAuditDetails(makeLog(caso))).toEqual([])
    }
  })

  it('ação desconhecida retorna vazio', () => {
    expect(
      selectAuditDetails(
        makeLog({ acao: 'ACAO_DESCONHECIDA', detalhes: { resultado: 'sucesso' } }),
      ),
    ).toEqual([])
  })

  it('objeto vazio retorna vazio', () => {
    expect(selectAuditDetails(makeLog({ detalhes: {} }))).toEqual([])
    expect(NO_AUDIT_DETAILS_MESSAGE).toBe('Sem detalhes consultáveis')
  })

  it('valores inválidos de resultado são rejeitados', () => {
    const invalidos: unknown[] = [
      'SUCESSO',
      ' sucesso',
      'sucesso ',
      '',
      1,
      true,
      null,
      undefined,
      [],
      {},
      Number.NaN,
      Number.POSITIVE_INFINITY,
    ]

    for (const valor of invalidos) {
      expect(
        selectAuditDetails(makeLog({ detalhes: { resultado: detail(valor) } })),
      ).toEqual([])
    }
  })

  it('strings numéricas, booleanos, arrays e objetos são rejeitados nos IDs', () => {
    const invalidos: unknown[] = ['9', true, false, [9], { id: 9 }, null, undefined]

    for (const valor of invalidos) {
      expect(
        selectAuditDetails(
          makeLog({
            acao: 'CRIAR_USUARIO',
            detalhes: { perfil_id: detail(valor) },
          }),
        ),
      ).toEqual([])
      expect(
        selectAuditDetails(
          makeLog({
            acao: 'CRIAR_PSICOLOGO',
            entidade: 'psicologos',
            detalhes: { usuario_id: detail(valor) },
          }),
        ),
      ).toEqual([])
    }
  })

  it('IDs zero, negativos, decimais, infinitos e não seguros são rejeitados', () => {
    const invalidos: unknown[] = [
      0,
      -1,
      -0.5,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      Number.MAX_SAFE_INTEGER + 1,
      -(Number.MAX_SAFE_INTEGER + 1),
    ]

    for (const valor of invalidos) {
      expect(
        selectAuditDetails(
          makeLog({
            acao: 'CRIAR_USUARIO',
            detalhes: { perfil_id: detail(valor) },
          }),
        ),
      ).toEqual([])
      expect(
        selectAuditDetails(
          makeLog({
            acao: 'CRIAR_PSICOLOGO',
            entidade: 'psicologos',
            detalhes: { usuario_id: detail(valor) },
          }),
        ),
      ).toEqual([])
    }
  })

  it('chaves não autorizadas são ignoradas mesmo misturadas a chaves autorizadas', () => {
    expect(
      selectAuditDetails(
        makeLog({
          detalhes: {
            motivo: 'usuario_inexistente',
            resultado: 'sucesso',
            crp: 'CRP-12345',
            nome: 'Paciente Sensível',
            telefone: '(71) 99999-0001',
          },
        }),
      ),
    ).toEqual([{ label: 'Resultado', value: 'sucesso' }])
  })

  it('a ordem retornada segue a allowlist, não a ordem do JSON', () => {
    expect(
      selectAuditDetails(
        makeLog({
          acao: 'CRIAR_PSICOLOGO',
          entidade: 'psicologos',
          detalhes: {
            crp: 'CRP-12345',
            resultado: 'sucesso',
            usuario_id: 9,
          },
        }),
      ).map((entry) => entry.label),
    ).toEqual(['ID da conta do psicólogo'])
  })

  it('o objeto original permanece inalterado', () => {
    const log = makeLog({
      acao: 'CRIAR_PSICOLOGO',
      entidade: 'psicologos',
      detalhes: { usuario_id: 9, crp: 'CRP-12345' },
    })
    const antes = { ...log, detalhes: { ...log.detalhes } }

    selectAuditDetails(log)

    expect(log).toEqual(antes)
    expect(log.detalhes).toEqual({ usuario_id: 9, crp: 'CRP-12345' })
  })
})
