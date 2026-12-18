// Partes do formulário de contrato usadas no "Criar contrato" e no "Renovar contrato".
// O "estado" é um objeto com os valores do contrato; os campos leem e escrevem nele.
import { vencimentoDoMes, formatar } from '../datas.js'
import { dinheiro, textoTipoAnuncio } from '../regras.js'
import { contarChamadas, diasDaSemana } from '../horarios.js'
import { icones } from '../icones.js'

export function htmlPeriodo(estado) {
  return `
    <fieldset class="grupo">
      <legend>Tempo vendido:</legend>
      <label class="opcao"><input type="radio" name="tempo_vendido" value="mes"> Mês inteiro</label>
      <label class="opcao"><input type="radio" name="tempo_vendido" value="personalizado"> Personalizado</label>
    </fieldset>
    <label class="campo"><span>Data de início</span><input type="date" name="data_inicio" required></label>
    <p class="dica" data-dica-inicio></p>
    <label class="campo"><span>Data de vencimento</span><input type="date" name="data_vencimento" required></label>
    <label class="campo"><span>Quantidade de chamadas:</span>
      <input type="number" name="quantidade_chamados" min="1" step="1" inputmode="numeric" required></label>
    <p class="dica">Calculada pelos ${estado.comissionado ? 'dias e horários escolhidos' : 'dias de programa (segunda a sexta)'}. Pode editar.</p>`
}

// travarInicio: na renovação, o "mês inteiro" também trava o início (logo depois do contrato atual).
export function ligarPeriodo(form, estado, aoMudar, { travarInicio = false } = {}) {
  const f = form.elements
  const dicaInicio = form.querySelector('[data-dica-inicio]')

  function mostrar() {
    f.tempo_vendido.value = estado.tempo_vendido
    f.data_inicio.value = estado.data_inicio || ''
    f.data_inicio.min = estado.minInicio || ''
    f.data_inicio.disabled = travarInicio && estado.tempo_vendido === 'mes'
    f.data_vencimento.value = estado.data_vencimento || ''
    f.data_vencimento.min = estado.data_inicio || ''
    // Mês inteiro: o vencimento é calculado e não pode ser editado.
    f.data_vencimento.disabled = estado.tempo_vendido === 'mes'
    f.quantidade_chamados.value = estado.quantidade_chamados || ''
    dicaInicio.textContent = estado.minInicio && !estado.comissionado ? `A janela fica livre a partir de ${formatar(estado.minInicio)}.` : ''
  }

  function recalcular() {
    estado.tempo_vendido = f.tempo_vendido.value
    estado.data_inicio =
      travarInicio && estado.tempo_vendido === 'mes' ? estado.minInicio : f.data_inicio.value
    estado.data_vencimento =
      estado.tempo_vendido === 'mes' && estado.data_inicio ? vencimentoDoMes(estado.data_inicio) : f.data_vencimento.value
    estado.quantidade_chamados = contarChamadas(estado.data_inicio, estado.data_vencimento, estado.horarios) || ''
    mostrar()
    aoMudar?.()
  }

  form.querySelectorAll('[name=tempo_vendido]').forEach((r) => r.addEventListener('change', recalcular))
  f.data_inicio.addEventListener('change', recalcular)
  f.data_vencimento.addEventListener('change', recalcular)
  f.quantidade_chamados.addEventListener('input', () => {
    estado.quantidade_chamados = Number(f.quantidade_chamados.value) || ''
    aoMudar?.()
  })
  mostrar()
  return { recalcular }
}

