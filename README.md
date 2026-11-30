# PsicoGestão: Plataforma de Gestão para Profissionais de Psicologia

Aplicação web para organizar **usuários, psicólogos e clientes/pacientes** em um só lugar, com **controle de acesso por perfil**, **auditoria das ações** e dados persistidos em **MySQL**.

Projeto da **AV3: Projeto Integrador** (Centro Universitário Jorge Amado).

| Camada | Tecnologias |
|---|---|
| Front-end | React 19, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, React Hook Form + Zod |
| Back-end | Node.js, TypeScript, Express, JWT, bcrypt, Zod |
| Banco de dados | MySQL 8 |
| Testes | `node:test` + Supertest (back-end) · Vitest + Testing Library (front-end) |

---

## Funcionalidades

- **Login** com e-mail e senha, senha protegida com hash **bcrypt** e sessão por **token JWT**.
- **Três perfis de acesso**, com permissões verificadas no back-end:

  | Perfil | O que pode fazer |
  |---|---|
  | Administrador | Gerencia usuários (criar, editar, ativar, inativar, bloquear e trocar perfil), psicólogos, pacientes e consulta a auditoria |
  | Atendente | Consulta usuários e psicólogos; cadastra e edita pacientes |
  | Psicólogo | Vê e gerencia **somente os pacientes vinculados a ele** |

- **Painel (dashboard)** com indicadores diferentes para cada perfil.
- **Pacientes:** cadastro, edição, busca por nome, filtro por situação e **inativação no lugar de exclusão**.
- **Psicólogos:** cadastro com CRP e área de atuação, vinculado a um usuário.
- **Auditoria:** login, falha de login, logout, criação e alteração de usuários e pacientes ficam registrados com autor, data/hora e IP.

---

## Estrutura do repositório

```text
database/   schema.sql (estrutura) e seed.sql (dados fictícios)
backend/    API REST em Node.js + TypeScript
frontend/   aplicação web em React + TypeScript
docs/       documentação do projeto
```

## Documentação

| Documento | Conteúdo |
|---|---|
| [docs/documentacao.md](docs/documentacao.md) | **Documento geral da AV3** (problema, requisitos, casos de uso, arquitetura, instalação, testes, conclusão) |
| [docs/banco-de-dados.md](docs/banco-de-dados.md) | DER, dicionário de dados e instalação do banco |
| [docs/api.md](docs/api.md) | Contrato completo da API |
| [docs/relatorio-funcoes.md](docs/relatorio-funcoes.md) | Função e atuação de cada integrante |

---

## Como executar

### Pré-requisitos

- **Node.js 20+** (mínimo 18)
- **MySQL 8.0+** com o cliente `mysql` no terminal

### 1. Banco de dados

Na raiz do repositório:

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p psicogestao < database/seed.sql
```

> ⚠️ O `schema.sql` **recria as tabelas e apaga os dados**. Rode o `seed.sql` logo depois.

### 2. Variáveis de ambiente

Copie o modelo e preencha com os seus valores:

```bash
cp .env.example .env            # Linux/macOS
Copy-Item .env.example .env     # Windows (PowerShell)
```

| Variável | Descrição |
|---|---|
| `DB_HOST` | Host do MySQL (ex.: `127.0.0.1`) |
| `DB_PORT` | Porta do MySQL (padrão `3306`) |
| `DB_USER` | Usuário do banco |
| `DB_PASSWORD` | Senha do usuário do banco |
| `DB_NAME` | Nome do banco: `psicogestao` |
| `PORT` | Porta da API (padrão `3000`) |
| `JWT_SECRET` | Segredo do token: **valor longo e aleatório** (a API não inicia com o valor de exemplo) |
| `JWT_EXPIRES_IN` | Validade do token (ex.: `2h`) |

O front-end usa `frontend/.env` (copie de `frontend/.env.example`; o padrão `VITE_API_BASE_URL=/api` já funciona).

> **Nunca faça commit do `.env`.** Ele já está no `.gitignore`.

### 3. Back-end

```bash
cd backend
npm install
npm run dev
```

Saída esperada:

```text
[db] Conectado ao banco "psicogestao" em 127.0.0.1:3306
[api] ouvindo na porta 3000
```

### 4. Front-end

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

Acesse **http://localhost:5173**. O Vite encaminha as chamadas `/api` para o back-end na porta 3000.

### Usuários de demonstração

Senha de todos: **`Senha@123`** (dados fictícios).

| E-mail | Perfil | Situação |
|---|---|---|
| admin@psicogestao.com | Administrador | ativo |
| ana@psicogestao.com | Psicóloga | ativo |
| bruno@psicogestao.com | Psicólogo | ativo |
| carla@psicogestao.com | Psicóloga | ativo |
| diego@psicogestao.com | Atendente | ativo |
| elisa@psicogestao.com | Psicóloga | **bloqueado** |
| gustavo@psicogestao.com | Atendente | **inativo** |

---

## Testes

Os testes **não usam o MySQL** e não alteram o banco.

```bash
cd backend && npm run typecheck && npm test
cd frontend && npm run typecheck && npm test
```

---

## Decisões e limitações

1. **Permissões:** o enunciado não definia todas. A regra adotada está em [`backend/src/config/permissions.ts`](backend/src/config/permissions.ts) e segue as descrições dos perfis no seed.
2. **Logout:** o JWT não tem estado no servidor. O logout registra `LOGOUT` na auditoria e o front-end descarta o token; não há revogação do token no servidor.
3. **Senhas:** a coluna `senha_hash` nunca é devolvida pela API. Hash e comparação usam bcrypt com custo `10`.
4. **Auditoria:** o IP vem de `req.ip`, sem confiar no cabeçalho `X-Forwarded-For`.
5. **Pendências conhecidas:** veja a seção *Limitações* em [docs/documentacao.md](docs/documentacao.md).

---

## Equipe

| Integrante | Parte |
|---|---|
| Caio Vitorino | Banco de dados MySQL |
| Fabio Telles | Front-end |
| Luiz Salles | Back-end: regras de negócio e testes |
| Mateus Bastos | Documentação geral, README e pitch |
| Thalisson Gabriel | Back-end: núcleo e segurança |

Detalhes em [docs/relatorio-funcoes.md](docs/relatorio-funcoes.md).
