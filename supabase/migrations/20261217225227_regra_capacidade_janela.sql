-- RN04: uma janela nunca recebe mais chamados do que sua capacidade
create or replace function verificar_capacidade_janela()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_capacidade integer;
  v_ocupados   integer;
begin
  -- Lê a capacidade e TRAVA a janela até o fim da operação.
  -- Se duas vendas tentarem a mesma janela ao mesmo tempo,
  -- a segunda espera a primeira terminar (RNF04).
  select capacidade into v_capacidade
  from janelas
  where id = new.janela_id
  for update;

  -- Conta quantos chamados a janela já tem (sem contar este)
  select count(*) into v_ocupados
  from chamados
  where janela_id = new.janela_id
    and id <> new.id;

  if v_ocupados >= v_capacidade then
    raise exception 'Janela % está cheia: % de % chamados ocupados.',
      new.janela_id, v_ocupados, v_capacidade;
  end if;

  return new;  -- tudo certo: pode salvar
end;
$$;

create trigger chamados_verificar_capacidade
  before insert or update of janela_id on chamados
  for each row
  execute function verificar_capacidade_janela();