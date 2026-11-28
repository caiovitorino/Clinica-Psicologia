-- =====================================================================
-- seed.sql  |  Dados FICTÍCIOS para demonstração  |  Responsável: caio
--
-- Rodar DEPOIS do schema.sql:  mysql -u root -p psicogestao < database/seed.sql
--
-- ATENÇÃO: todos os nomes, e-mails, telefones e CRPs abaixo são inventados.
-- Senha de TODOS os usuários de demonstração: Senha@123
-- (no banco fica apenas o hash bcrypt, nunca a senha em texto puro)
-- =====================================================================

USE psicogestao;

-- Perfis -----------------------------------------------------------------
INSERT INTO perfis (id, nome, descricao) VALUES
  (1, 'administrador', 'Gerencia usuários, perfis, permissões e cadastros; consulta os logs.'),
  (2, 'psicologo',     'Acessa o próprio painel e os clientes/pacientes vinculados.'),
  (3, 'atendente',     'Realiza cadastros e consultas administrativas autorizadas.');

-- Usuários (situações variadas para demonstrar ativo/inativo/bloqueado) ---
INSERT INTO usuarios (id, perfil_id, nome, email, senha_hash, situacao, ultimo_login) VALUES
  (1, 1, 'Administrador Geral', 'admin@psicogestao.com',   '$2b$10$JZzZIVNLegd/.PztKewZ.eJkiYrae27xJ6LcAhgs1vkimuCjCej4y', 'ativo',     NOW()),
  (2, 2, 'Ana Souza',           'ana@psicogestao.com',     '$2b$10$Y1EwK4zFQ2rGa8aXMfpb9eeS9cExOOjQr9kRpmphhtoHa.ho0JvWy', 'ativo',     NOW()),
  (3, 2, 'Bruno Lima',          'bruno@psicogestao.com',   '$2b$10$qtjEFQ4BRb4wyceH79pwY.jk536eClPuH5ApoQoZKpfb/rg7U72b6', 'ativo',     NOW()),
  (4, 2, 'Carla Mendes',        'carla@psicogestao.com',   '$2b$10$4zfwHqbrsbQz/Rp55TgrPOzPKxqvrD9Pe7eqsq7WSMBim9B41WJ0C', 'ativo',     NULL),
  (5, 3, 'Diego Rocha',         'diego@psicogestao.com',   '$2b$10$699WINuiwh8g/ASlCsRjrexscK/BPEV3R3/7r8VN542o/gL76SW7W', 'ativo',     NULL),
  (6, 2, 'Elisa Prado',         'elisa@psicogestao.com',   '$2b$10$.fFbAkih363eYBSMVWDvSu.oVYf.kj6AgVER4vZder4kdigS5rf1C', 'bloqueado', NULL),
  (7, 3, 'Gustavo Nunes',       'gustavo@psicogestao.com', '$2b$10$.xSrZFT74/2hbk/36.yuMebKIazTn4xkF6Ca3yAHBHPSSyy2h40Pq', 'inativo',   NULL);

-- Psicólogos --------------------------------------------------------------
INSERT INTO psicologos (id, usuario_id, crp, area_atuacao, telefone, minibio) VALUES
  (1, 2, '03/00001', 'Psicologia Clínica',                   '(71) 99999-0001', 'Atendimento clínico de adultos (dados fictícios).'),
  (2, 3, '03/00002', 'Psicologia Organizacional e do Trabalho', '(71) 99999-0002', 'Clima organizacional e carreira (dados fictícios).'),
  (3, 4, '03/00003', 'Psicologia Escolar e Educacional',      '(71) 99999-0003', 'Apoio a escolas e estudantes (dados fictícios).'),
  (4, 6, '03/00004', 'Psicologia Hospitalar',                 '(71) 99999-0004', 'Acompanhamento hospitalar (dados fictícios).');

-- Clientes / pacientes (somente dados administrativos) -----------------------
INSERT INTO clientes_pacientes
  (id, nome, email, telefone, data_nascimento, contato_emergencia, observacoes_administrativas, situacao, criado_por) VALUES
  (1, 'Marcos Oliveira',      'marcos.oliveira@exemplo.com',  '(71) 98888-0001', '1990-04-12', 'Helena Oliveira - (71) 98888-1001', 'Prefere contato por WhatsApp.',            'ativo',   5),
  (2, 'Juliana Ferreira',     'juliana.ferreira@exemplo.com', '(71) 98888-0002', '1985-09-30', NULL,                                 NULL,                                      'ativo',   5),
  (3, 'Pedro Henrique Alves', NULL,                           '(71) 98888-0003', '2010-02-18', 'Marta Alves - (71) 98888-1003',      'Menor de idade; contato pelo responsável.', 'ativo',   1),
  (4, 'Larissa Campos',       'larissa.campos@exemplo.com',   '(71) 98888-0004', '1998-11-05', NULL,                                 'Atendimento somente no período da tarde.', 'ativo',   1),
  (5, 'Roberto Santana',      'roberto.santana@exemplo.com',  '(71) 98888-0005', '1975-07-21', NULL,                                 NULL,                                      'ativo',   5),
  (6, 'Camila Duarte',        'camila.duarte@exemplo.com',    '(71) 98888-0006', '2003-01-14', NULL,                                 NULL,                                      'ativo',   1),
  (7, 'Thiago Barros',        'thiago.barros@exemplo.com',    '(71) 98888-0007', '1992-06-08', NULL,                                 'Encerrou o acompanhamento.',               'inativo', 5),
  (8, 'Patrícia Gomes',       'patricia.gomes@exemplo.com',   '(71) 98888-0008', '1980-12-25', NULL,                                 NULL,                                      'ativo',   1);

