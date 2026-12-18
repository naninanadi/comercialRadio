create table janelas_padrao(
  id  bigint  generated always as identity primary key,
  nome        text    not null,
  ordem       integer not null unique,
  capacidade  integer not null check (capacidade > 0)
);

create table janelas (
  id          bigint  generated always as identity primary key,
  data        date    not null,
  nome        text    not null,
  ordem       integer not null,
  capacidade  integer not null check (capacidade > 0),

  constraint so_dias_uteis check (extract(isodow from data) between 1 and 5),

  constraint ordem_unica_no_dia unique (data, ordem)
);

alter table janelas_padrao enable row level security;
alter table janelas        enable row level security;

create policy "usuario logado acessa janelas_padrao"
  on janelas_padrao for all to authenticated
  using (true) with check (true);

create policy "usuario logado acessa janelas"
  on janelas for all to authenticated
  using (true) with check (true);