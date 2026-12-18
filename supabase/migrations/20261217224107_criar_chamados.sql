create table chamados (
  id          bigint generated always as identity primary key,
  contrato_id bigint not null references contratos (id) on delete cascade,
  janela_id   bigint not null references janelas (id)
);

-- deixam rápidas as contagens "quantos chamados tem nesta janela?"
create index chamados_janela_idx   on chamados (janela_id);
create index chamados_contrato_idx on chamados (contrato_id);

alter table chamados enable row level security;

create policy "usuario logado acessa chamados"
  on chamados for all to authenticated
  using (true) with check (true);