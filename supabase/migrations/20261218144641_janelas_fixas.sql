-- 1. A distribuição por chamados não existe mais.
--    Apagar a tabela apaga junto o trigger dela.
drop table chamados;
drop function verificar_capacidade_janela();

-- 2. O modelo de janelas por dia não existe mais
drop table janelas_padrao;

-- 3. As janelas viram fixas
delete from janelas;  -- só havia janelas de teste
alter table janelas drop column data;
alter table janelas drop column capacidade;
alter table janelas add constraint janelas_ordem_unica unique (ordem);
alter table janelas add column comissionada boolean not null default false;
alter table janelas add column percentual_apresentador numeric(5, 2) not null default 20
  check (percentual_apresentador between 0 and 100);

-- 4. As 5 janelas fixas do programa (RN02)
insert into janelas (nome, ordem) values
  ('Janela 1', 1),
  ('Janela 2', 2),
  ('Janela 3', 3),
  ('Janela 4', 4),
  ('Janela 5', 5);