# Relatório de funções da equipe do PsicoGestão (AV3)

**Data:** 29 de novembro de 2026

**Equipe (5 integrantes):**

| Integrante | Função |
|---|---|
| Caio Vitorino | Banco de dados MySQL |
| Fabio Telles | Front-end |
| Luiz Salles | Back-end: regras de negócio e testes |
| Mateus Bastos | Documentação geral, README e vídeo-pitch |
| Thalisson Gabriel | Back-end: núcleo e segurança |

---

## Organização do trabalho

O trabalho foi dividido **por camadas do sistema**, de modo que cada integrante cuidasse de uma pasta diferente do repositório e os conflitos de merge fossem mínimos. Cada parte inclui também a seção correspondente da documentação.

| Pasta | Responsável |
|---|---|
| `database/` | Caio Vitorino |
| `backend/` | Thalisson Gabriel (núcleo e segurança) e Luiz Salles (regras de negócio e testes) |
| `frontend/` | Fabio Telles |
| `docs/` e `README.md` | Mateus Bastos (cada integrante entrega sua seção em `docs/`) |

**Fluxo no GitHub:** cada integrante trabalhou em uma branch própria e abriu pull request. A ordem de entrega seguiu as dependências do projeto: primeiro o banco (Caio Vitorino) e o setup do back-end (Thalisson Gabriel), depois as regras de negócio (Luiz Salles) e, em seguida, a integração do front-end (Fabio Telles). A integração final e os testes de ponta a ponta foram feitos com todo o grupo antes da gravação do vídeo.

---

## Função e atuação de cada integrante

### 1. Caio Vitorino (banco de dados MySQL)

**Função:** modelagem e implementação do banco de dados.

**Atuação no projeto:**
- Criou o `schema.sql` com o banco `psicogestao`, as tabelas, as chaves primárias e estrangeiras e as restrições (`UNIQUE`, `CHECK`, `ENUM`).
- Modelou as tabelas `perfis`, `usuarios`, `psicologos`, `clientes_pacientes`, `vinculos`, `logs_acoes` e `agendamentos` (estrutura de agenda para evolução futura).
- Criou o `seed.sql` com dados fictícios: 1 administrador, psicólogos de áreas diferentes, atendentes, pacientes e vínculos, incluindo usuários inativo e bloqueado para demonstração.
- Produziu o DER e o dicionário de dados, o `.env.example` e a conexão do back-end com o banco.
- Documentação: [banco-de-dados.md](banco-de-dados.md) (banco, instalação e evidências de teste do banco).
- Entregas no repositório: branch `feature/caio-banco`, integrada por pull request (#1).

### 2. Thalisson Gabriel (back-end: núcleo e segurança)

**Função:** estrutura do back-end, autenticação, autorização e auditoria.

**Atuação no projeto:**
- Configurou o projeto Node.js + TypeScript e a organização em rotas, controladores, serviços e repositórios.
- Implementou o login e o logout (`/api/auth/login` e `/api/auth/logout`) com senha em hash bcrypt e token JWT.
- Criou os middlewares de autenticação, autorização por perfil e validação de entrada.
- Implementou a gestão de usuários (`GET/POST /api/users` e `PATCH /api/users/:id`: ativar, bloquear, liberar e trocar perfil).
- Implementou a auditoria (`GET /api/audit-logs`) e a gravação dos logs nas ações críticas.
- Implementou o tratamento centralizado de erros.
- Escreveu os testes de senha, token, serviços e rotas de autenticação e usuários.
- Documentação: rotas de autenticação, usuários e auditoria em [api.md](api.md); seções de arquitetura, segurança e regras de negócio em [documentacao.md](documentacao.md) `[a concluir]`.
- Entregas no repositório: branch `feat/tg-backend-core`.

### 3. Luiz Salles (back-end: regras de negócio e testes)

**Função:** módulos de psicólogos e pacientes e testes automatizados.

**Atuação no projeto:**
- Implementou as rotas de psicólogos (`GET/POST /api/psychologists`) e de pacientes (`GET/POST /api/patients` e `GET/PATCH /api/patients/:id`).
- Implementou o vínculo psicólogo ↔ paciente, garantindo no back-end que cada psicólogo veja somente os seus pacientes.
- Implementou a pesquisa por nome, o filtro por situação e a inativação no lugar da exclusão.
- Escreveu os testes automatizados de psicólogos e pacientes, incluindo o isolamento por vínculo, e ampliou os testes de rotas da API.
- Documentação: rotas de psicólogos e pacientes em [api.md](api.md); plano e resultados dos testes em [documentacao.md](documentacao.md) `[a concluir]`.
- Entregas no repositório: branch `feat/backend-psicologos-pacientes`.

### 4. Fabio Telles (front-end)

**Função:** interface web e integração com a API.

**Atuação no projeto:**
- Desenvolveu a tela de login e o redirecionamento por perfil.
- Desenvolveu o painel do administrador (contadores, usuários por situação e gestão de acessos), a área do psicólogo e os painéis de cada perfil.
- Desenvolveu o cadastro, a listagem, os detalhes e a edição de pacientes, a tela de psicólogos e a tela de auditoria.
- Implementou a validação nos formulários, as mensagens de erro, os estados de carregamento e a responsividade.
- Fez o consumo real da API e conduziu a integração das branches do back-end com o front-end na branch `integration/av3-backend-completo`.
- Escreveu os testes automatizados do front-end.
- Documentação: telas, fluxo de navegação e manual do usuário em [documentacao.md](documentacao.md) `[a concluir]`.

### 5. Mateus Bastos (documentação geral, README e pitch)

**Função:** documentação do produto, README do repositório e vídeo-pitch.

**Atuação no projeto:**
- Escreveu o [README](../README.md) do repositório com a visão geral, a instalação e a execução do sistema completo.
- Escreveu a documentação geral em [documentacao.md](documentacao.md): capa, resumo, contexto e situação-problema, objetivos, público-alvo e perfis de acesso, requisitos funcionais e não funcionais, casos de uso, conclusão, limitações, melhorias e referências.
- Fez a montagem final do documento, reunindo as seções de todos os integrantes.
- Elaborou este relatório de funções.
- Elaborou o roteiro, apresentou e editou o vídeo-pitch.
- Durante a integração, testou o sistema de ponta a ponta com os três perfis e identificou um problema de privacidade no front-end (dados do usuário anterior permaneciam em cache após a troca de conta), corrigido com testes automatizados.

---

## Participação no vídeo-pitch

| Integrante | Participação |
|---|---|
| Mateus Bastos | Roteiro, apresentação e edição do vídeo |
