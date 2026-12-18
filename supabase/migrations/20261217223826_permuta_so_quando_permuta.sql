alter table contratos add constraint permuta_coerente check (
  forma_pagamento <> 'dinheiro' or (descricao_permuta is null and valor_estimado_permuta is null)
);