import { hoje, formatar } from '../datas.js'
import { ocupaDia, corDaJanela, dinheiro, textoFormaPagamento, valorFaturado } from '../regras.js'
import { textoHorarios } from '../horarios.js'
import { icones } from '../icones.js'
import { esc } from '../util.js'

// Situação de cada janela HOJE.
export async function render(el, { dados }) {
  const dia = hoje()
  const noAr = dados.contratos.filter((c) => ocupaDia(c, dia))
  const comissionados = noAr.filter((c) => c.janela.comissionada)

  const linha = (rotulo, valor) => `<dt>${rotulo}</dt><dd>${valor}</dd>`

  const cartaoVazio = (j) => `
    <article class="cartao-janela vazia cor-${corDaJanela(j)}">
      <h2>${esc(j.nome)}</h2>
      <p class="livre">Livre hoje</p>
      <a class="botao-cartao" href="#/contratos/novo?janela=${j.id}">Adicionar contrato</a>
    </article>`

  const cartao = (c) => `
    <article class="cartao-janela cor-${corDaJanela(c.janela)}">
      <h2>${esc(c.janela.nome)}</h2>
      <dl>
        <dt>Anunciante:</dt>
        <dd class="com-lupa">${esc(c.anunciante.nome)}
          <a class="lupa" href="#/anunciantes?id=${c.anunciante_id}" title="Ver anunciante">${icones.lupa}</a></dd>
        ${c.horarios ? linha('Dias e horários:', textoHorarios(c.horarios).join('<br>')) : ''}
        ${linha('Forma de pagamento:', textoFormaPagamento[c.forma_pagamento])}
        ${c.forma_pagamento !== 'dinheiro' ? linha('Descrição permuta:', esc(c.descricao_permuta)) : ''}
        ${linha('Data de vencimento:', formatar(c.data_vencimento))}
        ${linha('Valor:', dinheiro(c.valor))}
        ${c.janela.comissionada ? linha('Comissão:', dinheiro(valorFaturado(c))) : ''}
      </dl>
      <a class="botao-cartao" href="#/contratos?id=${c.id}">Acessar contrato</a>
    </article>`

  const situacao = (j) => {
    const c = noAr.find((x) => x.janela_id === j.id)
    return c ? cartao(c) : cartaoVazio(j)
  }

  el.innerHTML = `
    <header class="cabecalho"><h1>Não comissionadas</h1><span class="cabecalho-nota">situação em ${formatar(dia)}</span></header>
    <div class="grade-janelas">${dados.janelas.map(situacao).join('')}</div>

    <header class="cabecalho"><h1>Comissionadas</h1></header>
    ${
      comissionados.length
        ? `<div class="grade-janelas">${comissionados.map(cartao).join('')}</div>`
        : '<p class="vazio">Nenhum contrato comissionado em vigor hoje.</p>'
    }`
}
