// Regras do negócio que o front calcula (o banco guarda e protege; aqui a gente só calcula).
import { hoje, somarDias, proximoDiaDePrograma, diasEntre } from './datas.js'

// Último dia em que o contrato realmente ocupa a janela (mesma conta da função periodo_ocupado do banco).
// Devolve null se ele foi cancelado antes de começar.
export function fimOcupado(c) {
  let fim = c.data_vencimento
  if (c.cancelado_em && c.cancelado_em <= fim) fim = somarDias(c.cancelado_em, -1)
  return fim < c.data_inicio ? null : fim
}

export function ocupaDia(c, dia) {
  const fim = fimOcupado(c)
  return fim !== null && dia >= c.data_inicio && dia <= fim
}

// Ativo = não foi cancelado e ainda não venceu (conta também o que está marcado para o futuro).
// Cancelar com data futura tira dos ativos na hora, mas a janela continua ocupada até a véspera.
export function estaAtivo(c, dia = hoje()) {
  return !c.cancelado_em && c.data_vencimento >= dia
}

// Um contrato por janela: o mais recente. Um contrato ativo ganha de um cancelado ou vencido.
// Os comissionados não têm janela fixa: aparecem todos os ativos ou, se não houver, só o último.
export function maisRecentePorJanela(contratos) {
  const porJanela = new Map()
  const ordenados = [...contratos].sort(
    (a, b) => estaAtivo(b) - estaAtivo(a) || (a.data_inicio < b.data_inicio ? 1 : a.data_inicio > b.data_inicio ? -1 : b.id - a.id),
  )
  for (const c of ordenados) {
    const chave = c.janela_id ?? (estaAtivo(c) ? `comissionado-${c.id}` : 'comissionado')
    if (chave === 'comissionado' && [...porJanela.values()].some((x) => x.janela_id == null)) continue
    if (!porJanela.has(chave)) porJanela.set(chave, c)
  }
  return [...porJanela.values()]
}

// Primeiro dia de programa em que a janela fica livre, depois de todos os contratos já marcados.
export function liberacaoDaJanela(janelaId, contratos, dia = hoje()) {
  let ultimo = null
  for (const c of contratos) {
    if (c.janela_id !== janelaId) continue
    const fim = fimOcupado(c)
    if (fim && fim >= dia && (!ultimo || fim > ultimo)) ultimo = fim
  }
  return proximoDiaDePrograma(ultimo ? somarDias(ultimo, 1) : dia)
}

// O contrato mais recente da janela (o atual ou o último que passou por ela).
export function ultimoContratoDaJanela(janelaId, contratos) {
  return contratos
    .filter((c) => c.janela_id === janelaId && fimOcupado(c))
    .sort((a, b) => (fimOcupado(a) < fimOcupado(b) ? 1 : -1))[0] ?? null
}

// Faturamento: janela não comissionada conta 100%; comissionada conta só a parte do apresentador.
export function valorFaturado(c) {
  let total = Number(c.valor || 0) + Number(c.valor_adicional || 0)
  if (c.janela?.comissionada) total = (total * Number(c.percentual_apresentador)) / 100
  return total
}

// Outros contratos comissionados que vão ao ar no mesmo dia da semana e horário, no mesmo período.
export function horariosRepetidos(e, contratos) {
  if (!e.data_inicio || !e.data_vencimento) return []
  return contratos
    .filter((c) => c.horarios && fimOcupado(c) && c.data_inicio <= e.data_vencimento && fimOcupado(c) >= e.data_inicio)
    .flatMap((c) =>
      Object.entries(e.horarios).flatMap(([d, lista]) =>
        lista.filter((h) => c.horarios[d]?.includes(h)).map((h) => ({ dia: d, horario: h, contrato: c })),
      ),
    )
}

// O contrato entra inteiro no mês da data de pagamento (cancelar não muda o valor).
export function faturamentoDoMes(contratos, mes = hoje().slice(0, 7)) {
  return contratos
    .filter((c) => c.data_pagamento?.startsWith(mes))
    .reduce((soma, c) => soma + valorFaturado(c), 0)
}

// Cada janela não comissionada tem uma cor (1 a 5, pela ordem); as comissionadas são verdes.
export function corDaJanela(j) {
  if (!j || j.comissionada) return 'c'
  return String((((j.ordem - 1) % 5) + 5) % 5 + 1)
}

export const textoFormaPagamento = {
  dinheiro: 'Dinheiro',
  permuta: 'Permuta',
  dinheiro_e_permuta: 'Permuta e dinheiro',
}

export const textoTempoVendido = {
  mes: 'Mês inteiro',
  metade_mes: 'Metade do mês',
  personalizado: 'Personalizado',
}

export const textoTipoAnuncio = {
  gravado: 'Gravado',
  escrito_apresentador: 'Escrito pelo apresentador',
  escrito_previamente: 'Escrito previamente',
}

export function dinheiro(v) {
  return Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

// WhatsApp: guarda só números, com o 55 do Brasil na frente.
export function normalizarWhatsapp(texto) {
  let n = String(texto ?? '').replace(/\D/g, '')
  if (n.length === 10 || n.length === 11) n = '55' + n
  return n
}

export const whatsappValido = (n) => /^[0-9]{12,13}$/.test(n)

export function formatarWhatsapp(n) {
  const m = String(n ?? '').match(/^55(\d{2})(\d{4,5})(\d{4})$/)
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : n
}

export function linkWhatsapp(numero, texto) {
  return `https://wa.me/${numero}` + (texto ? `?text=${encodeURIComponent(texto)}` : '')
}

// Avisos de vencimento. Cada aviso tem duas marcas, guardadas neste aparelho:
//   visto     = a notificação foi aberta (bolinha vermelha vira laranja)
//   resolvido = já decidiu se manda ou não a mensagem (o envelope some)
const CHAVE_AVISOS = { visto: 'avisos-vistos', resolvido: 'avisos-resolvidos' }

function lerMarcas(tipo) {
  try {
    return new Set(JSON.parse(localStorage.getItem(CHAVE_AVISOS[tipo]) || '[]'))
  } catch {
    return new Set()
  }
}

export function marcarAviso(tipo, id) {
  const marcas = lerMarcas(tipo).add(String(id))
  localStorage.setItem(CHAVE_AVISOS[tipo], JSON.stringify([...marcas]))
}

export function avisos(dados, dia = hoje()) {
  const limite = dados.config?.dias_aviso ?? 7
  const vistos = lerMarcas('visto')
  const resolvidos = lerMarcas('resolvido')
  return dados.contratos
    .filter((c) => !c.cancelado_em && c.data_vencimento >= dia && diasEntre(dia, c.data_vencimento) <= limite)
    .map((c) => ({
      contrato: c,
      dias: diasEntre(dia, c.data_vencimento),
      visto: vistos.has(String(c.id)),
      resolvido: resolvidos.has(String(c.id)),
    }))
    .sort((a, b) => a.dias - b.dias)
}

export function mensagemDeAviso(dados, nome) {
  const modelo = dados.config?.mensagem_aviso || 'Olá, {nome_comerciante}! Seu contrato de anúncio está perto do vencimento.'
  return modelo.replaceAll('{nome_comerciante}', nome)
}
