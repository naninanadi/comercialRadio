// Campo "Dias da semana" + "Horários" do contrato comissionado.
// Digitar um horário e dar espaço (ou Enter) transforma ele em uma caixinha com um x.
import { diasDaSemana, lerHorario } from '../horarios.js'
import { esc, avisar } from '../util.js'

export function htmlHorarios() {
  return `
    <fieldset class="grupo">
      <legend>Dias da semana:</legend>
      <div class="dias-semana">
        ${diasDaSemana.map(([d, nome]) => `<label class="opcao"><input type="checkbox" data-dia="${d}"> ${nome}</label>`).join('')}
      </div>
    </fieldset>
    <fieldset class="grupo">
      <legend>Horários:</legend>
      ${diasDaSemana
        .map(
          ([d, nome]) => `
        <div class="linha-horario" data-linha="${d}">
          <span>${nome}</span>
          <div class="caixa-horarios">
            <span class="fichas-horario"></span>
            <input type="text" placeholder="Ex.: 08:30 e espaço" aria-label="Horários de ${nome}" autocomplete="off" enterkeyhint="done">
          </div>
        </div>`,
        )
        .join('')}
    </fieldset>`
}

export function ligarHorarios(form, estado, aoMudar) {
  form.querySelectorAll('[data-linha]').forEach((linha) => {
    const d = linha.dataset.linha
    const check = form.querySelector(`[data-dia="${d}"]`)
    const input = linha.querySelector('input')
    const fichas = linha.querySelector('.fichas-horario')

    const mostrar = () => {
      const marcado = d in estado.horarios
      check.checked = marcado
      input.disabled = !marcado
      linha.classList.toggle('desativado', !marcado)
      fichas.innerHTML = (estado.horarios[d] ?? [])
        .map((h) => `<span class="ficha-horario">${esc(h)}<button type="button" data-tirar="${esc(h)}" aria-label="Tirar ${esc(h)}">×</button></span>`)
        .join('')
    }

    // Guarda o que foi digitado. O que não for um horário fica no campo, para corrigir.
    const guardar = () => {
      const ruins = []
      const novos = []
      for (const pedaco of input.value.split(/[\s,;]+/).filter(Boolean)) {
        const h = lerHorario(pedaco)
        if (h) novos.push(h)
        else ruins.push(pedaco)
      }
      input.value = ruins.join(' ')
      if (ruins.length) avisar(`"${ruins.join(' ')}" não é um horário. Use o formato 08:30.`, 'erro')
      if (!novos.length) return
      estado.horarios[d] = [...new Set([...estado.horarios[d], ...novos])].sort()
      mostrar()
      aoMudar()
    }

    check.addEventListener('change', () => {
      if (check.checked) estado.horarios[d] = []
      else {
        delete estado.horarios[d]
        input.value = ''
      }
      mostrar()
      aoMudar()
      if (check.checked) input.focus()
    })
    // "input" em vez de "keydown": no teclado do celular, a tecla espaço nem sempre gera keydown.
    input.addEventListener('input', () => {
      if (/[\s,;]$/.test(input.value)) guardar()
    })
    input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return
      e.preventDefault()
      guardar()
    })
    input.addEventListener('blur', guardar)
    fichas.addEventListener('click', (e) => {
      const h = e.target.dataset.tirar
      if (!h) return
      estado.horarios[d] = estado.horarios[d].filter((x) => x !== h)
      mostrar()
      aoMudar()
    })
    mostrar()
  })
}
