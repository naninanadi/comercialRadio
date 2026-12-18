import { supabase } from '../supabase.js'
import { mensagemDeErro } from '../dados.js'
import { cabecalhoForm } from '../layout.js'
import { normalizarWhatsapp, whatsappValido } from '../regras.js'
import { mostrarErro, avisar } from '../util.js'

// ?voltar=contrato → veio do "+ Criar anunciante" do contrato; volta para lá com ele escolhido.
export async function render(el, { params }) {
  const doContrato = params.voltar === 'contrato'
  const voltarPara = doContrato ? '#/contratos/novo?passo=2' : '#/anunciantes'

  el.innerHTML = `
    ${cabecalhoForm('Criar anunciante', voltarPara)}
    <form class="painel painel-anunciante" novalidate>
      <label class="campo"><span>Nome do anunciante:</span><input name="nome" required autocomplete="off"></label>
      <label class="campo"><span>Número do WhatsApp:</span>
        <input name="whatsapp" inputmode="tel" placeholder="(11) 91234-5678" required autocomplete="off"></label>
      <p class="erro" hidden></p>
      <button type="submit" class="botao-confirmar">Confirmar</button>
    </form>`

  const form = el.querySelector('form')
  const erro = el.querySelector('.erro')
  form.elements.nome.focus()

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const nome = form.elements.nome.value.trim()
    const whatsapp = normalizarWhatsapp(form.elements.whatsapp.value)
    if (!nome) return mostrarErro(erro, 'Preencha o nome.')
    if (!whatsappValido(whatsapp)) return mostrarErro(erro, 'O WhatsApp precisa ter DDD e número, por exemplo (11) 91234-5678.')

    const { data, error } = await supabase.from('anunciantes').insert({ nome, whatsapp }).select().single()
    if (error) return mostrarErro(erro, mensagemDeErro(error))
    avisar('Anunciante criado!')
    location.hash = doContrato ? `#/contratos/novo?passo=2&anunciante=${data.id}` : `#/anunciantes?id=${data.id}`
  })
}
