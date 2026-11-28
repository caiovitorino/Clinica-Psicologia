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
