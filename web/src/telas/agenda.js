import { hoje, montar, diasNoMes, diaDaSemana, somarDias, diaDePrograma, nomesDosMeses, formatar } from '../datas.js'
import { ocupaDia, corDaJanela } from '../regras.js'
import { horariosDoDia } from '../horarios.js'
import { esc } from '../util.js'

// Tela inicial: o mês em calendário. Cada dia de programa mostra as 5 janelas
// (cheia = vendida, tracejada = livre) e um quadradinho verde por chamada comissionada.
export async function render(el, { params, dados }) {
  const mes = /^\d{4}-\d{2}$/.test(params.mes ?? '') ? params.mes : hoje().slice(0, 7)
  const [a, m] = mes.split('-').map(Number)
  const primeiro = montar(a, m, 1)
  const ultimo = montar(a, m, diasNoMes(a, m))
  const inicioGrade = somarDias(primeiro, -diaDaSemana(primeiro))
  const fimGrade = somarDias(ultimo, 6 - diaDaSemana(ultimo))
  const anterior = m === 1 ? montar(a - 1, 12, 1) : montar(a, m - 1, 1)
  const seguinte = m === 12 ? montar(a + 1, 1, 1) : montar(a, m + 1, 1)

  const comissionados = dados.contratos.filter((c) => c.janela?.comissionada)
  const dia = hoje()

  const celulas = []
  for (let x = inicioGrade; x <= fimGrade; x = somarDias(x, 1)) {
    if (!x.startsWith(mes)) {
      celulas.push('<div class="dia fora"></div>')
      continue
    }
    let barras = ''
    if (diaDePrograma(x)) {
      barras = dados.janelas
        .map((j) => {
          const c = dados.contratos.find((c) => c.janela_id === j.id && ocupaDia(c, x))
          return c
            ? `<a class="barra cor-${corDaJanela(j)}" href="#/contratos?id=${c.id}" title="${esc(j.nome)}: ${esc(c.anunciante.nome)}"></a>`
            : `<span class="barra livre cor-${corDaJanela(j)}" title="${esc(j.nome)}: livre"></span>`
        })
        .join('')
    }
    const quadradinhos = comissionados
      .filter((c) => ocupaDia(c, x))
      .flatMap((c) => horariosDoDia(c.horarios, x).map((h) => ({ c, h })))
      .sort((p, q) => (p.h < q.h ? -1 : 1))
      .map(({ c, h }) => `<a class="quadradinho" href="#/contratos?id=${c.id}" title="${h}: ${esc(c.anunciante.nome)}"></a>`)
      .join('')
    celulas.push(`
      <div class="dia ${x === dia ? 'hoje' : ''}" aria-label="${formatar(x)}">
        <span class="numero">${Number(x.slice(8))}</span>
        ${barras ? `<div class="barras">${barras}</div>` : ''}
        ${quadradinhos ? `<div class="quadradinhos">${quadradinhos}</div>` : ''}
      </div>`)
  }

  el.innerHTML = `
    <section class="agenda">
      <div class="agenda-semana">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d) => `<span>${d}</span>`).join('')}</div>
      <div class="agenda-grade">${celulas.join('')}</div>
      <nav class="agenda-mes">
        <a href="#/?mes=${anterior.slice(0, 7)}" aria-label="Mês anterior">‹</a>
        <span>${nomesDosMeses[m - 1]} de ${a}</span>
        <a href="#/?mes=${seguinte.slice(0, 7)}" aria-label="Próximo mês">›</a>
      </nav>
    </section>`
}
