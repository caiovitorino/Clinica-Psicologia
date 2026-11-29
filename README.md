# AV3 — Plataforma de Gestão para Profissionais de Psicologia

Backend mínimo, funcional e organizado da AV3. Escopo desta entrega: **TG — Backend, Núcleo e Segurança**.

O banco `psicogestao` e o `seed.sql` **já existem**. Este projeto não executa `schema.sql` nem `seed.sql`.

## Tecnologias

- Node.js 18+ (recomendado 20+)
- TypeScript
- Express
- MySQL 8 com `mysql2`
- JWT (`jsonwebtoken`)
- bcrypt (`bcryptjs`, compatível com os hashes `$2b$` do seed)
- Zod para validação

## Instalação

```powershell
cd backend
npm install
```

Copie o template de ambiente e preencha os valores locais:

```powershell
# na raiz do repositório
Copy-Item .env.example .env

# se preferir manter o .env dentro de backend/
Copy-Item ..\.env.example .\.env
```

O back-end procura `.env` no diretório de execução e no diretório pai. **Nunca commite o `.env`.**

### Variáveis de ambiente

| Variável | Descrição |
|---|---|
| `DB_HOST` | Host do MySQL |
| `DB_PORT` | Porta do MySQL — padrão `3306` |
| `DB_USER` | Usuário do banco |
| `DB_PASSWORD` | Senha do usuário do banco |
| `DB_NAME` | Nome do banco — `psicogestao` |
| `PORT` | Porta HTTP — padrão `3000` |
| `JWT_SECRET` | Segredo de assinatura; substituir o placeholder por valor longo e aleatório |
| `JWT_EXPIRES_IN` | Validade do token — exemplo: `2h` |

A aplicação **não inicia** se alguma variável obrigatória estiver faltando ou se `JWT_SECRET` for placeholder/curto.

## Execução

```powershell
cd backend

# desenvolvimento
npm run dev

# produção local
npm run build
npm start
```

Saída esperada ao iniciar:

```text
[db] Conectado ao banco "psicogestao" em localhost:3306
[api] ouvindo na porta 3000
```

## Testes

```powershell
cd backend
npm run typecheck
npm test
```

Os testes são unitários e de integração com repositórios em memória. **Eles não conectam ao MySQL e não alteram o banco.**

## Rotas implementadas

| Método | Rota | Perfis | Descrição |
|---|---|---|---|
| `POST` | `/api/auth/login` | público | Login com e-mail e senha |
| `POST` | `/api/auth/logout` | autenticado | Registra `LOGOUT` |
| `GET` | `/api/users` | administrador, atendente | Lista usuários |
| `POST` | `/api/users` | administrador | Cria usuário |
| `PATCH` | `/api/users/:id` | administrador | Atualiza usuário |
| `GET` | `/api/audit-logs` | administrador | Consulta auditoria |

Contrato completo: [`docs/api.md`](docs/api.md).

## Decisões e limitações explícitas

1. **Autorização:** o enunciado não definia todas as permissões. Decisão adotada, baseada nas descrições dos perfis no seed:
   - `administrador`: usuários (ler/criar/editar) e auditoria;
   - `atendente`: apenas leitura de usuários;
   - `psicologo`: fora das rotas deste escopo.
   
   Se o grupo decidir que atendente também cria/edita usuários, altere `backend/src/config/permissions.ts` (uma linha). Nada foi inventado silenciosamente.

2. **Logout:** JWT é stateless. O endpoint grava `LOGOUT` e o cliente deve descartar o token. **Não há revogação server-side** porque isso exigiria nova tabela no banco (responsabilidade de Caio).

3. **Senha:** o campo `senha_hash` nunca é retornado. Hash e comparação usam bcrypt com custo `10`, compatível com os hashes do seed.

4. **Auditoria:** registra `LOGIN`, `LOGIN_FALHOU`, `LOGOUT`, `CRIAR_USUARIO` e `ATUALIZAR_USUARIO`. O IP é capturado de `req.ip` (sem confiar em `X-Forwarded-For`).

5. **Fora do escopo:** pacientes, vínculos, agendamentos, perfis e permissões dinâmicas não foram implementados.

## Estrutura

```text
backend/
  src/
    config/        # env, pool MySQL, permissões
    controllers/   # autenticação, usuários, auditoria
    repositories/  # SQL parametrizado
    services/      # bcrypt, JWT, regras de auth/users/audit
    app.ts         # composição do Express (injetável em testes)
    server.ts      # bootstrap, conexão e shutdown
    errors.ts      # ApiError, error handler, 404
    middlewares.ts # authenticate, authorize, validate
    routes.ts      # /api
    types.ts       # contratos e tipagem do Request
    utils.ts       # e-mail, IP, sanitização
    validation.ts  # schemas Zod
  tests/           # testes sem banco real
docs/api.md        # contrato da API
```

## Banco

Não executar novamente:

```text
database/schema.sql
database/seed.sql
```

A documentação do banco permanece em `docs/banco-de-dados.md` (responsabilidade de Caio).
