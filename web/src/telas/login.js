import { supabase } from '../supabase.js'
import { mensagemDeErro } from '../dados.js'
import { icones } from '../icones.js'
import { mostrarErro } from '../util.js'

export async function render(el) {
  el.innerHTML = `
    <div class="login">
      <form class="radio" novalidate>
        <div class="radio-grade">
          <label class="radio-campo">
            <span class="radio-etiqueta">login</span>
            <input type="email" name="email" autocomplete="username" required aria-label="E-mail">
          </label>
          <label class="radio-campo">
            <span class="radio-etiqueta">senha</span>
            <input type="password" name="senha" autocomplete="current-password" required aria-label="Senha">
            <button type="button" class="radio-olho" aria-label="Mostrar senha">${icones.olhoFechado}</button>
          </label>
          <p class="erro" hidden></p>
        </div>
        <div class="radio-painel">
          <span class="radio-botao-giro" aria-hidden="true"></span>
          <div class="radio-dial" aria-hidden="true"></div>
          <button type="submit" class="radio-entrar">Entrar</button>
          <span class="radio-botao-giro" aria-hidden="true"></span>
        </div>
      </form>
    </div>`

  const form = el.querySelector('form')
  const erro = el.querySelector('.erro')
  const olho = el.querySelector('.radio-olho')

  olho.addEventListener('click', () => {
    const senha = form.elements.senha
    const mostrando = senha.type === 'text'
    senha.type = mostrando ? 'password' : 'text'
    olho.innerHTML = mostrando ? icones.olhoFechado : icones.olho
    olho.setAttribute('aria-label', mostrando ? 'Mostrar senha' : 'Esconder senha')
  })

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const email = form.elements.email.value.trim()
    const senha = form.elements.senha.value
    if (!email || !senha) return mostrarErro(erro, 'Preencha o login e a senha.')

    const botao = form.querySelector('.radio-entrar')
    botao.disabled = true
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
    botao.disabled = false
    if (error) return mostrarErro(erro, mensagemDeErro(error))
    location.hash = '#/'
  })
  form.elements.email.focus()
}
