import { supabase } from '../supabase.js'
import { mensagemDeErro } from '../dados.js'
import {
  estaAtivo, maisRecentePorJanela, corDaJanela, dinheiro, formatarWhatsapp, normalizarWhatsapp, whatsappValido, linkWhatsapp,
} from '../regras.js'
import { icones } from '../icones.js'
import { esc, avisar } from '../util.js'

export async function render(el, { params, dados, recarregar }) {
  const contratosDe = (a) =>
    dados.contratos.filter((c) => c.anunciante_id === a.id).sort((x, y) => (x.data_inicio < y.data_inicio ? 1 : -1))

  const lista = dados.anunciantes.map((a) => {
    const contratos = contratosDe(a)
    const ativos = contratos.filter((c) => estaAtivo(c))
    return { a, contratos, ativos }
  })
  const comContrato = lista.filter((x) => x.ativos.length)
  const semContrato = lista.filter((x) => !x.ativos.length)

  // Cada janela que o anunciante já usou mostra só o contrato mais recente. Ele vira uma "fichinha" com a cor da janela; clicar abre o contrato.
  const ficha = (c) => {
    const ativo = estaAtivo(c)
    const texto =
      c.forma_pagamento === 'permuta'
        ? 'Permuta'
        : c.forma_pagamento === 'dinheiro_e_permuta'
          ? `<small>${dinheiro(c.valor)}</small><small>Permuta</small>`
          : dinheiro(c.valor)
    return `<a class="ficha cor-${corDaJanela(c.janela)} ${ativo ? '' : 'antiga'}" href="#/contratos?id=${c.id}"
      title="${esc(c.janela.nome)}${ativo ? '' : ' (encerrado)'}">${texto}</a>`
  }

  const campoEditavel = (a, campo, rotulo, valorTexto) => `
    <div class="campo-editavel" data-id="${a.id}" data-campo="${campo}">
      <dt>${rotulo}</dt>
      <dd><span class="valor">${valorTexto}</span>
        <button type="button" class="editar" title="Editar">${icones.editar}</button></dd>
    </div>`

  const bloco = ({ a, contratos, ativos }, mostrarTotais) => {
    const permutas = ativos.filter((c) => c.forma_pagamento !== 'dinheiro').map((c) => esc(c.descricao_permuta))
    return `
      <article class="anunciante ${String(a.id) === params.id ? 'destacado' : ''}" id="anunciante-${a.id}">
        <dl class="anunciante-dados">
          ${campoEditavel(a, 'nome', 'Nome:', esc(a.nome))}
          ${campoEditavel(a, 'whatsapp', 'Contato do WhatsApp:', esc(formatarWhatsapp(a.whatsapp)))}
          ${
            mostrarTotais
              ? `<div><dt>Valor dos contratos:</dt><dd>${dinheiro(ativos.reduce((s, c) => s + Number(c.valor || 0), 0))}</dd></div>
                 ${permutas.length ? `<div><dt>Permutas:</dt><dd>${permutas.join('<br>')}</dd></div>` : ''}`
              : ''
          }
        </dl>
        <div class="anunciante-janelas">
          <h3>Janelas:</h3>
          <div class="fichas">${contratos.length ? maisRecentePorJanela(contratos).map(ficha).join('') : '<span class="vazio">Nenhum contrato ainda.</span>'}</div>
        </div>
        <a class="botao-whatsapp" href="${linkWhatsapp(a.whatsapp)}" target="_blank" rel="noopener">Conversar no WhatsApp</a>
      </article>`
  }

  el.innerHTML = `
    <a class="botao-mais" href="#/anunciantes/novo" title="Criar anunciante">${icones.mais}</a>
    <header class="cabecalho"><h1>Anunciantes ativos</h1></header>
    ${comContrato.length ? comContrato.map((x) => bloco(x, true)).join('') : '<p class="vazio">Nenhum anunciante com contrato ativo.</p>'}
    <header class="cabecalho"><h1>Anunciantes sem contrato ativo</h1></header>
    ${semContrato.length ? semContrato.map((x) => bloco(x, false)).join('') : '<p class="vazio">Todos os anunciantes têm contrato ativo.</p>'}`

  // Editar nome ou WhatsApp no próprio lugar.
  el.querySelectorAll('.campo-editavel .editar').forEach((botao) =>
    botao.addEventListener('click', () => {
      const caixa = botao.closest('.campo-editavel')
      const anunciante = dados.anunciantes.find((a) => String(a.id) === caixa.dataset.id)
      const campo = caixa.dataset.campo
      const dd = caixa.querySelector('dd')
      const atual = campo === 'whatsapp' ? formatarWhatsapp(anunciante.whatsapp) : anunciante.nome
      dd.innerHTML = `
        <form class="edicao">
          <input name="valor" value="${esc(atual)}" ${campo === 'whatsapp' ? 'inputmode="tel"' : ''} required>
          <button type="submit" class="botao-pequeno">Salvar</button>
          <button type="button" class="botao-pequeno secundario">Cancelar</button>
        </form>`
      const form = dd.querySelector('form')
      form.elements.valor.focus()
      form.querySelector('.secundario').addEventListener('click', () => recarregar())
      form.addEventListener('submit', async (e) => {
        e.preventDefault()
        let valor = form.elements.valor.value.trim()
        if (!valor) return avisar('Preencha o campo.', 'erro')
        if (campo === 'whatsapp') {
          valor = normalizarWhatsapp(valor)
          if (!whatsappValido(valor)) return avisar('O WhatsApp precisa ter DDD e número.', 'erro')
        }
        const { error } = await supabase.from('anunciantes').update({ [campo]: valor }).eq('id', anunciante.id)
        if (error) return avisar(mensagemDeErro(error), 'erro')
        avisar('Salvo!')
        recarregar()
      })
    }),
  )

  if (params.id) el.querySelector(`#anunciante-${CSS.escape(params.id)}`)?.scrollIntoView({ block: 'center' })
}
