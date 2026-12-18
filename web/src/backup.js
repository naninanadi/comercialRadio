// Backup: monta os arquivos no próprio navegador e baixa. Nada é enviado para lugar nenhum.
import { supabase } from './supabase.js'
import { buscarTudo } from './dados.js'
import { hoje, formatar } from './datas.js'
import { textoHorarios } from './horarios.js'
import { estaAtivo, valorFaturado, formatarWhatsapp, textoFormaPagamento, textoTempoVendido, textoTipoAnuncio } from './regras.js'

function baixar(nome, conteudo, tipo) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }))
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

// Uma célula da planilha. Número usa vírgula, como no Excel em português.
export function celula(v) {
  if (v == null) return ''
  if (typeof v === 'number') return v.toFixed(2).replace('.', ',')
  let t = String(v)
  // Texto que começa com = + - @ o Excel executaria como fórmula; o apóstrofo impede.
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`
  return /[;"\n\r]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t
}

const numero = (v) => (v == null ? null : Number(v))
const data = (s) => (s ? formatar(s) : null)

const colunas = [
  ['Contrato', (c) => String(c.id)],
  ['Anunciante', (c) => c.anunciante.nome],
  ['WhatsApp', (c) => formatarWhatsapp(c.anunciante.whatsapp)],
  ['Janela', (c) => c.janela.nome],
  ['Situação', (c) => (c.cancelado_em ? 'Cancelado' : estaAtivo(c) ? 'Ativo' : 'Encerrado')],
  ['Tempo vendido', (c) => textoTempoVendido[c.tempo_vendido]],
  ['Início', (c) => data(c.data_inicio)],
  ['Vencimento', (c) => data(c.data_vencimento)],
  ['Cancelado em', (c) => data(c.cancelado_em)],
  ['Chamadas', (c) => String(c.quantidade_chamados)],
  ['Dias e horários', (c) => (c.horarios ? textoHorarios(c.horarios).join(' | ') : null)],
  ['Tipo de anúncio', (c) => textoTipoAnuncio[c.tipo_anuncio]],
  ['Forma de pagamento', (c) => textoFormaPagamento[c.forma_pagamento]],
  ['Valor (R$)', (c) => numero(c.valor)],
  ['Valor adicional (R$)', (c) => numero(c.valor_adicional)],
  ['Parte do apresentador (%)', (c) => numero(c.percentual_apresentador)],
  ['Conta no faturamento (R$)', (c) => valorFaturado(c)],
  ['Data de pagamento', (c) => data(c.data_pagamento)],
  ['Permuta', (c) => c.descricao_permuta],
  ['Valor estimado da permuta (R$)', (c) => numero(c.valor_estimado_permuta)],
  ['Observação', (c) => c.observacao],
]

export function montarPlanilha(contratos) {
  const linhas = [colunas.map(([nome]) => nome), ...contratos.map((c) => colunas.map(([, ler]) => ler(c)))]
  // O \uFEFF no começo faz o Excel ler os acentos direito.
  return '\uFEFF' + linhas.map((l) => l.map(celula).join(';')).join('\r\n')
}

export function baixarPlanilha(contratos) {
  baixar(`contratos-${hoje()}.csv`, montarPlanilha(contratos), 'text/csv;charset=utf-8')
}

// Todas as tabelas, do jeito que estão no banco. Se uma falhar, não baixa nada pela metade.
export async function baixarBackupCompleto() {
  const backup = { gerado_em: new Date().toISOString() }
  for (const tabela of ['janelas', 'anunciantes', 'contratos', 'configuracoes']) {
    backup[tabela] = await buscarTudo(() => supabase.from(tabela).select('*').order('id'))
  }
  baixar(`backup-radio-${hoje()}.json`, JSON.stringify(backup, null, 2), 'application/json')
}
