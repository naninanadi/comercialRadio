// Datas são sempre textos 'AAAA-MM-DD', o mesmo formato do banco.
// Assim dá para comparar com < e > direto, e não há problema de fuso horário.

const DIA = 86400000
const dois = (n) => String(n).padStart(2, '0')

export const montar = (a, m, d) => `${a}-${dois(m)}-${dois(d)}`

export function hoje() {
  const d = new Date()
  return montar(d.getFullYear(), d.getMonth() + 1, d.getDate())
}

export function partes(s) {
  const [a, m, d] = s.split('-').map(Number)
  return { a, m, d }
}

const paraNumero = (s) => {
  const { a, m, d } = partes(s)
  return Date.UTC(a, m - 1, d)
}
const deNumero = (t) => {
  const x = new Date(t)
  return montar(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate())
}

export const somarDias = (s, n) => deNumero(paraNumero(s) + n * DIA)
export const diasEntre = (de, ate) => Math.round((paraNumero(ate) - paraNumero(de)) / DIA)
export const diaDaSemana = (s) => new Date(paraNumero(s)).getUTCDay() // 0 = domingo
export const diasNoMes = (a, m) => new Date(Date.UTC(a, m, 0)).getUTCDate()

// O programa vai ao ar de segunda a sexta, feriados inclusive.
export function diaDePrograma(s) {
  const w = diaDaSemana(s)
  return w >= 1 && w <= 5
}

export function proximoDiaDePrograma(s) {
  let x = s
  while (!diaDePrograma(x)) x = somarDias(x, 1)
  return x
}

// Cada dia de programa do período é uma chamada.
export function contarDiasDePrograma(inicio, fim) {
  if (!inicio || !fim || fim < inicio) return 0
  let n = 0
  for (let x = inicio; x <= fim; x = somarDias(x, 1)) if (diaDePrograma(x)) n++
  return n
}

// RN08: o "mês" vai do início até a véspera do mesmo dia no mês seguinte (21/01 → 20/02).
// Se o mês seguinte não tem esse dia (ex.: 31/01), vai até o último dia dele.
export function vencimentoDoMes(inicio) {
  const { a, m, d } = partes(inicio)
  const proxA = m === 12 ? a + 1 : a
  const proxM = m === 12 ? 1 : m + 1
  const ultimo = diasNoMes(proxA, proxM)
  if (d > ultimo) return montar(proxA, proxM, ultimo)
  return somarDias(montar(proxA, proxM, d), -1)
}

export function somarMeses(s, n) {
  const { a, m, d } = partes(s)
  const total = a * 12 + (m - 1) + n
  const na = Math.floor(total / 12)
  const nm = (total % 12) + 1
  return montar(na, nm, Math.min(d, diasNoMes(na, nm)))
}

export function formatar(s) {
  if (!s) return '—'
  const { a, m, d } = partes(s)
  return `${dois(d)}/${dois(m)}/${a}`
}

export const nomesDosMeses = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]
