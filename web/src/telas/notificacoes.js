import { avisos, marcarAviso, mensagemDeAviso, linkWhatsapp } from '../regras.js'
import { icones } from '../icones.js'
import { esc } from '../util.js'

// Contratos que vencem dentro do prazo de aviso (Configurações).
// Bolinha: vermelha = ainda não vista, laranja = vista.
// Envelope: falta decidir se manda a mensagem. Some depois de enviar ou de escolher não enviar.
export async function render(el, { dados, recarregar }) {
  const lista = avisos(dados)
  const prazo = dados.config?.dias_aviso ?? 7

  const texto = ({ contrato: c, dias }) => {
    const quando =
      dias === 0 ? 'Vence hoje o contrato'
      : dias === 1 ? 'Falta 1 dia para o vencimento do contrato'
      : `Faltam ${dias} dias para o vencimento do contrato`
    return `${quando} ${c.janela.comissionada ? 'comissionado' : `da ${esc(c.janela.nome)}`}<br>com o anunciante ${esc(c.anunciante.nome)}`
  }

  const linha = (a) => `
    <li class="aviso">
      ${
        a.resolvido
          ? '<span class="aviso-envelope"></span>'
          : `<button type="button" class="aviso-envelope" data-id="${a.contrato.id}" aria-label="Decidir sobre a mensagem" title="Enviar mensagem?">${icones.envelope}</button>`
      }
      <span class="ponto ${a.visto ? 'laranja' : 'vermelho'}" role="img" aria-label="${a.visto ? 'Vista' : 'Não vista'}"></span>
      <a href="#/contratos?id=${a.contrato.id}" data-ver="${a.contrato.id}">${texto(a)}</a>
    </li>`

  el.innerHTML = `
    <header class="cabecalho cabecalho-inteiro"><h1>Notificações</h1></header>
    ${
      lista.length
        ? `<ul class="avisos">${lista.map(linha).join('')}</ul>`
        : `<p class="vazio">Nenhum contrato vence nos próximos ${prazo} dias.</p>`
    }
    <dialog class="dialogo">
      <form novalidate>
        <h2>Enviar mensagem?</h2>
        <p data-para></p>
        <label class="campo"><span>Mensagem</span><textarea name="mensagem" rows="6"></textarea></label>
        <p class="dica">Você pode mudar o texto só para este envio. O modelo fica em Configurações.</p>
        <div class="botoes">
          <button type="button" class="botao-tan" data-nao>Não enviar</button>
          <button type="submit" class="botao-confirmar">Abrir WhatsApp</button>
        </div>
        <button type="button" class="botao-texto" data-fechar>Decidir depois</button>
      </form>
    </dialog>`

  // Abrir a notificação marca como vista.
  el.querySelectorAll('[data-ver]').forEach((link) =>
    link.addEventListener('click', () => marcarAviso('visto', link.dataset.ver)),
  )

  const dialogo = el.querySelector('dialog')
  const form = dialogo.querySelector('form')
  let contrato = null

  el.querySelectorAll('button.aviso-envelope').forEach((botao) =>
    botao.addEventListener('click', () => {
      contrato = lista.find((a) => String(a.contrato.id) === botao.dataset.id).contrato
      marcarAviso('visto', contrato.id)
      dialogo.querySelector('[data-para]').textContent = `Para ${contrato.anunciante.nome}, sobre ${contrato.janela.comissionada ? 'o contrato comissionado' : `a ${contrato.janela.nome}`}.`
      form.elements.mensagem.value = mensagemDeAviso(dados, contrato.anunciante.nome)
      dialogo.showModal()
    }),
  )

  const resolver = () => {
    marcarAviso('resolvido', contrato.id)
    dialogo.close()
  }
  dialogo.addEventListener('close', () => recarregar())
  dialogo.querySelector('[data-fechar]').addEventListener('click', () => dialogo.close())
  dialogo.querySelector('[data-nao]').addEventListener('click', resolver)
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    window.open(linkWhatsapp(contrato.anunciante.whatsapp, form.elements.mensagem.value.trim()), '_blank', 'noopener')
    resolver()
  })
}
