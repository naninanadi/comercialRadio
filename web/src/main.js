import '@fontsource/poppins/300.css'
import '@fontsource/poppins/400.css'
import '@fontsource/poppins/600.css'
import '@fontsource/poppins/700.css'
import './estilo.css'

import { supabase } from './supabase.js'
import { carregar, mensagemDeErro } from './dados.js'
import { montarLayout } from './layout.js'
import { esc } from './util.js'

import * as login from './telas/login.js'
import * as agenda from './telas/agenda.js'
import * as notificacoes from './telas/notificacoes.js'
import * as janelas from './telas/janelas.js'
import * as anunciantes from './telas/anunciantes.js'
import * as anuncianteNovo from './telas/anunciante-novo.js'
import * as contratos from './telas/contratos.js'
import * as contratoNovo from './telas/contrato-novo.js'
import * as contratoRenovar from './telas/contrato-renovar.js'
import * as configuracoes from './telas/configuracoes.js'

// Cada endereço (o que vem depois do # na barra) mostra uma tela.
// "semMenu" são as telas de formulário, que no design ocupam a tela toda.
const rotas = [
  { padrao: /^\/login$/, tela: login, publica: true, semMenu: true },
  { padrao: /^\/$/, tela: agenda },
  { padrao: /^\/notificacoes$/, tela: notificacoes },
  { padrao: /^\/janelas$/, tela: janelas },
  { padrao: /^\/anunciantes$/, tela: anunciantes },
  { padrao: /^\/anunciantes\/novo$/, tela: anuncianteNovo, semMenu: true },
  { padrao: /^\/contratos$/, tela: contratos },
  { padrao: /^\/contratos\/novo$/, tela: contratoNovo, semMenu: true },
  { padrao: /^\/contratos\/(\d+)\/renovar$/, tela: contratoRenovar, semMenu: true },
  { padrao: /^\/configuracoes$/, tela: configuracoes },
]

function lerEndereco() {
  const [caminho, busca = ''] = (location.hash.slice(1) || '/').split('?')
  return { caminho, params: Object.fromEntries(new URLSearchParams(busca)) }
}

let navegacao = 0

async function rotear() {
  const minha = ++navegacao
  const { caminho, params } = lerEndereco()
  const rota = rotas.find((r) => r.padrao.test(caminho)) ?? rotas[1]
  const encontrado = caminho.match(rota.padrao)

  // Quem não fez login só vê a tela de login.
  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session && !rota.publica) return void (location.hash = '#/login')
  if (session && rota.publica) return void (location.hash = '#/')

  const app = document.getElementById('app')
  try {
    const dados = rota.publica ? null : await carregar()
    if (minha !== navegacao) return // o usuário já foi para outra tela

    let alvo
    if (rota.semMenu) {
      app.innerHTML = '<main class="tela-cheia"></main>'
      alvo = app.firstElementChild
    } else {
      alvo = montarLayout(app, caminho, dados)
    }
    window.scrollTo(0, 0) // antes de desenhar: algumas telas rolam até o item pedido em ?id=
    await rota.tela.render(alvo, { params, id: encontrado?.[1], dados, recarregar: rotear })
  } catch (erro) {
    console.error(erro)
    app.innerHTML = `<div class="erro-geral"><p>${esc(mensagemDeErro(erro))}</p><a href="#/">Voltar ao início</a></div>`
  }
}

window.addEventListener('hashchange', rotear)
supabase.auth.onAuthStateChange((evento) => {
  if (evento === 'SIGNED_OUT') location.hash = '#/login'
})
rotear()
