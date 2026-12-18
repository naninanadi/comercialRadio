import { supabase } from './supabase.js'

// O sistema é pequeno: cada tela carrega tudo de uma vez, e as contas são feitas no front.
export async function carregar() {
  const [janelas, anunciantes, contratos, config] = await Promise.all([
    supabase.from('janelas').select('*').order('ordem'),
    supabase.from('anunciantes').select('*').order('nome'),
    supabase
      .from('contratos')
      .select('*, janela:janelas(*), anunciante:anunciantes(*)')
      .order('data_inicio'),
    supabase.from('configuracoes').select('*').maybeSingle(),
  ])
  for (const r of [janelas, anunciantes, contratos]) if (r.error) throw r.error
  return {
    janelas: janelas.data,
    anunciantes: anunciantes.data,
    contratos: contratos.data,
    // Se a tabela de configurações ainda não existir, o resto funciona mesmo assim.
    config: config.error ? null : config.data,
  }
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
  if (t.includes('tempo_vendido_check')) return 'Tempo vendido inválido.'
  if (t.includes('Invalid login credentials')) return 'Login ou senha incorretos.'
  if (t.includes('Failed to fetch')) return 'Não consegui falar com o servidor. O Supabase está ligado?'
  return erro?.message || 'Algo deu errado.'
}
