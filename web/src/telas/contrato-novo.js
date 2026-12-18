// Criar contrato em 3 passos:
//   1. disponibilidade: não comissionada ou comissionada?
//   2. janela, anunciante e período
//   3. pagamento
// O que já foi preenchido fica num rascunho (sessionStorage), para não perder nada ao
// voltar um passo ou ao ir criar um anunciante no meio do caminho.
import { supabase } from '../supabase.js'
import { mensagemDeErro } from '../dados.js'
import { cabecalhoForm } from '../layout.js'
import { contarChamadas, diasDaSemana } from '../horarios.js'
import { htmlHorarios, ligarHorarios } from './horarios-campos.js'
import { hoje, formatar, vencimentoDoMes, somarDias, proximoDiaDePrograma } from '../datas.js'
import { horariosRepetidos, liberacaoDaJanela, ultimoContratoDaJanela, corDaJanela, dinheiro } from '../regras.js'
import {
  htmlPeriodo, ligarPeriodo, htmlPagamento, ligarPagamento, validarPeriodo, validarPagamento, montarContrato,
} from './contrato-campos.js'
import { esc, mostrarErro, avisar } from '../util.js'

const CHAVE = 'rascunho-contrato'
const lerRascunho = () => JSON.parse(sessionStorage.getItem(CHAVE) || 'null')
const salvarRascunho = (e) => sessionStorage.setItem(CHAVE, JSON.stringify(e))
const apagarRascunho = () => sessionStorage.removeItem(CHAVE)

// Liberação de cada janela não comissionada, da que libera primeiro para a última (empate: menor id).
function janelasPorLiberacao(dados) {
  return dados.janelas
    .map((j) => ({ janela: j, liberacao: liberacaoDaJanela(j.id, dados.contratos) }))
    .sort((a, b) => (a.liberacao < b.liberacao ? -1 : a.liberacao > b.liberacao ? 1 : a.janela.id - b.janela.id))
}

function escolherJanela(e, janela, liberacao) {
  e.janela_id = janela.id
  e.minInicio = liberacao
  if (!e.data_inicio || e.data_inicio < liberacao) e.data_inicio = liberacao
  if (e.tempo_vendido === 'mes') e.data_vencimento = vencimentoDoMes(e.data_inicio)
  if (e.data_vencimento && e.data_vencimento < e.data_inicio) e.data_vencimento = e.data_inicio
  e.quantidade_chamados = contarChamadas(e.data_inicio, e.data_vencimento) || ''
}

const rascunhoVazio = () => ({
  comissionado: false, horarios: null, percentual_apresentador: '',
  janela_id: null, minInicio: null, anunciante_id: '', tempo_vendido: 'mes',
  data_inicio: '', data_vencimento: '', quantidade_chamados: '',
  forma_pagamento: 'dinheiro', valor: '', valorEditado: false, descricao_permuta: '',
  tipo_anuncio: 'gravado', data_pagamento: '', valor_adicional: '', valor_estimado_permuta: '', observacao: '',
})

// Comissionado: não ocupa janela, então pode começar em qualquer dia. A parte do apresentador começa em 20%.
function novoRascunhoComissionado() {
  const inicio = hoje()
  return {
    ...rascunhoVazio(),
    comissionado: true, horarios: {}, percentual_apresentador: 20,
    data_inicio: inicio, data_vencimento: vencimentoDoMes(inicio),
  }
}

function novoRascunho(dados, janelaId) {
  const lista = janelasPorLiberacao(dados)
  const item = (janelaId && lista.find((x) => String(x.janela.id) === String(janelaId))) || lista[0]
  const e = rascunhoVazio()
  escolherJanela(e, item.janela, item.liberacao)
  return e
}

export async function render(el, { params, dados }) {
  // Veio do botão "Adicionar contrato" de uma janela: pula o passo 1.
  if (params.janela) {
    salvarRascunho(novoRascunho(dados, params.janela))
    return void location.replace('#/contratos/novo?passo=2')
  }
  const passo = params.passo ?? '1'
  const e = lerRascunho()
  if (passo !== '1' && !e) return void location.replace('#/contratos/novo')

  if (passo === '1') return passo1(el, dados)
  if (params.anunciante) {
    e.anunciante_id = params.anunciante
    salvarRascunho(e)
  }
  if (passo === '2') return e.comissionado ? passo2Comissionado(el, dados, e) : passo2(el, dados, e)
  return passo3(el, dados, e)
}

