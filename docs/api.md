# API — Backend AV3

Base URL: `http://localhost:3000/api`

Todas as respostas de erro seguem o formato:

```json
{
  "error": {
    "code": "CODO_DO_ERRO",
    "message": "Mensagem legível",
    "details": {}
  }
}
```

`details` aparece apenas em erros de validação.

## Autenticação

Após o login, envie o token em todas as rotas protegidas:

```http
Authorization: Bearer <TOKEN>
```

Tokens inválidos/expirados retornam `401`. Perfil sem permissão retorna `403`.

---

## `POST /api/auth/login`

Público.

### Request

```json
{
  "email": "admin@psicogestao.com",
  "senha": "<senha_do_usuario>"
}
```

### Response `200`

```json
{
  "token": "<JWT>",
  "tipo": "Bearer",
  "usuario": {
    "id": 1,
    "nome": "Administrador Geral",
    "email": "admin@psicogestao.com",
    "perfil_id": 1,
    "perfil": "administrador",
    "situacao": "ativo",
    "ultimo_login": "2026-11-28T12:00:00.000Z",
    "criado_em": "2026-11-28T12:00:00.000Z",
    "atualizado_em": "2026-11-28T12:00:00.000Z"
  }
}
```

> `senha_hash` nunca é retornada.

### Erros

| Status | Código | Motivo |
|---|---|---|
| `400` | `VALIDATION_ERROR` | e-mail ou senha inválidos |
| `401` | `INVALID_CREDENTIALS` | e-mail/senha incorretos — gera log `LOGIN_FALHOU` |
| `403` | `ACCESS_DENIED` | usuário `inativo` ou `bloqueado` — gera log `LOGIN_FALHOU` |

Sucesso gera log `LOGIN` e atualiza `ultimo_login`.

---

## `POST /api/auth/logout`

Requer autenticação. Qualquer perfil autenticado.

### Response

`204 No Content`

Gera log `LOGOUT`. O token **não é revogado no servidor**; o cliente deve descartá-lo.

> **Limitação atual:** o logout é stateless — não existe denylist nem revogação de token no servidor. Um token emitido antes do logout continua válido até `exp` se o cliente voltar a enviá-lo. Da mesma forma, bloquear/inativar um usuário ou alterar seu perfil via `PATCH /api/users/:id` **não invalida tokens já emitidos**: a autorização usa o `perfil` gravado no JWT e a situação é verificada apenas no login. Essas mudanças só passam a valer no próximo login.

---

## `GET /api/users`

Perfis: `administrador`, `atendente`.

### Response `200`

Array de usuários sem `senha_hash`.

```json
[
  {
    "id": 1,
    "nome": "Administrador Geral",
    "email": "admin@psicogestao.com",
    "perfil_id": 1,
    "perfil": "administrador",
    "situacao": "ativo",
    "ultimo_login": null,
    "criado_em": "2026-11-28T12:00:00.000Z",
    "atualizado_em": "2026-11-28T12:00:00.000Z"
  }
]
```

---

## `POST /api/users`

Perfil: `administrador`.

### Request

```json
{
  "nome": "Novo Usuario",
  "email": "novo@psicogestao.com",
  "perfil_id": 3,
  "senha": "SenhaMinima8"
}
```

Regras de validação: nome 2–150 caracteres, e-mail válido, `perfil_id` inteiro positivo, senha com mínimo de 8 caracteres.

### Response `201`

Usuário criado, sem `senha_hash`. Situação inicial: `ativo`.

### Erros

| Status | Código | Motivo |
|---|---|---|
| `400` | `VALIDATION_ERROR` | payload inválido |
| `409` | `CONFLICT` | e-mail já cadastrado |
| `422` | `INVALID_REFERENCE` | `perfil_id` inexistente |

Gera log `CRIAR_USUARIO` sem incluir a senha nos detalhes.

---

## `PATCH /api/users/:id`

Perfil: `administrador`.

Campos aceitos: `nome`, `email`, `perfil_id`, `situacao` (`ativo`, `inativo`, `bloqueado`). Envie ao menos um.

### Request

```json
{
  "situacao": "bloqueado"
}
```

### Response `200`

Usuário atualizado, sem `senha_hash`.

### Erros

| Status | Código | Motivo |
|---|---|---|
| `400` | `VALIDATION_ERROR` | payload inválido ou vazio |
| `404` | `NOT_FOUND` | usuário inexistente |
| `409` | `CONFLICT` | e-mail duplicado |

Gera log `ATUALIZAR_USUARIO` com `campos`, `antes` e `depois`. Nenhum hash é registrado.

---

## `GET /api/audit-logs`

Perfil: `administrador`.

### Query params

