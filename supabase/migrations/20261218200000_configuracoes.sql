-- Configurações do sistema (RF de configurações): uma linha só.
create table configuracoes (
  id int primary key default 1,
  preco_por_chamado numeric(10,2) not null default 0 check (preco_por_chamado >= 0),
  dias_aviso int not null default 7 check (dias_aviso >= 0),
  mensagem_aviso text not null default 'Olá, {nome_comerciante}! Seu contrato de anúncio na rádio está perto do vencimento. Vamos renovar?',
  -- Garante que nunca exista uma segunda linha.
  constraint configuracao_unica check (id = 1)
);

insert into configuracoes default values;

alter table configuracoes enable row level security;

create policy "usuario logado acessa configuracoes"
  on configuracoes for all
  to authenticated
  using (true)
  with check (true);
