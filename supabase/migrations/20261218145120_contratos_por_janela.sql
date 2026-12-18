-- só havia contratos de teste
delete from contratos;

-- saem os campos do modelo antigo
alter table contratos drop column quantidade;
alter table contratos drop column frequencia;

-- entram os campos novos
alter table contratos add column janela_id bigint not null references janelas (id);
alter table contratos add column tempo_vendido text not null
  check (tempo_vendido in ('mes', 'metade_mes', 'personalizado'));
alter table contratos add column quantidade_chamados integer not null
  check (quantidade_chamados > 0);

-- RN07: no máximo um mês, dentro do mesmo mês do calendário
alter table contratos add constraint mesmo_mes
  check (date_trunc('month', data_inicio) = date_trunc('month', data_vencimento));

-- RN04: uma janela nunca tem dois contratos (não cancelados) no mesmo dia
create extension if not exists btree_gist;

alter table contratos add constraint janela_sem_sobreposicao
  exclude using gist (
    janela_id with =,
    daterange(data_inicio, data_vencimento, '[]') with &&
  )
  where (cancelado_em is null);