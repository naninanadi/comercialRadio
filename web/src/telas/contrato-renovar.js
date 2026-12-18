// Renovar: copia o contrato anterior e coloca o período logo depois dele. Tudo pode ser editado.
import { supabase } from '../supabase.js'
import { mensagemDeErro } from '../dados.js'
import { cabecalhoForm } from '../layout.js'
import { hoje, vencimentoDoMes, somarDias, somarMeses } from '../datas.js'
import { contarChamadas } from '../horarios.js'
import { htmlHorarios, ligarHorarios } from './horarios-campos.js'
import { liberacaoDaJanela, corDaJanela } from '../regras.js'
import {
  htmlPeriodo, ligarPeriodo, htmlPagamento, ligarPagamento, validarPeriodo, validarPagamento, montarContrato,
} from './contrato-campos.js'
import { esc, mostrarErro, avisar } from '../util.js'

export async function render(el, { id, dados }) {
  const anterior = dados.contratos.find((c) => String(c.id) === id)
  if (!anterior) {
    el.innerHTML = `${cabecalhoForm('Renovar contrato', '#/contratos')}<p class="vazio">Contrato não encontrado.</p>`
    return
  }

  // A renovação começa no primeiro dia de programa em que a janela fica livre.
  // O comissionado não depende de janela: começa no dia seguinte ao vencimento.
  const comissionado = anterior.janela.comissionada
  const diaSeguinte = somarDias(anterior.data_vencimento, 1)
  const liberacao = comissionado
    ? diaSeguinte > hoje() ? diaSeguinte : hoje()
    : liberacaoDaJanela(anterior.janela_id, dados.contratos)
  const tempo = anterior.tempo_vendido === 'personalizado' ? 'personalizado' : 'mes'
  let inicio = liberacao
  let vencimento = vencimentoDoMes(inicio)
  if (tempo === 'personalizado') {
    // Personalizado: o mesmo período, um mês para frente.
    const inicioMaisUmMes = somarMeses(anterior.data_inicio, 1)
    inicio = inicioMaisUmMes > liberacao ? inicioMaisUmMes : liberacao
    vencimento = somarMeses(anterior.data_vencimento, 1)
    if (vencimento < inicio) vencimento = inicio
  }

  const e = {
    comissionado,
    horarios: comissionado ? structuredClone(anterior.horarios) : null,
    percentual_apresentador: anterior.percentual_apresentador ?? '',
    janela_id: anterior.janela_id,
    minInicio: liberacao,
    anunciante_id: String(anterior.anunciante_id),
    tempo_vendido: tempo,
    data_inicio: inicio,
    data_vencimento: vencimento,
    quantidade_chamados: contarChamadas(inicio, vencimento, anterior.horarios),
    forma_pagamento: anterior.forma_pagamento,
    valor: anterior.valor ?? '',
    valorEditado: true, // mantém o valor combinado no contrato anterior
    descricao_permuta: anterior.descricao_permuta ?? '',
    tipo_anuncio: anterior.tipo_anuncio,
    data_pagamento: '',
    valor_adicional: '', // cobrado uma vez só: não repete na renovação
    valor_estimado_permuta: anterior.valor_estimado_permuta ?? '',
    observacao: anterior.observacao ?? '',
  }

  el.innerHTML = `
    ${cabecalhoForm('Renovar contrato', `#/contratos?id=${anterior.id}`)}
    <form class="painel duas-colunas" novalidate>
      <section>
        <span class="etiqueta-janela grande cor-${corDaJanela(anterior.janela)}">${esc(anterior.janela.nome)}</span>
        <dl class="anunciante-fixo"><dt>Anunciante:</dt><dd>${esc(anterior.anunciante.nome)}</dd></dl>
        ${comissionado ? htmlHorarios() : ''}
        ${htmlPeriodo(e)}
      </section>
      <section>
        ${htmlPagamento(e)}
        <p class="erro" hidden></p>
        <button type="submit" class="botao-confirmar">Confirmar</button>
      </section>
    </form>`

  const form = el.querySelector('form')
  const erro = el.querySelector('.erro')
  const pagamento = ligarPagamento(form, e, Number(dados.config?.preco_por_chamado) || 0)
  const periodo = ligarPeriodo(form, e, () => pagamento.sugerir(), { travarInicio: true })
  if (comissionado) ligarHorarios(form, e, periodo.recalcular)

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault()
    const problema = validarPeriodo(e) || validarPagamento(e)
    if (problema) return mostrarErro(erro, problema)
    const botao = form.querySelector('[type=submit]')
    botao.disabled = true
    const { data, error } = await supabase.from('contratos').insert(montarContrato(e)).select('id').single()
    botao.disabled = false
    if (error) return mostrarErro(erro, mensagemDeErro(error))
    avisar('Contrato renovado!')
    location.hash = `#/contratos?id=${data.id}`
  })
}