export function htmlPagamento(estado) {
  return `
    <fieldset class="grupo">
      <legend>Forma de pagamento:</legend>
      <label class="opcao"><input type="radio" name="forma_pagamento" value="dinheiro"> Dinheiro</label>
      <label class="opcao"><input type="radio" name="forma_pagamento" value="permuta"> Permuta</label>
      <label class="opcao"><input type="radio" name="forma_pagamento" value="dinheiro_e_permuta"> Permuta e dinheiro</label>
    </fieldset>
    <label class="campo" data-campo-valor><span>Valor:</span>
      <span class="com-icone"><input type="number" name="valor" min="0" step="0.01" inputmode="decimal" placeholder="R$ 0,00">${icones.lapis}</span></label>
    <p class="dica" data-dica-valor></p>
    ${
      estado.comissionado
        ? `<label class="campo curto"><span>Parte do apresentador</span>
            <span class="com-icone"><input type="number" name="percentual_apresentador" min="0" max="100" step="0.01" inputmode="decimal">
            <span class="sufixo">%</span></span></label>
          <p class="dica" data-dica-comissao></p>`
        : ''
    }
    <label class="campo" data-campo-permuta><span>Permuta</span>
      <span class="com-icone"><textarea name="descricao_permuta" rows="3" placeholder="Descrição da permuta"></textarea>${icones.lapis}</span></label>
    <label class="campo" data-campo-estimado><span>Valor estimado da permuta <small>(opcional)</small></span>
      <input type="number" name="valor_estimado_permuta" min="0" step="0.01" inputmode="decimal" placeholder="R$ 0,00"></label>
    <label class="campo"><span>Tipo de anúncio:</span>
      <select name="tipo_anuncio">
        ${Object.entries(textoTipoAnuncio).map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}
      </select></label>
    <label class="campo" data-campo-adicional><span>Valor adicional <small>(opcional)</small></span>
      <input type="number" name="valor_adicional" min="0" step="0.01" inputmode="decimal" placeholder="R$ 0,00"></label>
    <p class="dica">Só para anúncio escrito pelo apresentador. Cobrado uma vez só, não se repete na renovação.</p>
    <label class="campo"><span>Data de pagamento:</span><input type="date" name="data_pagamento"></label>
    <p class="dica">O contrato entra no faturamento do mês da data de pagamento. Deixe vazio se ainda não foi pago.</p>
    <label class="campo"><span>Observação <small>(opcional)</small></span><textarea name="observacao" rows="2"></textarea></label>`
}

const temAdicional = (e) => e.tipo_anuncio === 'escrito_apresentador'

// preco = preço por chamada (Configurações). A sugestão de valor só é usada enquanto o valor não foi editado à mão.
export function ligarPagamento(form, estado, preco) {
  const f = form.elements
  const dicaValor = form.querySelector('[data-dica-valor]')

  function sugerir() {
    const q = Number(estado.quantidade_chamados) || 0
    if (!(preco > 0)) {
      dicaValor.textContent = 'Defina o preço por chamada em Configurações para o sistema sugerir o valor.'
      return
    }
    dicaValor.textContent = `Sugestão: ${q} chamadas × ${dinheiro(preco)} = ${dinheiro(q * preco)}`
    if (!estado.valorEditado && q) {
      estado.valor = (q * preco).toFixed(2)
      f.valor.value = estado.valor
    }
  }

  function mostrarComissao() {
    const dica = form.querySelector('[data-dica-comissao]')
    if (!dica) return
    const total = Number(estado.forma_pagamento === 'permuta' ? 0 : estado.valor) + Number(temAdicional(estado) ? estado.valor_adicional : 0)
    dica.textContent = `Comissão: ${dinheiro((total * Number(estado.percentual_apresentador)) / 100)}. Só ela entra no faturamento.`
  }

  function aplicarForma() {
    estado.forma_pagamento = f.forma_pagamento.value
    const semValor = estado.forma_pagamento === 'permuta'
    const semPermuta = estado.forma_pagamento === 'dinheiro'
    f.valor.disabled = semValor
    f.descricao_permuta.disabled = semPermuta
    f.valor_estimado_permuta.disabled = semPermuta
    form.querySelector('[data-campo-valor]').classList.toggle('desativado', semValor)
    form.querySelector('[data-campo-permuta]').classList.toggle('desativado', semPermuta)
    form.querySelector('[data-campo-estimado]').classList.toggle('desativado', semPermuta)
  }

  // O adicional só existe quando o apresentador escreve o anúncio.
  function aplicarTipo() {
    estado.tipo_anuncio = f.tipo_anuncio.value
    const semAdicional = !temAdicional(estado)
    f.valor_adicional.disabled = semAdicional
    form.querySelector('[data-campo-adicional]').classList.toggle('desativado', semAdicional)
  }

  f.forma_pagamento.value = estado.forma_pagamento
  f.valor.value = estado.valor ?? ''
  f.descricao_permuta.value = estado.descricao_permuta ?? ''
  f.tipo_anuncio.value = estado.tipo_anuncio
  f.data_pagamento.value = estado.data_pagamento ?? ''

  form.querySelectorAll('[name=forma_pagamento]').forEach((r) => r.addEventListener('change', aplicarForma))
  f.valor.addEventListener('input', () => {
    estado.valor = f.valor.value
    estado.valorEditado = true
  })
  f.descricao_permuta.addEventListener('input', () => (estado.descricao_permuta = f.descricao_permuta.value))
  f.tipo_anuncio.addEventListener('change', aplicarTipo)
  f.data_pagamento.addEventListener('change', () => (estado.data_pagamento = f.data_pagamento.value))

  for (const nome of ['valor_adicional', 'valor_estimado_permuta', 'observacao']) {
    f[nome].value = estado[nome] ?? ''
    f[nome].addEventListener('input', () => (estado[nome] = f[nome].value))
  }

  if (estado.comissionado) {
    f.percentual_apresentador.value = estado.percentual_apresentador
    f.percentual_apresentador.addEventListener('input', () => (estado.percentual_apresentador = f.percentual_apresentador.value))
    form.addEventListener('input', mostrarComissao)
    form.addEventListener('change', mostrarComissao)
  }

  aplicarForma()
  aplicarTipo()
  sugerir()
  mostrarComissao()
  return {
    sugerir() {
      sugerir()
      mostrarComissao()
    },
  }
}

