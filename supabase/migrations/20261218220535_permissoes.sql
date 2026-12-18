-- 1. Começa do zero: ninguém acessa nada pelo site
revoke all on anunciantes, contratos, janelas, configuracoes from anon, authenticated;

-- 2. Quem fez login pode ver, criar e editar (apagar, não)
grant select, insert, update on anunciantes, contratos to authenticated;

-- 3. As 5 janelas e as configurações já existem: só ver e editar
grant select, update on janelas, configuracoes to authenticated;

-- 4. A regra que impede dois contratos no mesmo dia usa esta função
grant execute on function periodo_ocupado(date, date, date) to authenticated;