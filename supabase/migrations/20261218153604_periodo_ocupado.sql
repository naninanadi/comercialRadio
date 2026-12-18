-- Dias em que o contrato realmente ocupa a janela (RN04, RN15).
-- Se foi cancelado, ocupa só até a véspera do cancelamento.
create function periodo_ocupado(inicio date, vencimento date, cancelado date)
returns daterange
language sql
immutable
as $$
  select daterange(
    inicio,
    greatest(inicio, least(vencimento + 1, coalesce(cancelado, vencimento + 1))),
    '[)'
  );
$$;

alter table contratos drop constraint janela_sem_sobreposicao;

alter table contratos add constraint janela_sem_sobreposicao
  exclude using gist (
    janela_id with =,
    periodo_ocupado(data_inicio, data_vencimento, cancelado_em) with &&
  );