export function validarPeriodo(e) {
  if (!e.anunciante_id) return 'Escolha o anunciante.'
  if (e.comissionado) {
    const dias = Object.entries(e.horarios)
    if (!dias.length) return 'Escolha pelo menos um dia da semana.'
    const semHorario = diasDaSemana.find(([d]) => e.horarios[d] && !e.horarios[d].length)
    if (semHorario) return `Falta o horário de ${semHorario[1].toLowerCase()}.`
  }
  if (!e.data_inicio || !e.data_vencimento) return 'Preencha as datas de início e de vencimento.'
  if (e.minInicio && e.data_inicio < e.minInicio) return `O início não pode ser antes de ${formatar(e.minInicio)}.`
  if (e.data_vencimento < e.data_inicio) return 'O vencimento não pode ser antes do início.'
  if (!(Number(e.quantidade_chamados) > 0)) return 'A quantidade de chamadas precisa ser maior que zero.'
  return ''
}

export function validarPagamento(e) {
  if (e.forma_pagamento !== 'permuta' && (e.valor === '' || e.valor == null)) return 'Preencha o valor.'
  if ([e.valor, temAdicional(e) ? e.valor_adicional : 0, e.valor_estimado_permuta].some((v) => Number(v) < 0)) return 'Os valores não podem ser negativos.'
  const p = e.percentual_apresentador
  if (e.comissionado && (p === '' || !(Number(p) >= 0 && Number(p) <= 100))) return 'A parte do apresentador precisa ficar entre 0 e 100%.'
  if (e.forma_pagamento !== 'dinheiro' && !e.descricao_permuta?.trim()) return 'Descreva a permuta.'
  return ''
}

// Campo opcional vazio vai como null de verdade, nunca como texto vazio.
const numeroOuNulo = (v) => (v === '' || v == null ? null : Number(v))

// Monta a linha que vai para a tabela contratos, limpando o que não combina com a forma de pagamento.
export function montarContrato(e) {
  return {
    janela_id: e.comissionado ? null : e.janela_id,
    ...(e.comissionado && { horarios: e.horarios, percentual_apresentador: Number(e.percentual_apresentador) }),
    anunciante_id: Number(e.anunciante_id),
    tempo_vendido: e.tempo_vendido,
    data_inicio: e.data_inicio,
    data_vencimento: e.data_vencimento,
    quantidade_chamados: Number(e.quantidade_chamados),
    tipo_anuncio: e.tipo_anuncio,
    forma_pagamento: e.forma_pagamento,
    valor: e.forma_pagamento === 'permuta' ? null : Number(e.valor),
    descricao_permuta: e.forma_pagamento === 'dinheiro' ? null : e.descricao_permuta.trim(),
    valor_adicional: temAdicional(e) ? numeroOuNulo(e.valor_adicional) : null,
    valor_estimado_permuta: e.forma_pagamento === 'dinheiro' ? null : numeroOuNulo(e.valor_estimado_permuta),
    observacao: e.observacao?.trim() || null,
    data_pagamento: e.data_pagamento || null,
  }
}
