import { hoje, formatar } from '../datas.js'
import { ocupaDia, corDaJanela, dinheiro, textoFormaPagamento } from '../regras.js'
import { icones } from '../icones.js'
import { esc } from '../util.js'

// Situação de cada janela HOJE.
export async function render(el, { dados }) {
  const dia = hoje()
  const contratoDeHoje = (j) => dados.contratos.find((c) => c.janela_id === j.id && ocupaDia(c, dia))

  const linha = (rotulo, valor) => `<dt>${rotulo}</dt><dd>${valor}</dd>`

  const cartao = (j) => {
    const c = contratoDeHoje(j)
    if (!c) {
      return `
        <article class="cartao-janela vazia cor-${corDaJanela(j)}">
          <h2>${esc(j.nome)}</h2>
          <p class="livre">Livre hoje</p>
          <a class="botao-cartao" href="#/contratos/novo?janela=${j.id}">Adicionar contrato</a>
        </article>`
    }
    const temPermuta = c.forma_pagamento !== 'dinheiro'
    return `
      <article class="cartao-janela cor-${corDaJanela(j)}">
        <h2>${esc(j.nome)}</h2>
        <dl>
          <dt>Anunciante:</dt>
          <dd class="com-lupa">${esc(c.anunciante.nome)}
            <a class="lupa" href="#/anunciantes?id=${c.anunciante_id}" title="Ver anunciante">${icones.lupa}</a></dd>
          ${linha('Forma de pagamento:', textoFormaPagamento[c.forma_pagamento])}
          ${temPermuta ? linha('Descrição permuta:', esc(c.descricao_permuta)) : ''}
          ${
            j.comissionada
              ? linha('Comissão:', dinheiro((Number(c.valor || 0) * Number(j.percentual_apresentador)) / 100))
              : ''
          }
          ${linha('Data de vencimento:', formatar(c.data_vencimento))}
          ${linha('Valor:', dinheiro(c.valor))}
        </dl>
        <a class="botao-cartao" href="#/contratos?id=${c.id}">Acessar contrato</a>
      </article>`
  }

  const naoComissionadas = dados.janelas.filter((j) => !j.comissionada)
  const comissionadas = dados.janelas.filter((j) => j.comissionada && contratoDeHoje(j))

  el.innerHTML = `
    <header class="cabecalho"><h1>Não comissionadas</h1><span class="cabecalho-nota">situação em ${formatar(dia)}</span></header>
    <div class="grade-janelas">${naoComissionadas.map(cartao).join('')}</div>

    <header class="cabecalho"><h1>Comissionadas</h1></header>
    ${
      comissionadas.length
        ? `<div class="grade-janelas">${comissionadas.map(cartao).join('')}</div>`
        : '<p class="vazio">Nenhuma janela comissionada no ar hoje.</p>'
    }`
}
