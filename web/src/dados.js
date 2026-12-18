import { supabase } from './supabase.js'

// O Supabase devolve no máximo 1000 linhas por consulta. Aqui a gente pede de 1000 em 1000 até acabar.
// "consulta" é uma função que monta a consulta de novo a cada parte, sempre na mesma ordem.
const PARTE = 1000
export async function buscarTudo(consulta) {
  const tudo = []
  for (;;) {
    const { data, error } = await consulta().range(tudo.length, tudo.length + PARTE - 1)
    if (error) throw error
    tudo.push(...data)
    if (data.length < PARTE) return tudo
  }
}

// O sistema é pequeno: cada tela carrega tudo de uma vez, e as contas são feitas no front.
export async function carregar() {
  const [janelas, anunciantes, contratos, config] = await Promise.all([
    buscarTudo(() => supabase.from('janelas').select('*').order('ordem')),
    buscarTudo(() => supabase.from('anunciantes').select('*').order('nome').order('id')),
    buscarTudo(() =>
      supabase
        .from('contratos')
        .select('*, janela:janelas(*), anunciante:anunciantes(*)')
        .order('data_inicio')
        .order('id'),
    ),
    supabase.from('configuracoes').select('*').maybeSingle(),
  ])
  // Contrato comissionado não usa nenhuma das 5 janelas (janela_id vazio).
  // Damos a ele uma "janela" de mentira, para as telas mostrarem nome e cor do mesmo jeito.
  for (const c of contratos) c.janela ??= { id: null, nome: 'Comissionada', comissionada: true }
  // Se a tabela de configurações ainda não existir, o resto funciona mesmo assim.
  return { janelas, anunciantes, contratos, config: config.error ? null : config.data }
}

// Traduz os erros do banco (os nomes das regras que você criou) para mensagens que seu pai entenda.
export function mensagemDeErro(erro) {
  const t = `${erro?.message ?? ''} ${erro?.details ?? ''}`
  if (t.includes('janela_sem_sobreposicao'))
    return 'Essa janela já tem um contrato nesses dias. Escolha outra data de início ou outra janela.'
  if (t.includes('whatsapp_formato'))
    return 'O WhatsApp precisa ter DDD e número, por exemplo (11) 91234-5678.'
  if (t.includes('pagamento_coerente')) return 'Preencha o valor e/ou a descrição da permuta.'
  if (t.includes('permuta_coerente')) return 'Pagamento em dinheiro não leva descrição de permuta.'
  if (t.includes('periodo_valido')) return 'A data de vencimento não pode ser antes da data de início.'
  if (t.includes('comissionado_coerente')) return 'Contrato comissionado precisa de dias, horários e da porcentagem do apresentador.'
  if (t.includes("'horarios' column") || t.includes("'percentual_apresentador' column"))
    return 'Falta rodar a migração do contrato comissionado no banco.'
  if (t.includes('tempo_vendido_check')) return 'Tempo vendido inválido.'
  if (t.includes('Invalid login credentials')) return 'Login ou senha incorretos.'
  if (t.includes('Failed to fetch')) return 'Não consegui falar com o servidor. O Supabase está ligado?'
  return erro?.message || 'Algo deu errado.'
}
