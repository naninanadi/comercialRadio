create table contratos (
  id                     bigint  generated always as identity primary key,
  anunciante_id          bigint  not null references anunciantes (id),
  data_inicio            date    not null,
  data_vencimento        date    not null,
  quantidade             integer not null check (quantidade > 0),
  frequencia             text    not null check (frequencia in ('dia', 'semana')),
  tipo_anuncio           text    not null check (tipo_anuncio in ('gravado', 'escrito_apresentador', 'escrito_previamente')),
  forma_pagamento        text    not null check (forma_pagamento in ('dinheiro', 'permuta', 'dinheiro_e_permuta')),
  valor                  numeric(10, 2) check (valor >= 0),
  valor_adicional        numeric(10, 2) check (valor_adicional >= 0),
  descricao_permuta      text,
  valor_estimado_permuta numeric(10, 2) check (valor_estimado_permuta >= 0),
  data_pagamento         date,
  observacao             text,
  cancelado_em           date,
  criado_em              timestamptz not null default now(),

  constraint periodo_valido check (data_vencimento >= data_inicio),

  constraint pagamento_coerente check (
       (forma_pagamento = 'dinheiro'           and valor is not null)
    or (forma_pagamento = 'permuta'            and descricao_permuta is not null)
    or (forma_pagamento = 'dinheiro_e_permuta' and valor is not null and descricao_permuta is not null)
  )
);

alter table contratos enable row level security;

create policy "usuario logado acessa contratos"
  on contratos for all to authenticated
  using (true) with check (true);