function passo1(el, dados) {
  apagarRascunho()
  const lista = janelasPorLiberacao(dados)
  const livreHoje = proximoDiaDePrograma(hoje())
  const livres = lista.filter((x) => x.liberacao <= livreHoje).length
  const texto = livres
    ? `Existe${livres > 1 ? 'm' : ''} ${livres} janela${livres > 1 ? 's' : ''} não comissionada${livres > 1 ? 's' : ''} vazia${livres > 1 ? 's' : ''}.`
    : `Até dia ${formatar(somarDias(lista[0].liberacao, -1))} todas as janelas não comissionadas estão ocupadas.`

  el.innerHTML = `
    ${cabecalhoForm('Criar contrato', '#/contratos')}
    <section class="disponibilidade">
      <h2>Disponibilidade de janelas:</h2>
      <p>${texto}<br>Que tipo de janela será usada no contrato?</p>
      <div class="botoes">
        <button type="button" class="botao-escuro" data-tipo="nao">Não comissionada</button>
        <button type="button" class="botao-escuro" data-tipo="sim">Comissionada</button>
      </div>
    </section>`

  el.querySelector('[data-tipo=nao]').addEventListener('click', () => {
    salvarRascunho(novoRascunho(dados))
    location.hash = '#/contratos/novo?passo=2'
  })
  el.querySelector('[data-tipo=sim]').addEventListener('click', () => {
    salvarRascunho(novoRascunhoComissionado())
    location.hash = '#/contratos/novo?passo=2'
  })
}

// Anunciante, período e botão: a coluna da direita é igual nos dois tipos de contrato.
const htmlAnuncianteEPeriodo = (dados, e) => `
  <label class="campo"><span>Anunciante:</span>
    <select name="anunciante_id">
      <option value="">Selecione o anunciante</option>
      ${dados.anunciantes.map((a) => `<option value="${a.id}">${esc(a.nome)}</option>`).join('')}
      <option value="__novo">+ Criar anunciante</option>
    </select></label>
  ${htmlPeriodo(e)}
  <p class="erro" hidden></p>
  <button type="submit" class="botao-confirmar">Confirmar</button>`

function ligarAnuncianteEPeriodo(el, e, aoMudar) {
  const form = el.querySelector('form')
  const erro = el.querySelector('.erro')
  form.elements.anunciante_id.value = e.anunciante_id
  const periodo = ligarPeriodo(form, e, aoMudar)
  form.addEventListener('input', () => salvarRascunho(e))
  form.addEventListener('change', () => salvarRascunho(e))

  form.elements.anunciante_id.addEventListener('change', () => {
    const v = form.elements.anunciante_id.value
    if (v === '__novo') {
      salvarRascunho(e)
      location.hash = '#/anunciantes/novo?voltar=contrato'
      return
    }
    e.anunciante_id = v
  })

  form.addEventListener('submit', (ev) => {
    ev.preventDefault()
    const problema = validarPeriodo(e)
    if (problema) return mostrarErro(erro, problema)
    salvarRascunho(e)
    location.hash = '#/contratos/novo?passo=3'
  })
  return periodo
}

function passo2Comissionado(el, dados, e) {
  el.innerHTML = `
    ${cabecalhoForm('Criar contrato', '#/contratos/novo', '<span class="etiqueta">Comissionado</span>')}
    <form class="painel duas-colunas" novalidate>
      <section>
        ${htmlHorarios()}
        <p class="alerta" data-repetidos hidden></p>
      </section>
      <section>${htmlAnuncianteEPeriodo(dados, e)}</section>
    </form>`

  // Só avisa, não impede: dois anúncios podem dividir o mesmo intervalo.
  const alerta = el.querySelector('[data-repetidos]')
  const mostrarRepetidos = () => {
    const nomes = Object.fromEntries(diasDaSemana)
    mostrarErro(
      alerta,
      horariosRepetidos(e, dados.contratos)
        .map((r) => `${nomes[r.dia]} às ${r.horario} já tem ${r.contrato.anunciante.nome}.`)
        .join(' '),
    )
  }

  const periodo = ligarAnuncianteEPeriodo(el, e, mostrarRepetidos)
  ligarHorarios(el.querySelector('form'), e, () => {
    periodo.recalcular()
    salvarRascunho(e)
  })
  mostrarRepetidos()
}

