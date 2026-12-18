alter table contratos drop constraint contratos_tempo_vendido_check;

alter table contratos add constraint contratos_tempo_vendido_check
  check (tempo_vendido in ('mes', 'personalizado'));