| Parâmetro | Tipo | Descrição |
|---|---|---|
| `usuario_id` | inteiro | Filtra por usuário |
| `acao` | texto | Ex.: `LOGIN`, `LOGIN_FALHOU`, `CRIAR_USUARIO` |
| `entidade` | texto | Ex.: `usuarios` |
| `de` | `AAAA-MM-DD[THH:mm:ss]` | Início do período |
| `ate` | `AAAA-MM-DD[THH:mm:ss]` | Fim do período |
| `limit` | 1–100 | Padrão `20` |
| `offset` | inteiro ≥ 0 | Padrão `0` |

Exemplo:

```http
GET /api/audit-logs?acao=LOGIN_FALHOU&limit=50
```

### Response `200`

```json
[
  {
    "id": 7,
    "usuario_id": null,
    "acao": "LOGIN_FALHOU",
    "entidade": "usuarios",
    "entidade_id": null,
    "detalhes": { "motivo": "usuario_inexistente" },
    "ip_origem": "127.0.0.1",
    "criado_em": "2026-11-28T12:00:00.000Z"
  }
]
```

---

## `GET /api/psychologists`

Perfis: `administrador`, `atendente`.

Lista os registros profissionais de psicólogos e os dados públicos necessários do usuário relacionado. Não retorna `senha`, `senha_hash` nem tokens.

### Response `200`

```json
[
  {
    "id": 1,
    "usuario_id": 2,
    "crp": "03/00001",
    "area_atuacao": "Psicologia Clínica",
    "telefone": "(71) 99999-0001",
    "minibio": "Atendimento clínico de adultos (dados fictícios).",
    "criado_em": "2026-11-28T12:00:00.000Z",
    "atualizado_em": "2026-11-28T12:00:00.000Z",
    "usuario": {
      "id": 2,
      "nome": "Ana Souza",
      "email": "ana@psicogestao.com",
      "perfil": "psicologo",
      "situacao": "ativo"
    }
  }
]
```

> `id` é `psicologos.id`. `usuario.id` e `usuario_id` são `usuarios.id`. Não confundir os dois identificadores.

### Erros

| Status | Código | Motivo |
|---|---|---|
| `401` | `UNAUTHORIZED` | Token Bearer ausente |
| `401` | `INVALID_TOKEN` / `TOKEN_EXPIRED` | Token inválido ou expirado |
| `403` | `FORBIDDEN` | Perfil sem permissão de leitura |
| `500` | `INTERNAL_ERROR` | Erro não tratado |

---

## `POST /api/psychologists`

Perfil: `administrador`.

Cadastra os dados profissionais de um usuário que **já existe**. Este endpoint não cria usuário e não manipula senhas.

### Request

```json
{
  "usuario_id": 2,
  "crp": "CRP-12345",
  "area_atuacao": "Psicologia Clínica"
}
```

Regras de validação e negócio:

- `usuario_id`: inteiro positivo; deve corresponder a um usuário existente.
- O usuário informado precisa ter perfil de psicólogo (`perfil_id = 2` no seed atual).
- Um mesmo `usuario_id` não pode ter dois registros em `psicologos`.
- `crp`: obrigatório, após trim, com no máximo 20 caracteres; valor único no banco.
- `area_atuacao`: obrigatória, após trim, entre 2 e 100 caracteres.
- `telefone` e `minibio` não são aceitos por esta rota nesta entrega.

### Response `201`

```json
{
  "id": 2,
  "usuario_id": 4,
  "crp": "CRP-12345",
  "area_atuacao": "Psicologia Clínica",
  "telefone": null,
  "minibio": null,
  "criado_em": "2026-11-28T12:00:00.000Z",
  "atualizado_em": "2026-11-28T12:00:00.000Z",
  "usuario": {
    "id": 4,
    "nome": "Bruno Lima",
    "email": "bruno@psicogestao.com",
    "perfil": "psicologo",
    "situacao": "ativo"
  }
}
```

### Erros

| Status | Código | Motivo |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Payload inválido |
| `401` | `UNAUTHORIZED` | Token Bearer ausente |
| `401` | `INVALID_TOKEN` / `TOKEN_EXPIRED` | Token inválido ou expirado |
| `403` | `FORBIDDEN` | Perfil sem permissão de escrita |
| `404` | `NOT_FOUND` | Usuário informado não encontrado |
| `409` | `CONFLICT` | Usuário já cadastrado como psicólogo ou CRP duplicado |
| `422` | `INVALID_DATA` | Usuário informado não possui perfil de psicólogo |
| `422` | `INVALID_REFERENCE` | Referência inválida em caso de corrida com FK |
| `500` | `INTERNAL_ERROR` | Erro não tratado |

