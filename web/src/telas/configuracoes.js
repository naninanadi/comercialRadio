import { supabase } from '../supabase.js'
import { mensagemDeErro } from '../dados.js'
import { baixarPlanilha, baixarBackupCompleto } from '../backup.js'
import { icones } from '../icones.js'
import { esc, avisar, mostrarErro } from '../util.js'

export async function render(el, { dados, recarregar }) {
  const c = dados.config
  if (!c) {
    el.innerHTML = `
      <header class="cabecalho"><h1>Configurações</h1></header>
      <p class="vazio">A tabela <code>configuracoes</code> ainda não existe no banco. Rode a migração dela
      (<code>npx supabase migration up</code>) e recarregue a página.</p>`
    return
  }

  el.innerHTML = `
    <header class="cabecalho"><h1>Configurações</h1></header>
    <form class="configuracoes" novalidate>
      <label class="campo"><span>Mensagem</span>
        <span class="com-icone"><textarea name="mensagem_aviso" rows="5">${esc(c.mensagem_aviso)}</textarea>${icones.lapis}</span></label>
      <p class="dica">Mensagem enviada no WhatsApp para o anunciante. Escreva <code>{nome_comerciante}</code> onde deve entrar o nome dele.</p>

      <label class="campo curto"><span>Aviso de vencimento de contrato</span>
        <span class="com-icone"><input type="number" name="dias_aviso" min="0" step="1" value="${c.dias_aviso}">
        <span class="sufixo">dias</span>${icones.lapis}</span></label>

      <label class="campo curto"><span>Preço por chamada</span>
        <span class="com-icone"><input type="number" name="preco_por_chamado" min="0" step="0.01" value="${c.preco_por_chamado}">${icones.lapis}</span></label>
      <p class="dica">Usado para sugerir o valor do contrato (chamadas × preço). O valor final sempre pode ser editado.</p>

      <p class="erro" hidden></p>
      <button type="submit" class="botao-confirmar">Salvar</button>
    </form>

    <header class="cabecalho"><h1>Backup</h1></header>
    <p>Baixe de vez em quando e guarde em um lugar seguro, como o Google Drive. Os arquivos têm nome e telefone dos anunciantes.</p>
    <div class="botoes botoes-backup">
      <button type="button" class="botao-tan" data-planilha>Planilha dos contratos</button>
      <button type="button" class="botao-tan" data-completo>Backup completo</button>
    </div>
    <p class="dica">A planilha abre no Excel. O backup completo guarda todos os dados, para recuperar se algo der errado.</p>`

  el.querySelector('[data-planilha]').addEventListener('click', () => baixarPlanilha(dados.contratos))
  el.querySelector('[data-completo]').addEventListener('click', async (e) => {
    const botao = e.currentTarget
    botao.disabled = true
    try {
      await baixarBackupCompleto()
    } catch (falha) {
      avisar(`O backup não foi baixado. ${mensagemDeErro(falha)}`, 'erro')
    }
    botao.disabled = false
  })

  const form = el.querySelector('form')
  const erro = el.querySelector('.erro')
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const mensagem_aviso = form.elements.mensagem_aviso.value.trim()
    const dias_aviso = Number(form.elements.dias_aviso.value)
    const preco_por_chamado = Number(form.elements.preco_por_chamado.value)
    if (!mensagem_aviso) return mostrarErro(erro, 'Escreva a mensagem.')
    if (!Number.isInteger(dias_aviso) || dias_aviso < 0) return mostrarErro(erro, 'Os dias de aviso precisam ser um número inteiro.')
    if (!(preco_por_chamado >= 0)) return mostrarErro(erro, 'O preço por chamada não pode ser negativo.')

    const { error } = await supabase
      .from('configuracoes')
      .update({ mensagem_aviso, dias_aviso, preco_por_chamado })
      .eq('id', c.id)
    if (error) return mostrarErro(erro, mensagemDeErro(error))
    avisar('Configurações salvas!')
    recarregar()
  })
}
