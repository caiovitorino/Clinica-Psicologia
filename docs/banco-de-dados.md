# Banco de dados e instalação

**Responsável:** caio  |  **SGBD:** MySQL 8.0+  |  **Banco:** `psicogestao`

## 1. Visão geral

O banco guarda os dados **administrativos** da plataforma de gestão para profissionais de psicologia: quem acessa o sistema (usuários e perfis), os psicólogos, os clientes/pacientes, o vínculo entre eles, a agenda (funcionalidade de inovação) e a auditoria das ações. **Não há prontuário nem conteúdo clínico**, apenas dados cadastrais e administrativos.

Principais decisões:

- **Senha nunca em texto puro:** a coluna `senha_hash` recebe somente o hash (bcrypt) gerado pelo back-end.
- **Sem exclusão física de pessoas:** usuários e pacientes mudam de `situacao` (ativo, inativo, bloqueado), e as chaves estrangeiras usam `ON DELETE RESTRICT` para evitar perda de histórico.
- **Auditoria imutável:** `logs_acoes` aceita só `INSERT`. Triggers bloqueiam `UPDATE` e `DELETE`, nem o administrador consegue apagar registros.
- **Regras no banco:** chaves únicas (e-mail, CRP, par psicólogo/paciente), `ENUM` para situações e `CHECK` para datas e horários coerentes.
- **Privacidade por vínculo:** o psicólogo só vê pacientes com vínculo `ativo = 1` (regra aplicada no back-end sobre a tabela `vinculos`).

## 2. DER

![DER do banco psicogestao](der.png)

Relacionamentos:

| Relação | Cardinalidade | Observação |
|---|---|---|
| perfis → usuarios | 1 : N | Todo usuário tem exatamente um perfil |
| usuarios → psicologos | 1 : 1 | Um usuário de perfil psicólogo tem um registro profissional |
| usuarios → logs_acoes | 1 : N | `usuario_id` pode ser nulo (ex.: login com e-mail inexistente) |
| usuarios → clientes_pacientes | 1 : N | Quem cadastrou o paciente (`criado_por`) |
| psicologos ↔ clientes_pacientes | N : N | Resolvida pela tabela `vinculos` |
| psicologos → agendamentos | 1 : N | Atendimentos do psicólogo |
| clientes_pacientes → agendamentos | 1 : N | Atendimentos do paciente |

## 3. Dicionário de dados

Legenda: **PK** chave primária, **FK** chave estrangeira, **UQ** valor único, **NN** não nulo.

### perfis
| Coluna | Tipo | Restrições | Descrição |
|---|---|---|---|
| id | INT UNSIGNED | PK, auto incremento | Identificador |
| nome | VARCHAR(30) | NN, UQ | `administrador`, `psicologo` ou `atendente` |
| descricao | VARCHAR(255) | | Descrição do perfil |

### usuarios
| Coluna | Tipo | Restrições | Descrição |
|---|---|---|---|
| id | INT UNSIGNED | PK | Identificador |
| perfil_id | INT UNSIGNED | NN, FK → perfis.id | Perfil de acesso |
| nome | VARCHAR(150) | NN | Nome completo |
| email | VARCHAR(150) | NN, UQ | Login do usuário |
| senha_hash | VARCHAR(255) | NN | Hash bcrypt da senha |
| situacao | ENUM('ativo','inativo','bloqueado') | NN, padrão `ativo` | Situação do acesso |
| ultimo_login | DATETIME | | Último acesso bem-sucedido |
| criado_em | DATETIME | NN, padrão agora | Data de criação |
| atualizado_em | DATETIME | NN, atualiza sozinho | Última alteração |

### psicologos
| Coluna | Tipo | Restrições | Descrição |
|---|---|---|---|
| id | INT UNSIGNED | PK | Identificador |
| usuario_id | INT UNSIGNED | NN, UQ, FK → usuarios.id | Usuário dono do perfil profissional |
| crp | VARCHAR(20) | NN, UQ | Registro no Conselho Regional de Psicologia |
| area_atuacao | VARCHAR(100) | NN | Área de atuação |
| telefone | VARCHAR(20) | | Telefone profissional |
| minibio | TEXT | | Apresentação breve |
| criado_em / atualizado_em | DATETIME | NN | Controle de datas |

