# Documentação do PsicoGestão

> **Como este documento está montado:** cada integrante é responsável por uma seção (veja [relatorio-funcoes.md](relatorio-funcoes.md)).
> Seções marcadas com 🟡 **A PREENCHER** ainda aguardam o responsável indicado.

---

## Capa

**CENTRO UNIVERSITÁRIO JORGE AMADO**

**Curso:** Sistemas de Informação
**Disciplina:** Desenvolvimento Dinâmico, AV3: Projeto Integrador

# PsicoGestão
### Plataforma de Gestão para Profissionais de Psicologia

**Integrantes:**
- Caio Vitorino
- Fabio Telles
- Luiz Salles
- Mateus Bastos
- Thalisson Gabriel

**Salvador, 29 de novembro de 2026**

---

## Sumário

1. [Resumo](#1-resumo)
2. [Contexto e situação-problema](#2-contexto-e-situação-problema)
3. [Objetivos](#3-objetivos)
4. [Público-alvo e perfis de acesso](#4-público-alvo-e-perfis-de-acesso)
5. [Requisitos funcionais e não funcionais](#5-requisitos-funcionais-e-não-funcionais)
6. [Regras de negócio](#6-regras-de-negócio)
7. [Casos de uso](#7-casos-de-uso)
8. [Arquitetura e tecnologias](#8-arquitetura-e-tecnologias)
9. [Banco de dados: DER e dicionário de dados](#9-banco-de-dados-der-e-dicionário-de-dados)
10. [Rotas da API](#10-rotas-da-api)
11. [Telas, fluxo de navegação e manual do usuário](#11-telas-fluxo-de-navegação-e-manual-do-usuário)
12. [Instalação e execução](#12-instalação-e-execução)
13. [Plano e resultados dos testes](#13-plano-e-resultados-dos-testes)
14. [Conclusão, limitações e possíveis melhorias](#14-conclusão-limitações-e-possíveis-melhorias)
15. [Referências](#15-referências)

---

## 1. Resumo

O **PsicoGestão** é uma aplicação web que centraliza a gestão de usuários, psicólogos e clientes/pacientes de uma organização de profissionais de Psicologia. O sistema substitui controles dispersos (planilhas, agendas pessoais e aplicativos de mensagem) por um ambiente único, com **login**, **perfis de acesso** (administrador, psicólogo e atendente), **painel com indicadores**, **cadastro de psicólogos e pacientes** e **registro de auditoria** das ações relevantes.

A solução foi construída em três camadas integradas: um **front-end em React com TypeScript**, uma **API REST em Node.js com TypeScript** e um **banco de dados MySQL**. As senhas são armazenadas apenas como hash bcrypt, o acesso é controlado por token JWT e todas as permissões são verificadas no servidor. Um psicólogo enxerga somente os pacientes vinculados a ele, e nenhum registro relevante é apagado: pacientes e usuários são inativados, preservando o histórico.

---

## 2. Contexto e situação-problema

### 2.1 Contexto

Profissionais de Psicologia atuam em áreas muito diferentes: clínica, organizacional e do trabalho, escolar e educacional, hospitalar, jurídica, do esporte, entre outras. Apesar disso, compartilham dificuldades semelhantes na organização de usuários, clientes, pacientes, agenda e informações administrativas.

Com frequência esses dados ficam espalhados em planilhas, agendas pessoais, aplicativos de mensagem e documentos isolados. Essa fragmentação gera retrabalho, dificulta consultas, reduz a rastreabilidade de quem alterou o quê e aumenta o risco de acesso indevido a dados pessoais e sensíveis, um ponto crítico diante da **Lei Geral de Proteção de Dados (LGPD)** e do **sigilo profissional** previsto no Código de Ética do Psicólogo.

### 2.2 Situação-problema

Uma organização que reúne profissionais de Psicologia precisa substituir seus controles dispersos por um sistema web centralizado. Hoje:

- **não há controle confiável de acesso:** não se sabe com segurança quem pode entrar na plataforma nem o que cada pessoa pode fazer;
- **não há rastreabilidade:** não é possível saber quem alterou uma informação e quando;
- **o cadastro é repetido** em arquivos diferentes, o que gera inconsistência;
- **a administração não acompanha** quais usuários estão ativos, inativos ou bloqueados.

Além disso, o sistema precisa servir a psicólogos de **diferentes áreas**, sem impor um único modelo de atendimento, e ao mesmo tempo manter uma **administração central** capaz de cadastrar usuários, conceder e retirar acessos e acompanhar os registros.

> **Questão norteadora:** como desenvolver uma plataforma segura, organizada e flexível que centralize a gestão dos profissionais de Psicologia e de seus clientes ou pacientes, com controle de acesso, persistência em MySQL e integração completa entre front-end e back-end?

---

## 3. Objetivos

### 3.1 Objetivo geral

Desenvolver uma aplicação web integrada, com front-end, API em TypeScript e banco de dados MySQL, que centralize a gestão de usuários, psicólogos e clientes/pacientes, garantindo controle de acesso por perfil, proteção dos dados e rastreabilidade das ações.

### 3.2 Objetivos específicos

1. Modelar e implementar um banco de dados relacional MySQL com chaves, restrições e dados fictícios de demonstração.
2. Construir uma API REST em Node.js com TypeScript, organizada em rotas, controladores, serviços e acesso a dados.
3. Implementar autenticação com senha protegida por hash e sessão por token JWT.
4. Implementar autorização por perfil, validada no back-end.
5. Garantir que cada psicólogo acesse somente os pacientes vinculados a ele.
6. Registrar em auditoria as operações relevantes, com autor, data/hora e origem.
7. Criar uma interface web responsiva que consuma dados reais da API.
8. Validar os dados antes da gravação e exibir mensagens de erro compreensíveis.
9. Cobrir as regras principais com testes automatizados.
10. Documentar o problema, a solução, a instalação e o uso do sistema.

---

## 4. Público-alvo e perfis de acesso

### 4.1 Público-alvo

- **Organizações e clínicas** que reúnem psicólogos e precisam de uma administração central de acessos e cadastros.
- **Psicólogos de qualquer área de atuação** que precisam consultar e organizar os próprios clientes/pacientes com segurança.
- **Equipe administrativa** (recepção, secretaria) que realiza cadastros e consultas no dia a dia.

### 4.2 Perfis de acesso

| Perfil | Responsabilidades | Limites |
|---|---|---|
| **Administrador** | Gerencia usuários (cria, edita, ativa, inativa, bloqueia, libera e troca o perfil), cadastra psicólogos, gerencia pacientes e consulta a auditoria. | Não vê senhas (apenas o hash existe no banco) e não pode apagar registros de auditoria. |
| **Psicólogo** | Acessa o próprio painel e os pacientes vinculados a ele; cadastra e atualiza esses pacientes. | Não vê pacientes de outros psicólogos, nem usuários, psicólogos ou auditoria. |
| **Atendente** *(opcional no enunciado)* | Consulta usuários e psicólogos; cadastra, edita, inativa e reativa pacientes. | Não altera usuários e não consulta a auditoria. |

A matriz completa está implementada em [`backend/src/config/permissions.ts`](../backend/src/config/permissions.ts).

---

## 5. Requisitos funcionais e não funcionais

Legenda da situação: ✅ implementado · ⚠️ parcial · ❌ não implementado

### 5.1 Requisitos funcionais

| ID | Requisito | Perfis | Situação |
|---|---|---|---|
| RF01 | Autenticar o usuário com e-mail e senha | Todos | ✅ |
| RF02 | Encerrar a sessão (logout) | Todos | ✅ |
| RF03 | Proteger as páginas internas, exigindo login | Todos | ✅ |
| RF04 | Identificar o perfil após o login e mostrar o painel e o menu correspondentes | Todos | ✅ |
| RF05 | Exibir mensagens para credenciais inválidas, usuário bloqueado/inativo e acesso negado | Todos | ✅ |
| RF06 | Exibir painel com indicadores (usuários, psicólogos, pacientes) | Todos (indicadores por perfil) | ✅ |
| RF07 | Listar usuários filtrando por perfil e situação (ativo, inativo, bloqueado) | Administrador, Atendente | ✅ |
| RF08 | Cadastrar e editar usuários e definir o perfil de acesso | Administrador | ✅ |
| RF09 | Ativar, inativar, bloquear e liberar usuários | Administrador | ✅ |
| RF10 | Cadastrar psicólogos com CRP e área de atuação | Administrador | ✅ |
| RF11 | Editar dados de psicólogos | Administrador | ❌ |
| RF12 | Cadastrar, consultar e editar clientes/pacientes | Todos | ✅ |
| RF13 | Inativar e reativar pacientes, sem excluir | Todos | ✅ |
| RF14 | Pesquisar pacientes por nome e filtrar por situação | Todos | ✅ |
| RF15 | Vincular paciente a psicólogo | Psicólogo | ⚠️ o vínculo é criado automaticamente quando o psicólogo cadastra o paciente; o administrador ainda não escolhe o psicólogo pela interface |
| RF16 | Mostrar ao psicólogo somente os pacientes vinculados | Psicólogo | ✅ |
| RF17 | Visualizar e atualizar o próprio perfil | Psicólogo | ❌ |
| RF18 | Registrar em auditoria login, falha de login, logout e alterações de usuários e pacientes | Sistema | ✅ |
| RF19 | Consultar a auditoria com filtros (usuário, ação, entidade, período) | Administrador | ✅ |

### 5.2 Requisitos não funcionais

| ID | Categoria | Requisito | Como é atendido |
|---|---|---|---|
| RNF01 | Segurança | Senhas nunca armazenadas ou exibidas em texto puro | Hash **bcrypt** (custo 10); a coluna `senha_hash` nunca é devolvida pela API |
| RNF02 | Segurança | Autenticação stateless e com validade | Token **JWT** com expiração configurável (`JWT_EXPIRES_IN`) |
| RNF03 | Segurança | Autorização validada no servidor | Middleware `authorize` em todas as rotas protegidas, independente do que o front-end exibe |
| RNF04 | Segurança | Segredos fora do código | Variáveis de ambiente (`.env`, fora do repositório); a API não inicia com `JWT_SECRET` fraco |
| RNF05 | Integridade | Validar dados antes de gravar | Esquemas **Zod** no back-end e no front-end; restrições `NOT NULL`, `UNIQUE`, `CHECK` e chaves estrangeiras no MySQL |
| RNF06 | Privacidade | Isolamento de dados por profissional | Consultas de pacientes filtradas pelos vínculos ativos do psicólogo |
| RNF07 | Rastreabilidade | Registro imutável das ações | Tabela `logs_acoes` sem rota de exclusão ou edição |
| RNF08 | Usabilidade | Mensagens de erro compreensíveis, sem detalhes internos | Tratamento central de erros com códigos padronizados (ex.: `FORBIDDEN`, `VALIDATION_ERROR`) |
| RNF09 | Usabilidade | Interface responsiva | Layout com Tailwind CSS para desktop, tablet e celular |
| RNF10 | Manutenibilidade | Código organizado em camadas | Rotas → controladores → serviços → repositórios; front-end organizado por funcionalidade |
| RNF11 | Qualidade | Testes automatizados | 75 testes no back-end e 803 no front-end |
| RNF12 | Portabilidade | Executável seguindo o README | Scripts `schema.sql`/`seed.sql` e passo a passo no [README](../README.md) |
| RNF13 | Ética | Somente dados fictícios | O `seed.sql` contém apenas pessoas e contatos inventados |

---

## 6. Regras de negócio

> 🟡 **A PREENCHER (responsável: Thalisson Gabriel)**
>
> Sugestão de conteúdo: lista numerada das regras implementadas (ex.: RN01: só usuário autenticado acessa páginas internas; RN02: só administrador altera perfil e situação de usuários; RN03: nenhum usuário eleva a própria permissão; RN04: psicólogo só vê pacientes vinculados; RN05: inativação no lugar de exclusão; RN06: usuário bloqueado ou inativo não faz login), indicando onde cada uma é aplicada no código.

---

## 7. Casos de uso

### 7.1 Visão geral

| Caso de uso | Administrador | Atendente | Psicólogo |
|---|:---:|:---:|:---:|
| UC01: Autenticar-se | ✔ | ✔ | ✔ |
| UC02: Encerrar sessão | ✔ | ✔ | ✔ |
| UC03: Gerenciar usuários | ✔ | consulta | |
| UC04: Cadastrar psicólogo | ✔ | | |
| UC05: Cadastrar paciente | ✔ | ✔ | ✔ |
| UC06: Consultar e pesquisar pacientes | ✔ (todos) | ✔ (todos) | ✔ (só vinculados) |
| UC07: Editar, inativar e reativar paciente | ✔ | ✔ | ✔ (só vinculados) |
| UC08: Consultar auditoria | ✔ | | |

### 7.2 Descrição dos casos de uso

#### UC01: Autenticar-se
- **Ator:** qualquer usuário cadastrado.
- **Pré-condição:** o usuário possui conta.
- **Fluxo principal:**
  1. O usuário informa e-mail e senha na tela de login.
  2. O sistema compara a senha com o hash armazenado.
  3. O sistema gera um token de acesso e registra `LOGIN` na auditoria.
  4. O usuário é levado ao painel do seu perfil.
- **Fluxos alternativos:**
  - *E-mail ou senha incorretos:* o sistema exibe "Credenciais inválidas" e registra `LOGIN_FALHOU`.
  - *Usuário inativo ou bloqueado:* o acesso é negado e a tentativa é registrada.
- **Pós-condição:** sessão ativa até o logout ou a expiração do token.

#### UC02: Encerrar sessão
- **Ator:** usuário autenticado.
- **Fluxo principal:** o usuário clica em sair → o sistema registra `LOGOUT`, descarta o token e os dados em cache da sessão e volta para a tela de login.

#### UC03: Gerenciar usuários
- **Ator:** administrador (o atendente apenas consulta).
- **Pré-condição:** administrador autenticado.
- **Fluxo principal:**
  1. O administrador abre a tela **Usuários** e filtra por perfil ou situação.
  2. Cria um usuário informando nome, e-mail, perfil e senha inicial, ou edita um existente.
  3. Ativa, inativa, bloqueia ou libera o acesso, confirmando a ação.
  4. O sistema grava a alteração e registra `CRIAR_USUARIO` ou `ATUALIZAR_USUARIO` com os valores antes e depois.
- **Fluxos alternativos:**
  - *E-mail já cadastrado ou dado inválido:* o sistema recusa e aponta o campo.
  - *Usuário sem permissão:* a API responde "acesso negado" (403).

#### UC04: Cadastrar psicólogo
- **Ator:** administrador.
- **Pré-condição:** existe um usuário com perfil psicólogo ainda sem cadastro profissional.
- **Fluxo principal:** o administrador escolhe o usuário, informa CRP, área de atuação e, opcionalmente, telefone e minibio → o sistema valida e grava.
- **Fluxo alternativo:** *CRP já cadastrado:* o cadastro é recusado.

#### UC05: Cadastrar paciente
- **Atores:** administrador, atendente, psicólogo.
- **Fluxo principal:**
  1. O usuário abre **Pacientes → Novo paciente**.
  2. Informa nome e data de nascimento (obrigatórios), e-mail, telefone, contato de emergência e observações administrativas.
  3. O sistema valida, grava e registra `CRIAR_PACIENTE`.
  4. Se quem cadastrou é psicólogo, o paciente é vinculado automaticamente a ele.
- **Fluxo alternativo:** *dados inválidos:* o formulário indica os campos com erro e nada é gravado.

#### UC06: Consultar e pesquisar pacientes
- **Atores:** administrador, atendente, psicólogo.
- **Fluxo principal:** o usuário abre **Pacientes**, pesquisa por nome, e-mail ou telefone e filtra por situação; pode abrir os detalhes de um paciente.
- **Regra:** o psicólogo recebe apenas os pacientes com vínculo ativo com ele; tentar abrir outro paciente resulta em "não encontrado".

#### UC07: Editar, inativar e reativar paciente
- **Atores:** administrador, atendente, psicólogo (somente vinculados).
- **Fluxo principal:** o usuário edita os dados ou clica em **Desativar/Reativar** e confirma → o sistema grava e registra a ação na auditoria.
- **Regra:** pacientes nunca são excluídos; a inativação preserva o histórico.

#### UC08: Consultar auditoria
- **Ator:** administrador.
- **Fluxo principal:** o administrador abre **Auditoria**, filtra por usuário, ação, entidade ou período e abre os detalhes de um registro (valores antes e depois da alteração).
- **Regra:** os registros não podem ser editados nem excluídos.

---

## 8. Arquitetura e tecnologias

> 🟡 **A PREENCHER (responsável: Thalisson Gabriel)**
>
> Sugestão de conteúdo: diagrama das camadas (front-end → API → MySQL); organização do back-end em `routes`, `controllers`, `services`, `repositories` e `middlewares`; fluxo de uma requisição autenticada (token → `authenticate` → `authorize` → `validate` → serviço → banco → auditoria); tecnologias e o motivo de cada escolha; decisões de segurança.

---

## 9. Banco de dados: DER e dicionário de dados

**Responsável: Caio Vitorino.** Conteúdo completo em [banco-de-dados.md](banco-de-dados.md).

![DER do banco psicogestao](der.png)

O banco `psicogestao` possui 7 tabelas: `perfis`, `usuarios`, `psicologos`, `clientes_pacientes`, `vinculos`, `logs_acoes` e `agendamentos` (agenda já modelada no banco, ainda sem telas e rotas). O dicionário de dados de cada tabela está na [seção 3 de banco-de-dados.md](banco-de-dados.md#3-dicionário-de-dados).

---

## 10. Rotas da API

**Responsáveis: Thalisson Gabriel (auth, users, audit-logs) e Luiz Salles (psicólogos e pacientes).** Contrato completo, com exemplos de requisição, resposta e erros, em [api.md](api.md).

| Método | Rota | Perfis | Objetivo |
|---|---|---|---|
| POST | `/api/auth/login` | público | Autenticar |
| POST | `/api/auth/logout` | autenticado | Encerrar sessão |
| GET | `/api/users` | administrador, atendente | Listar usuários |
| POST | `/api/users` | administrador | Cadastrar usuário |
| PATCH | `/api/users/:id` | administrador | Atualizar dados, perfil ou situação |
| GET | `/api/profiles` | administrador | Listar perfis disponíveis |
| GET | `/api/psychologists` | administrador, atendente | Listar psicólogos |
| POST | `/api/psychologists` | administrador | Cadastrar psicólogo |
| GET | `/api/patients` | todos (psicólogo: só vinculados) | Listar pacientes |
| POST | `/api/patients` | todos | Cadastrar paciente |
| GET | `/api/patients/:id` | todos (psicólogo: só vinculados) | Consultar paciente |
| PATCH | `/api/patients/:id` | todos (psicólogo: só vinculados) | Atualizar ou inativar paciente |
| GET | `/api/audit-logs` | administrador | Consultar auditoria |

---

## 11. Telas, fluxo de navegação e manual do usuário

> 🟡 **A PREENCHER (responsável: Fabio Telles)**
>
> Sugestão de conteúdo: captura de cada tela (login, visão geral de cada perfil, pacientes, detalhe e formulário de paciente, psicólogos, usuários, auditoria); diagrama do fluxo de navegação (login → painel do perfil → módulos); manual passo a passo das tarefas principais (entrar, cadastrar paciente, pesquisar, inativar, gerenciar usuário); comportamento em celular e tablet.

---

## 12. Instalação e execução

O passo a passo completo está no [README](../README.md#como-executar), e os detalhes do banco na [seção 4 de banco-de-dados.md](banco-de-dados.md#4-instalação). Resumo:

1. Criar e popular o banco: `schema.sql` e depois `seed.sql`.
2. Copiar `.env.example` para `.env` e preencher as credenciais do banco e o `JWT_SECRET`.
3. Back-end: `cd backend && npm install && npm run dev` (porta 3000).
4. Front-end: `cd frontend && npm install && npm run dev` (porta 5173).
5. Acessar `http://localhost:5173` com um dos usuários de demonstração (senha `Senha@123`).

---

## 13. Plano e resultados dos testes

> 🟡 **A PREENCHER (responsável: Luiz Salles)**
>
> Sugestão de conteúdo: o que é testado e por quê (senha, token, serviços, rotas da API, permissões por perfil, isolamento de pacientes, validação); como executar (`npm test` em `backend/` e `frontend/`); resultado da última execução com quantidade de testes aprovados e uma captura de tela; testes manuais ponta a ponta realizados.
>
> Evidências de teste do banco já registradas por Caio Vitorino: [seção 5 de banco-de-dados.md](banco-de-dados.md#5-evidências-de-teste).

---

## 14. Conclusão, limitações e possíveis melhorias

### 14.1 Conclusão

O PsicoGestão atende ao problema proposto: substitui controles dispersos por um sistema web único, em que cada pessoa acessa somente o que o seu perfil permite. O fluxo completo funciona de ponta a ponta: uma ação feita na interface passa pela API, que verifica autenticação, permissão e validade dos dados, e é gravada no MySQL, inclusive no registro de auditoria.

Os pontos mais fortes da solução são a **segurança aplicada no servidor** (e não apenas escondendo botões), o **isolamento dos pacientes por psicólogo**, a **rastreabilidade** das ações e a **preservação do histórico** por meio da inativação no lugar da exclusão. A divisão do trabalho por camadas permitiu que cada integrante desenvolvesse uma parte do sistema em paralelo, com a integração final feita em conjunto.

### 14.2 Limitações

1. **Perfil do psicólogo:** o psicólogo ainda não consegue visualizar nem editar os próprios dados profissionais pela interface.
2. **Edição de psicólogos:** é possível cadastrar e listar psicólogos, mas não editar os dados profissionais depois do cadastro.
3. **Vínculos:** o vínculo é criado automaticamente quando o psicólogo cadastra um paciente; o administrador ainda não consegue vincular um paciente a um psicólogo específico, nem transferir pacientes.
4. **Logout:** o token não é revogado no servidor; ele continua válido até expirar, embora o front-end o descarte.
5. **Recuperação de senha:** não há fluxo de "esqueci minha senha".
6. **Interface:** o telefone do paciente é salvo sem máscara de formatação; na tabela de usuários, em telas de cerca de 1024 px, os botões de ação ficam parcialmente cortados.
7. **Agenda:** a tabela `agendamentos` já existe no banco, mas ainda não há telas nem rotas para marcar e confirmar atendimentos.

### 14.3 Possíveis melhorias

- Agenda de atendimentos com confirmação, aproveitando a tabela `agendamentos`.
- Tela "Meu perfil" para o psicólogo e edição de dados profissionais.
- Gestão de vínculos pelo administrador (vincular, transferir e encerrar com data de fim).
- Lista de tokens revogados no servidor para um logout imediato.
- Recuperação de senha por e-mail.
- Máscaras de entrada (telefone) e ajustes de layout em telas intermediárias.
- Exportação de relatórios administrativos e da auditoria.
- Prontuário e documentos com controle de acesso, respeitando o sigilo profissional.

---

## 15. Referências

BRASIL. **Lei nº 13.709, de 14 de agosto de 2018.** Lei Geral de Proteção de Dados Pessoais (LGPD). Brasília, DF: Presidência da República, 2018. Disponível em: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm. Acesso em: 29 nov. 2026.

CONSELHO FEDERAL DE PSICOLOGIA. **Resolução CFP nº 010/2005.** Aprova o Código de Ética Profissional do Psicólogo. Brasília, DF: CFP, 2005.

EXPRESS. **Express: Node.js web application framework.** Disponível em: https://expressjs.com/. Acesso em: 29 nov. 2026.

JONES, M.; BRADLEY, J.; SAKIMURA, N. **RFC 7519: JSON Web Token (JWT).** IETF, 2015. Disponível em: https://datatracker.ietf.org/doc/html/rfc7519. Acesso em: 29 nov. 2026.

MICROSOFT. **TypeScript Documentation.** Disponível em: https://www.typescriptlang.org/docs/. Acesso em: 29 nov. 2026.

NODE.JS. **Node.js Documentation.** OpenJS Foundation. Disponível em: https://nodejs.org/docs/. Acesso em: 29 nov. 2026.

ORACLE. **MySQL 8.4 Reference Manual.** Disponível em: https://dev.mysql.com/doc/refman/8.4/en/. Acesso em: 29 nov. 2026.

OWASP FOUNDATION. **Password Storage Cheat Sheet.** Disponível em: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html. Acesso em: 29 nov. 2026.

OWASP FOUNDATION. **Authorization Cheat Sheet.** Disponível em: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html. Acesso em: 29 nov. 2026.

REACT. **React Documentation.** Meta Open Source. Disponível em: https://react.dev/. Acesso em: 29 nov. 2026.

TANSTACK. **TanStack Query Documentation.** Disponível em: https://tanstack.com/query/latest. Acesso em: 29 nov. 2026.

VITE. **Vite Documentation.** Disponível em: https://vite.dev/. Acesso em: 29 nov. 2026.

ZOD. **Zod Documentation.** Disponível em: https://zod.dev/. Acesso em: 29 nov. 2026.
