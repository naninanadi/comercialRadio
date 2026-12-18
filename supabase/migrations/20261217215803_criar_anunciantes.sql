create table anunciantes(
    id bigint generated always as identity primary key,
    nome text not null,
    whatsapp text,
    ativo boolean not null default true,
    criado_em timestamptz not null default now(),
    constraint whatsapp_formato check (whatsapp ~ '^[0-9]{12,13}$')
);

alter table anunciantes enable row level security;

create policy "usuario logado acessa anunciantes"
  on anunciantes
  for all
  to authenticated
  using (true)
  with check (true);