### clientes_pacientes
| Coluna | Tipo | Restrições | Descrição |
|---|---|---|---|
| id | INT UNSIGNED | PK | Identificador |
| nome | VARCHAR(150) | NN | Nome completo |
| email | VARCHAR(150) | | E-mail de contato |
| telefone | VARCHAR(20) | | Telefone de contato |
| data_nascimento | DATE | NN | Data de nascimento |
| contato_emergencia | VARCHAR(150) | | Pessoa e telefone para emergência |
| observacoes_administrativas | TEXT | | Observações **administrativas** (não clínicas) |
| situacao | ENUM('ativo','inativo') | NN, padrão `ativo` | Inativar no lugar de excluir |
| criado_por | INT UNSIGNED | FK → usuarios.id, `SET NULL` | Quem cadastrou |
| criado_em / atualizado_em | DATETIME | NN | Controle de datas |

### vinculos
| Coluna | Tipo | Restrições | Descrição |
|---|---|---|---|
| id | INT UNSIGNED | PK | Identificador |
| psicologo_id | INT UNSIGNED | NN, FK → psicologos.id | Psicólogo |
| paciente_id | INT UNSIGNED | NN, FK → clientes_pacientes.id | Paciente |
| ativo | BOOLEAN (TINYINT) | NN, padrão 1 | 1 = vínculo vigente |
| data_inicio | DATE | NN, padrão hoje | Início do acompanhamento |
| data_fim | DATE | `CHECK` ≥ data_inicio | Fim do vínculo, se encerrado |
| criado_em | DATETIME | NN | Data de criação |

Restrição única: `(psicologo_id, paciente_id)`, para não duplicar o mesmo par.

### agendamentos (funcionalidade de inovação)
| Coluna | Tipo | Restrições | Descrição |
|---|---|---|---|
| id | INT UNSIGNED | PK | Identificador |
| psicologo_id | INT UNSIGNED | NN, FK → psicologos.id | Psicólogo do atendimento |
| paciente_id | INT UNSIGNED | NN, FK → clientes_pacientes.id | Paciente do atendimento |
| data_hora_inicio | DATETIME | NN | Início |
| data_hora_fim | DATETIME | NN, `CHECK` > início | Fim |
| status | ENUM('agendado','confirmado','realizado','cancelado','faltou') | NN, padrão `agendado` | Situação do atendimento |
| confirmado_em | DATETIME | | Quando foi confirmado |
| observacao | VARCHAR(255) | | Observação |
| criado_por | INT UNSIGNED | FK → usuarios.id, `SET NULL` | Quem agendou |
| criado_em / atualizado_em | DATETIME | NN | Controle de datas |

> Proposta inicial de inovação: agenda com confirmação de atendimento. Se o grupo mudar a ideia, esta é a tabela a ajustar (`entidade_inovacao` no enunciado).

### logs_acoes
| Coluna | Tipo | Restrições | Descrição |
|---|---|---|---|
| id | BIGINT UNSIGNED | PK | Identificador |
| usuario_id | INT UNSIGNED | FK → usuarios.id | Quem fez a ação (nulo se não identificado) |
| acao | VARCHAR(60) | NN | Ex.: `LOGIN`, `CRIAR_USUARIO`, `BLOQUEAR_USUARIO` |
| entidade | VARCHAR(60) | | Tabela afetada |
| entidade_id | INT UNSIGNED | | Registro afetado |
| detalhes | JSON | | Dados extras da ação |
| ip_origem | VARCHAR(45) | | IP (aceita IPv6) |
| criado_em | DATETIME | NN, padrão agora | Momento da ação |

Triggers `trg_logs_acoes_no_update` e `trg_logs_acoes_no_delete` impedem alterar ou apagar registros.

## 4. Instalação

Pré-requisito: **MySQL 8.0 ou superior** e o cliente `mysql` no terminal.

1. **Criar o banco, as tabelas e as restrições** (na raiz do repositório):
   ```bash
   mysql -u root -p < database/schema.sql
   ```
2. **Carregar os dados fictícios de demonstração:**
   ```bash
   mysql -u root -p psicogestao < database/seed.sql
   ```
3. **Configurar as variáveis de ambiente:** copie `.env.example` para `.env` e preencha `DB_USER`, `DB_PASSWORD` etc. O `.env` não vai para o GitHub.
4. **Instalar as dependências do back-end** que usam o banco: `npm i mysql2 dotenv`.
5. **Conferir a conexão:** o back-end importa o pool de `backend/src/config/database.ts` e pode chamar `testarConexao()` ao iniciar.