Gera log `CRIAR_PSICOLOGO` com `entidade = "psicologos"`, `entidade_id = psicologos.id` e `detalhes = { "usuario_id": <usuarios.id>, "crp": "<crp>" }`. Senha, hash e token nunca são registrados.

---

## Pacientes

Rotas disponíveis: `GET /api/patients`, `GET /api/patients/:id`, `POST /api/patients` e `PATCH /api/patients/:id`.

Perfis: `administrador`, `atendente` e `psicologo`.

`administrador` e `atendente` acessam todos os pacientes. `psicologo` acessa somente pacientes com vínculo ativo em `vinculos` para seu registro em `psicologos` (`usuario_id = req.auth.sub`). Um paciente de outro psicólogo ou com vínculo inativo responde `404` para não revelar existência.

`criado_por`, `criado_em`, `atualizado_em` e `situacao` enviados no body são ignorados. O backend usa `req.auth.sub` como `criado_por`, mantém `situacao = ativo` na criação e controla a inativação apenas por `PATCH`.

Psicólogo que cria paciente recebe vínculo ativo automático. Se o vínculo já existir e estiver inativo, a criação não insere duplicado: o vínculo é reativado. Não existe rota de exclusão; inativação é lógica.

### `GET /api/patients`

### Response `200`

```json
[
  {
    "id": 1,
    "nome": "Marcos Alves",
    "email": "marcos@psicogestao.com",
    "telefone": "(71) 99999-0001",
    "data_nascimento": "1990-01-10T00:00:00.000Z",
    "contato_emergencia": "Maria Alves",
    "observacoes_administrativas": null,
    "situacao": "ativo",
    "criado_em": "2026-11-29T12:00:00.000Z",
    "atualizado_em": "2026-11-29T12:00:00.000Z"
  }
]
```

> `criado_por` e `vinculos` não são expostos nestas rotas.

### `GET /api/patients/:id`

### Response `200`

Retorna um único paciente no mesmo formato de `GET /api/patients`.

### `POST /api/patients`

### Request

```json
{
  "nome": "Clara Lima",
  "email": "clara@psicogestao.com",
  "telefone": "(71) 99999-0000",
  "data_nascimento": "1995-04-10",
  "contato_emergencia": "Mae Clara",
  "observacoes_administrativas": "Atendimento inicial"
}
```

Regras: `nome` obrigatório (2–150), `data_nascimento` obrigatória no formato `AAAA-MM-DD`, `email` válido (até 150), `telefone` até 20 e `contato_emergencia` até 150. Campos opcionais vazios são normalizados para `null`.

### Response `201`

Paciente criado. Para perfil `psicologo`, cria/reativa vínculo ativo com o psicólogo do token.

### `PATCH /api/patients/:id`

Campos aceitos: `nome`, `email`, `telefone`, `data_nascimento`, `contato_emergencia`, `observacoes_administrativas` e `situacao` (`ativo` ou `inativo`). Envie ao menos um campo.

### Request

```json
{
  "situacao": "inativo"
}
```

### Response `200`

Paciente atualizado.

### Erros comuns

| Status | Código | Motivo |
|---|---|---|
| `400` | `VALIDATION_ERROR` | payload inválido ou vazio |
| `401` | `UNAUTHORIZED` / `INVALID_TOKEN` / `TOKEN_EXPIRED` | token ausente ou inválido |
| `403` | `FORBIDDEN` | perfil sem permissão ou psicólogo sem registro profissional |
| `404` | `NOT_FOUND` | paciente inexistente, de outro psicólogo ou fora de vínculo ativo |
| `500` | `INTERNAL_ERROR` | erro não tratado |

Logs de auditoria: `CRIAR_PACIENTE`, `ATUALIZAR_PACIENTE`, `INATIVAR_PACIENTE`, `CRIAR_VINCULO` e `REATIVAR_VINCULO`. `entidade` é `clientes_pacientes` ou `vinculos`; `entidade_id` é o id correspondente.

---

## Códigos de erro mapeados

| Código interno | Status HTTP | Origem |
|---|---|---|
| `VALIDATION_ERROR` | `400` | Zod |
| `UNAUTHORIZED` / `INVALID_TOKEN` / `TOKEN_EXPIRED` | `401` | Autenticação/JWT |
| `FORBIDDEN` / `ACCESS_DENIED` | `403` | Perfil ou situação |
| `NOT_FOUND` | `404` | Rota ou registro inexistente |
| `CONFLICT` / `REFERENCED` / `AUDIT_IMMUTABLE` | `409` | MySQL `1062`, FK, trigger |
| `INVALID_REFERENCE` / `INVALID_DATA` | `422` | MySQL FK/CHECK |
| `INTERNAL_ERROR` | `500` | Erro não tratado — sem stack na resposta |