-- Vínculos psicólogo <-> paciente ---------------------------------------------
INSERT INTO vinculos (psicologo_id, paciente_id, ativo, data_inicio, data_fim) VALUES
  (1, 1, 1, '2026-02-10', NULL),
  (1, 2, 1, '2026-03-05', NULL),
  (1, 4, 1, '2026-05-20', NULL),
  (1, 7, 0, '2026-01-15', '2026-08-30'),
  (2, 5, 1, '2026-04-02', NULL),
  (2, 8, 1, '2026-06-11', NULL),
  (3, 3, 1, '2026-03-18', NULL),
  (3, 6, 1, '2026-07-07', NULL);

-- Agendamentos (inovação) - datas relativas a hoje, para sempre haver agenda ----
INSERT INTO agendamentos
  (psicologo_id, paciente_id, data_hora_inicio, data_hora_fim, status, confirmado_em, observacao, criado_por) VALUES
  (1, 1, TIMESTAMP(CURDATE() + INTERVAL 1 DAY, '09:00:00'), TIMESTAMP(CURDATE() + INTERVAL 1 DAY, '09:50:00'), 'confirmado', NOW(), NULL,                   5),
  (1, 2, TIMESTAMP(CURDATE() + INTERVAL 1 DAY, '10:00:00'), TIMESTAMP(CURDATE() + INTERVAL 1 DAY, '10:50:00'), 'agendado',   NULL,  NULL,                   5),
  (1, 4, TIMESTAMP(CURDATE() + INTERVAL 2 DAY, '14:00:00'), TIMESTAMP(CURDATE() + INTERVAL 2 DAY, '14:50:00'), 'agendado',   NULL,  'Primeira sessão do mês', 5),
  (2, 5, TIMESTAMP(CURDATE() + INTERVAL 2 DAY, '16:00:00'), TIMESTAMP(CURDATE() + INTERVAL 2 DAY, '16:50:00'), 'confirmado', NOW(), NULL,                   1),
  (3, 3, TIMESTAMP(CURDATE() + INTERVAL 3 DAY, '08:00:00'), TIMESTAMP(CURDATE() + INTERVAL 3 DAY, '08:50:00'), 'agendado',   NULL,  NULL,                   1),
  (1, 1, TIMESTAMP(CURDATE() - INTERVAL 7 DAY, '09:00:00'), TIMESTAMP(CURDATE() - INTERVAL 7 DAY, '09:50:00'), 'realizado',  NOW(), NULL,                   5),
  (2, 8, TIMESTAMP(CURDATE() - INTERVAL 5 DAY, '15:00:00'), TIMESTAMP(CURDATE() - INTERVAL 5 DAY, '15:50:00'), 'faltou',     NULL,  'Não compareceu',        5),
  (3, 6, TIMESTAMP(CURDATE() - INTERVAL 3 DAY, '11:00:00'), TIMESTAMP(CURDATE() - INTERVAL 3 DAY, '11:50:00'), 'cancelado',  NULL,  'Cancelado pelo paciente', 1);

-- Logs de auditoria ------------------------------------------------------------
INSERT INTO logs_acoes (usuario_id, acao, entidade, entidade_id, detalhes, ip_origem) VALUES
  (1,    'LOGIN',            'usuarios',           1, '{"resultado":"sucesso"}',                       '127.0.0.1'),
  (1,    'CRIAR_USUARIO',    'usuarios',           2, '{"perfil":"psicologo"}',                        '127.0.0.1'),
  (1,    'BLOQUEAR_USUARIO', 'usuarios',           6, '{"situacao_anterior":"ativo","situacao_nova":"bloqueado"}', '127.0.0.1'),
  (5,    'CRIAR_PACIENTE',   'clientes_pacientes', 1, '{"nome":"Marcos Oliveira"}',                    '127.0.0.1'),
  (2,    'LOGIN',            'usuarios',           2, '{"resultado":"sucesso"}',                       '127.0.0.1'),
  (NULL, 'LOGIN_FALHOU',     'usuarios',        NULL, '{"motivo":"credenciais inválidas"}',            '127.0.0.1');