O `schema.sql` pode ser executado de novo a qualquer momento: ele recria as tabelas e **apaga os dados**, então rode o `seed.sql` em seguida.

### Usuários de demonstração

Senha de todos: `Senha@123` (dados fictícios, só para demonstração).

| E-mail | Perfil | Situação |
|---|---|---|
| admin@psicogestao.com | administrador | ativo |
| ana@psicogestao.com | psicólogo (CRP 03/00001) | ativo |
| bruno@psicogestao.com | psicólogo (CRP 03/00002) | ativo |
| carla@psicogestao.com | psicólogo (CRP 03/00003) | ativo |
| diego@psicogestao.com | atendente | ativo |
| elisa@psicogestao.com | psicólogo (CRP 03/00004) | **bloqueado** |
| gustavo@psicogestao.com | atendente | **inativo** |

Os três estados de usuário existem de propósito, para demonstrar no vídeo a gestão de acessos e o bloqueio de login.

## 5. Evidências de teste

Os scripts foram executados no **MySQL 8.0.46**, usando o **MySQL Workbench** (conexão `Local instance MySQL80`), e as restrições foram testadas de propósito. As capturas de tela dos resultados acompanham esta documentação.

| Teste | Resultado esperado | Resultado obtido no MySQL 8.0.46 |
|---|---|---|
| Executar `schema.sql` | Sem erros | OK: 7 tabelas e 2 triggers criadas, sem erros |
| Executar `seed.sql` | Sem erros | OK: 3 perfis, 7 usuários, 4 psicólogos, 8 pacientes, 8 vínculos, 8 agendamentos e 6 logs, com 0 avisos |
| `SHOW TABLES` | 7 tabelas | OK: `agendamentos`, `clientes_pacientes`, `logs_acoes`, `perfis`, `psicologos`, `usuarios`, `vinculos` |
| Listar usuários | 7 usuários, 1 bloqueado e 1 inativo | OK: Elisa Prado bloqueada e Gustavo Nunes inativo |
| `UPDATE` em `logs_acoes` | Bloqueado | Erro 1644: "logs_acoes é somente leitura: alteração não permitida" |
| `DELETE` em `logs_acoes` | Bloqueado | Erro 1644: "logs_acoes é somente leitura: exclusão não permitida" |
| E-mail de usuário repetido | Bloqueado | Erro 1062: valor duplicado em `usuarios.uq_usuarios_email` |
| CRP repetido | Bloqueado | Erro 1062: valor duplicado em `psicologos.uq_psicologos_crp` |
| Vínculo repetido para o mesmo par | Bloqueado | Erro 1062: valor duplicado em `vinculos.uq_vinculos_par` |
| Agendamento com fim antes do início | Bloqueado | Erro 3819: restrição `ck_agend_horario` violada |
| Usuário com perfil inexistente | Bloqueado | Erro 1452: falha de chave estrangeira |
| Apagar usuário que tem registros relacionados | Bloqueado | Erro 1451: falha de chave estrangeira |
| Pacientes ativos de um psicólogo | Só os vinculados | OK: a psicóloga Ana (id 1) vê 3 pacientes (Marcos Oliveira, Juliana Ferreira e Larissa Campos) |

### Capturas de tela

**Carga do `seed.sql`** (linhas de `INSERT` sem avisos):

![Seed executado](img/02-seed-executado.png)

**Tabelas criadas** (`SHOW TABLES`):

![Tabelas do banco](img/03-tabelas.png)

**Usuários de demonstração** (um bloqueado e um inativo):

![Usuários](img/04-usuarios.png)

**Testes de bloqueio** (cada linha vermelha é uma proteção do banco funcionando):

![Testes de bloqueio](img/05-testes-bloqueio.png)

![CRP repetido bloqueado](img/05b-teste-crp-repetido.png)

**Regra de privacidade** (a psicóloga Ana vê somente os 3 pacientes vinculados a ela):

![Pacientes da psicóloga](img/06-pacientes-da-psicologa.png)

### Consulta usada para a regra de privacidade

```sql
SELECT p.id, p.nome, p.situacao
FROM clientes_pacientes p
JOIN vinculos v ON v.paciente_id = p.id
WHERE v.psicologo_id = ? AND v.ativo = 1;
```
