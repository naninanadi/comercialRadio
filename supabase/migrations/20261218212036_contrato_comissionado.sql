-- 1. Contrato comissionado não ocupa nenhuma das 5 janelas do programa
alter table contratos alter column janela_id drop not null;

-- 2. O que só o comissionado tem: dias com horários e a parte do apresentador
alter table contratos add column horarios jsonb;
alter table contratos add column percentual_apresentador numeric(5, 2)
  check (percentual_apresentador between 0 and 100);

-- 3. Ou o contrato é de uma janela, ou é comissionado. Nunca os dois, nunca nenhum.
alter table contratos add constraint comissionado_coerente check (
  (janela_id is not null and horarios is null and percentual_apresentador is null)
  or
  (janela_id is null and horarios is not null and percentual_apresentador is not null
    and jsonb_typeof(horarios) = 'object' and horarios <> '{}')
);

-- 4. Isso agora fica no contrato, então sai da tabela de janelas
alter table janelas drop column comissionada;
alter table janelas drop column percentual_apresentador;