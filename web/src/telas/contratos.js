import { supabase } from '../supabase.js'
import { mensagemDeErro } from '../dados.js'
import { hoje, formatar, diasEntre } from '../datas.js'
import {
  estaAtivo, valorFaturado, corDaJanela, dinheiro, textoFormaPagamento, textoTempoVendido, textoTipoAnuncio,
} from '../regras.js'
import { textoHorarios } from '../horarios.js'
import { icones } from '../icones.js'
import { esc, avisar, mostrarErro } from '../util.js'

export async function render(el, { params, dados, recarregar }) {
  const dia = hoje()
  const ativos = dados.contratos.filter((c) => estaAtivo(c, dia))
  const historico = dados.contratos
    .filter((c) => !estaAtivo(c, dia))
    .sort((a, b) => (a.data_inicio < b.data_inicio ? 1 : -1))

  const item = (rotulo, valor) => `<div><dt>${rotulo}</dt><dd>${valor}</dd></div>`

  const cartao = (c, ativo) => `
    <article class="contrato ${String(c.id) === params.id ? 'destacado' : ''}" id="contrato-${c.id}">
      <div class="contrato-etiquetas">
        <span class="etiqueta-janela cor-${corDaJanela(c.janela)}">${esc(c.janela.nome)}</span>
        <span class="etiqueta">${c.janela.comissionada ? 'Comissionado' : 'Não comissionado'}</span>
        <span class="etiqueta">${textoTempoVendido[c.tempo_vendido] ?? c.tempo_vendido}</span>
        ${c.cancelado_em ? `<span class="etiqueta cancelado">Cancelado em ${formatar(c.cancelado_em)}</span>` : ''}
      </div>
      <dl class="contrato-dados">
        <div class="coluna">
          ${item('Anunciante:', `<a href="#/anunciantes?id=${c.anunciante_id}">${esc(c.anunciante.nome)}</a>`)}
          ${item('Quantidade de chamadas:', c.quantidade_chamados)}
          ${c.horarios ? item('Dias e horários:', textoHorarios(c.horarios).join('<br>')) : ''}
          ${item('Tipo de anúncio:', textoTipoAnuncio[c.tipo_anuncio] ?? c.tipo_anuncio)}
          ${item('Forma de pagamento:', textoFormaPagamento[c.forma_pagamento])}
          ${c.forma_pagamento !== 'dinheiro' ? item('Permuta:', esc(c.descricao_permuta)) : ''}
          ${c.valor_estimado_permuta != null ? item('Valor estimado da permuta:', dinheiro(c.valor_estimado_permuta)) : ''}
          ${c.observacao ? item('Observação:', esc(c.observacao)) : ''}
        </div>
        <div class="coluna">
          ${c.forma_pagamento !== 'permuta' ? item('Valor:', dinheiro(c.valor)) : ''}
          ${Number(c.valor_adicional) ? item('Valor adicional:', dinheiro(c.valor_adicional)) : ''}
          ${c.janela.comissionada ? item(`Comissão (${Number(c.percentual_apresentador)}%):`, dinheiro(valorFaturado(c))) : ''}
          ${item('Data de início:', formatar(c.data_inicio))}
          ${item('Data de vencimento:', formatar(c.data_vencimento))}
          ${item('Data de pagamento:', `${c.data_pagamento ? formatar(c.data_pagamento) : 'Ainda não pago'}
            <button type="button" class="lupa lupa-pequena" data-pagar="${c.id}"
              title="${c.data_pagamento ? 'Alterar' : 'Registrar'} data de pagamento" aria-label="${c.data_pagamento ? 'Alterar' : 'Registrar'} data de pagamento">${icones.lupa}</button>`)}
          ${ativo ? item('Dias até o vencimento:', Math.max(0, diasEntre(dia, c.data_vencimento))) : ''}
        </div>
      </dl>
      ${
        ativo
          ? `<div class="contrato-botoes">
              <button type="button" class="botao-cancelar" data-cancelar="${c.id}">Cancelar contrato</button>
              <a class="botao-confirmar" href="#/contratos/${c.id}/renovar">Renovar contrato</a>
            </div>`
          : ''
      }
    </article>`

  el.innerHTML = `
    <a class="botao-mais" href="#/contratos/novo" title="Criar contrato">${icones.mais}</a>
    <header class="cabecalho"><h1>Contratos ativos</h1></header>
    ${ativos.length ? ativos.map((c) => cartao(c, true)).join('') : '<p class="vazio">Nenhum contrato ativo.</p>'}
    <header class="cabecalho"><h1>Histórico de contratos</h1></header>
    ${historico.length ? historico.map((c) => cartao(c, false)).join('') : '<p class="vazio">Nenhum contrato encerrado ainda.</p>'}

    <dialog class="dialogo" data-dialogo-pagar>
      <form novalidate>
        <h2>Data de pagamento</h2>
        <p>O contrato entra no faturamento do mês desta data. Deixe vazio se ainda não foi pago.</p>
        <label class="campo"><span>Pago em</span><input type="date" name="data"></label>
        <p class="erro" hidden></p>
        <div class="botoes">
          <button type="button" class="botao-tan" data-fechar>Voltar</button>
          <button type="submit" class="botao-confirmar">Salvar</button>
        </div>
      </form>
    </dialog>

    <dialog class="dialogo" data-dialogo-cancelar>
      <form novalidate>
        <h2>Cancelar contrato</h2>
        <p>A janela fica livre a partir da data do cancelamento. O valor do contrato não muda.</p>
        <label class="campo"><span>Data do cancelamento</span><input type="date" name="data" required></label>
        <p class="erro" hidden></p>
        <div class="botoes">
          <button type="button" class="botao-tan" data-fechar>Voltar</button>
          <button type="submit" class="botao-cancelar">Cancelar contrato</button>
        </div>
      </form>
    </dialog>`

  // Cancelar: pergunta a data (padrão: hoje) e grava em cancelado_em.
  const dialogo = el.querySelector('[data-dialogo-cancelar]')
  const form = dialogo.querySelector('form')
  const erro = dialogo.querySelector('.erro')
  let contratoCancelando = null

  el.querySelectorAll('[data-cancelar]').forEach((b) =>
    b.addEventListener('click', () => {
      contratoCancelando = dados.contratos.find((c) => String(c.id) === b.dataset.cancelar)
      form.elements.data.value = dia > contratoCancelando.data_inicio ? dia : contratoCancelando.data_inicio
      form.elements.data.min = contratoCancelando.data_inicio
      mostrarErro(erro, '')
      dialogo.showModal()
    }),
  )
  dialogo.querySelector('[data-fechar]').addEventListener('click', () => dialogo.close())
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const data = form.elements.data.value
    if (!data) return mostrarErro(erro, 'Escolha a data.')
    if (data < contratoCancelando.data_inicio) return mostrarErro(erro, 'A data não pode ser antes do início do contrato.')
    const { error } = await supabase.from('contratos').update({ cancelado_em: data }).eq('id', contratoCancelando.id)
    if (error) return mostrarErro(erro, mensagemDeErro(error))
    dialogo.close()
    avisar('Contrato cancelado.')
    recarregar()
  })

  // Registrar ou alterar a data de pagamento de um contrato que já existe.
  const dialogoPagar = el.querySelector('[data-dialogo-pagar]')
  const formPagar = dialogoPagar.querySelector('form')
  const erroPagar = dialogoPagar.querySelector('.erro')
  let contratoPagando = null

  el.querySelectorAll('[data-pagar]').forEach((b) =>
    b.addEventListener('click', () => {
      contratoPagando = dados.contratos.find((c) => String(c.id) === b.dataset.pagar)
      formPagar.elements.data.value = contratoPagando.data_pagamento ?? dia
      mostrarErro(erroPagar, '')
      dialogoPagar.showModal()
    }),
  )
  dialogoPagar.querySelector('[data-fechar]').addEventListener('click', () => dialogoPagar.close())
  formPagar.addEventListener('submit', async (e) => {
    e.preventDefault()
    const data_pagamento = formPagar.elements.data.value || null
    const { error } = await supabase.from('contratos').update({ data_pagamento }).eq('id', contratoPagando.id)
    if (error) return mostrarErro(erroPagar, mensagemDeErro(error))
    dialogoPagar.close()
    avisar('Data de pagamento salva.')
    recarregar()
  })

  if (params.id) el.querySelector(`#contrato-${CSS.escape(params.id)}`)?.scrollIntoView({ block: 'center' })
}