function passo2(el, dados, e) {
  const lista = janelasPorLiberacao(dados)
  const atual = lista.find((x) => x.janela.id === e.janela_id) ?? lista[0]
  const anterior = ultimoContratoDaJanela(atual.janela.id, dados.contratos)

  const mini = ({ janela, liberacao }) => {
    const ultimo = ultimoContratoDaJanela(janela.id, dados.contratos)
    return `
      <button type="button" class="janela-mini cor-${corDaJanela(janela)}" data-janela="${janela.id}">
        <strong>${esc(janela.nome)}</strong>
        <span>${ultimo ? esc(ultimo.anunciante.nome) : 'Sem contratos'}</span>
        <small>livre em ${formatar(liberacao)}</small>
      </button>`
  }

  el.innerHTML = `
    ${cabecalhoForm('Criar contrato', '#/contratos/novo', '<span class="etiqueta">Não comissionado</span>')}
    <form class="painel duas-colunas" novalidate>
      <section>
        <h2 class="titulo-campo">Janela:</h2>
        <div class="janela-grande cor-${corDaJanela(atual.janela)}">
          <h3>${esc(atual.janela.nome)}</h3>
          <dl>
            <dt>Anunciante anterior:</dt><dd>${anterior ? esc(anterior.anunciante.nome) : 'Nenhum'}</dd>
            <dt>Data de liberação da janela:</dt><dd>${formatar(atual.liberacao)}</dd>
            <dt>Valor anterior:</dt><dd>${anterior ? (anterior.forma_pagamento === 'permuta' ? 'Permuta' : dinheiro(anterior.valor)) : '—'}</dd>
          </dl>
        </div>
        <h2 class="titulo-campo">Alterar a janela:</h2>
        <div class="outras-janelas">${lista.filter((x) => x !== atual).map(mini).join('')}</div>
      </section>
      <section>${htmlAnuncianteEPeriodo(dados, e)}</section>
    </form>`

  ligarAnuncianteEPeriodo(el, e)

  el.querySelectorAll('[data-janela]').forEach((b) =>
    b.addEventListener('click', () => {
      const item = lista.find((x) => String(x.janela.id) === b.dataset.janela)
      escolherJanela(e, item.janela, item.liberacao)
      salvarRascunho(e)
      passo2(el, dados, e)
    }),
  )
}

function passo3(el, dados, e) {
  el.innerHTML = `
    ${cabecalhoForm('Criar contrato', '#/contratos/novo?passo=2')}
    <form class="painel estreito" novalidate>
      ${htmlPagamento(e)}
      <p class="erro" hidden></p>
      <div class="botoes">
        <a class="botao-tan" href="#/contratos/novo?passo=2">Voltar</a>
        <button type="submit" class="botao-confirmar">Confirmar</button>
      </div>
    </form>`

  const form = el.querySelector('form')
  const erro = el.querySelector('.erro')
  ligarPagamento(form, e, Number(dados.config?.preco_por_chamado) || 0)
  form.addEventListener('input', () => salvarRascunho(e))
  form.addEventListener('change', () => salvarRascunho(e))

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault()
    const problema = validarPeriodo(e) || validarPagamento(e)
    if (problema) return mostrarErro(erro, problema)
    const botao = form.querySelector('[type=submit]')
    botao.disabled = true
    const { data, error } = await supabase.from('contratos').insert(montarContrato(e)).select('id').single()
    botao.disabled = false
    if (error) return mostrarErro(erro, mensagemDeErro(error))
    apagarRascunho()
    avisar('Contrato criado!')
    location.hash = `#/contratos?id=${data.id}`
  })
}
