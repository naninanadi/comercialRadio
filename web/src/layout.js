import { supabase } from './supabase.js'
import { icones } from './icones.js'
import { avisos, dinheiro, faturamentoDoMes } from './regras.js'

const links = [
  ['/janelas', 'Janelas'],
  ['/anunciantes', 'Anunciantes'],
  ['/contratos', 'Contratos'],
  ['/configuracoes', 'Configurações'],
]

const celular = () => window.matchMedia('(max-width: 800px)').matches

// Monta o menu lateral e devolve o espaço onde a tela vai ser desenhada.
export function montarLayout(app, caminho, dados) {
  const recolhido = localStorage.getItem('menu-recolhido') === '1'
  const pendentes = avisos(dados).filter((a) => !a.visto).length

  app.innerHTML = `
    <div class="layout ${recolhido ? 'recolhido' : ''}">
      <aside class="menu">
        <div class="menu-topo">
          <a href="#/" class="menu-radio ${caminho === '/' ? 'ativo' : ''}" title="Agenda do mês">${icones.radio}</a>
          <a href="#/notificacoes" class="menu-sino ${caminho === '/notificacoes' ? 'ativo' : ''}" title="Notificações">
            ${icones.sino}
            ${pendentes ? `<span class="contador">${pendentes}</span>` : ''}
          </a>
        </div>
        <nav class="menu-links">
          ${links.map(([href, nome]) => `<a href="#${href}" class="${caminho.startsWith(href) ? 'ativo' : ''}">${nome}</a>`).join('')}
        </nav>
        <div class="menu-rodape">
          <span>Faturamento Mês</span>
          <strong>${dinheiro(faturamentoDoMes(dados.contratos))}</strong>
          <button type="button" class="menu-sair">Sair</button>
        </div>
      </aside>
      <button type="button" class="botao-menu" aria-label="Mostrar ou esconder o menu"></button>
      <main class="conteudo"></main>
    </div>`

  const layout = app.firstElementChild
  const botao = layout.querySelector('.botao-menu')
  const desenharBotao = () => {
    const aberto = celular() ? layout.classList.contains('menu-aberto') : !layout.classList.contains('recolhido')
    botao.innerHTML = aberto ? icones.voltar : icones.avancar
  }
  botao.addEventListener('click', () => {
    if (celular()) layout.classList.toggle('menu-aberto')
    else {
      layout.classList.toggle('recolhido')
      localStorage.setItem('menu-recolhido', layout.classList.contains('recolhido') ? '1' : '0')
    }
    desenharBotao()
  })
  desenharBotao()

  layout.querySelector('.menu-sair').addEventListener('click', () => supabase.auth.signOut())
  return layout.querySelector('.conteudo')
}

// Cabeçalho das telas de formulário (sem menu), com a seta de voltar.
export function cabecalhoForm(titulo, voltarPara, extra = '') {
  return `
    <header class="cabecalho-form">
      <a class="voltar" href="${voltarPara}" aria-label="Voltar">${icones.voltar}</a>
      <h1>${titulo}</h1>
      ${extra}
    </header>`
}
