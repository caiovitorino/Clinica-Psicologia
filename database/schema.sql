-- =====================================================================
-- AV3 - Plataforma de Gestão para Profissionais de Psicologia
-- schema.sql  |  MySQL 8.0+  |  Responsável: caio
--
-- Cria o banco, as tabelas, os relacionamentos e as restrições.
-- Pode ser executado mais de uma vez: ele RECRIA as tabelas (apaga os dados).
--
-- Uso:  mysql -u root -p < database/schema.sql
-- =====================================================================

CREATE DATABASE IF NOT EXISTS psicogestao
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE psicogestao;

-- Remove na ordem inversa das dependências (filhas antes das pais)
DROP TABLE IF EXISTS agendamentos;
DROP TABLE IF EXISTS logs_acoes;
DROP TABLE IF EXISTS vinculos;
DROP TABLE IF EXISTS clientes_pacientes;
DROP TABLE IF EXISTS psicologos;
DROP TABLE IF EXISTS usuarios;
DROP TABLE IF EXISTS perfis;

-- ---------------------------------------------------------------------
-- perfis: níveis de acesso (administrador, psicólogo, atendente)
-- ---------------------------------------------------------------------
CREATE TABLE perfis (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome        VARCHAR(30)  NOT NULL,
  descricao   VARCHAR(255) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_perfis_nome (nome)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- usuarios: credenciais e situação de quem acessa o sistema
-- senha_hash guarda SOMENTE o hash (bcrypt). Nunca texto puro.
-- ---------------------------------------------------------------------
CREATE TABLE usuarios (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  perfil_id      INT UNSIGNED NOT NULL,
  nome           VARCHAR(150) NOT NULL,
  email          VARCHAR(150) NOT NULL,
  senha_hash     VARCHAR(255) NOT NULL,
  situacao       ENUM('ativo','inativo','bloqueado') NOT NULL DEFAULT 'ativo',
  ultimo_login   DATETIME NULL,
  criado_em      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_email (email),
  KEY idx_usuarios_situacao (situacao),
  CONSTRAINT fk_usuarios_perfil
    FOREIGN KEY (perfil_id) REFERENCES perfis (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- psicologos: dados profissionais (1 psicólogo <-> 1 usuário)
-- ---------------------------------------------------------------------
CREATE TABLE psicologos (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id     INT UNSIGNED NOT NULL,
  crp            VARCHAR(20)  NOT NULL,
  area_atuacao   VARCHAR(100) NOT NULL,
  telefone       VARCHAR(20)  NULL,
  minibio        TEXT NULL,
  criado_em      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_psicologos_usuario (usuario_id),
  UNIQUE KEY uq_psicologos_crp (crp),
  KEY idx_psicologos_area (area_atuacao),
  CONSTRAINT fk_psicologos_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- clientes_pacientes: dados ADMINISTRATIVOS (sem prontuário/conteúdo clínico)
-- Não se exclui: usa-se situacao = 'inativo' para manter o histórico.
-- ---------------------------------------------------------------------
CREATE TABLE clientes_pacientes (
  id                          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome                        VARCHAR(150) NOT NULL,
  email                       VARCHAR(150) NULL,
  telefone                    VARCHAR(20)  NULL,
  data_nascimento             DATE NOT NULL,
  contato_emergencia          VARCHAR(150) NULL,
  observacoes_administrativas TEXT NULL,
  situacao                    ENUM('ativo','inativo') NOT NULL DEFAULT 'ativo',
  criado_por                  INT UNSIGNED NULL,
  criado_em                   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em               DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_pacientes_nome (nome),
  KEY idx_pacientes_situacao (situacao),
  CONSTRAINT fk_pacientes_criado_por
    FOREIGN KEY (criado_por) REFERENCES usuarios (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- vinculos: associação entre psicólogo e cliente/paciente (N:N)
-- O psicólogo só enxerga pacientes com vínculo ativo (regra no back-end).
-- ---------------------------------------------------------------------
CREATE TABLE vinculos (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  psicologo_id  INT UNSIGNED NOT NULL,
  paciente_id   INT UNSIGNED NOT NULL,
  ativo         BOOLEAN NOT NULL DEFAULT 1,
  data_inicio   DATE NOT NULL DEFAULT (CURRENT_DATE),
  data_fim      DATE NULL,
  criado_em     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_vinculos_par (psicologo_id, paciente_id),
  KEY idx_vinculos_paciente (paciente_id),
  CONSTRAINT fk_vinculos_psicologo
    FOREIGN KEY (psicologo_id) REFERENCES psicologos (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_vinculos_paciente
    FOREIGN KEY (paciente_id) REFERENCES clientes_pacientes (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_vinculos_datas
    CHECK (data_fim IS NULL OR data_fim >= data_inicio)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- agendamentos: tabela da FUNCIONALIDADE DE INOVAÇÃO (entidade_inovacao)
-- Proposta inicial: agenda com confirmação de atendimento.
-- Se o grupo escolher outra inovação, basta ajustar/renomear esta tabela.
-- ---------------------------------------------------------------------
CREATE TABLE agendamentos (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  psicologo_id      INT UNSIGNED NOT NULL,
  paciente_id       INT UNSIGNED NOT NULL,
  data_hora_inicio  DATETIME NOT NULL,
  data_hora_fim     DATETIME NOT NULL,
  status            ENUM('agendado','confirmado','realizado','cancelado','faltou')
                    NOT NULL DEFAULT 'agendado',
  confirmado_em     DATETIME NULL,
  observacao        VARCHAR(255) NULL,
  criado_por        INT UNSIGNED NULL,
  criado_em         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_agend_psicologo_data (psicologo_id, data_hora_inicio),
  KEY idx_agend_paciente (paciente_id),
  KEY idx_agend_status (status),
  CONSTRAINT fk_agend_psicologo
    FOREIGN KEY (psicologo_id) REFERENCES psicologos (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_agend_paciente
    FOREIGN KEY (paciente_id) REFERENCES clientes_pacientes (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_agend_criado_por
    FOREIGN KEY (criado_por) REFERENCES usuarios (id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT ck_agend_horario
    CHECK (data_hora_fim > data_hora_inicio)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- logs_acoes: auditoria. Somente INSERT: update e delete são bloqueados
-- por triggers (nem o administrador pode remover registros de auditoria).
-- usuario_id é NULL quando a ação não tem usuário (ex.: login com e-mail inexistente).
-- ---------------------------------------------------------------------
CREATE TABLE logs_acoes (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id   INT UNSIGNED NULL,
  acao         VARCHAR(60)  NOT NULL,
  entidade     VARCHAR(60)  NULL,
  entidade_id  INT UNSIGNED NULL,
  detalhes     JSON NULL,
  ip_origem    VARCHAR(45)  NULL,
  criado_em    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_logs_usuario (usuario_id),
  KEY idx_logs_acao (acao),
  KEY idx_logs_data (criado_em),
  CONSTRAINT fk_logs_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

DELIMITER $$

CREATE TRIGGER trg_logs_acoes_no_update
BEFORE UPDATE ON logs_acoes
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'logs_acoes é somente leitura: alteração não permitida';
END$$

CREATE TRIGGER trg_logs_acoes_no_delete
BEFORE DELETE ON logs_acoes
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'logs_acoes é somente leitura: exclusão não permitida';
END$$

DELIMITER ;
