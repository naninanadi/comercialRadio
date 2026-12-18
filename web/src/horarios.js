// Contrato comissionado: em quais dias da semana e horários ele vai ao ar.
// O formato é o mesmo da coluna "horarios" do banco, com 0 = domingo até 6 = sábado:
//   { "3": ["08:30", "12:00"], "6": ["10:00"] }  →  quarta às 08:30 e 12:00, sábado às 10:00
import { diaDaSemana, somarDias, contarDiasDePrograma } from './datas.js'

export const diasDaSemana = [
  ['1', 'Segunda'], ['2', 'Terça'], ['3', 'Quarta'], ['4', 'Quinta'],
  ['5', 'Sexta'], ['6', 'Sábado'], ['0', 'Domingo'],
]

// Aceita "08:30", "8:30", "0830", "8h30", "8h" e "8". Devolve "08:30", ou null se não for um horário.
export function lerHorario(texto) {
  const m = String(texto).trim().toLowerCase().match(/^(\d{1,2})(?:[:h]?(\d{2})|h)?$/)
  if (!m) return null
  const hora = Number(m[1])
  const minuto = Number(m[2] ?? 0)
  if (hora > 23 || minuto > 59) return null
  return `${String(hora).padStart(2, '0')}:${String(minuto).padStart(2, '0')}`
}

export const horariosDoDia = (horarios, dia) => horarios?.[diaDaSemana(dia)] ?? []

// Comissionado: cada horário de cada dia é uma chamada. Não comissionado: uma por dia de programa.
export function contarChamadas(inicio, fim, horarios) {
  if (!horarios) return contarDiasDePrograma(inicio, fim)
  if (!inicio || !fim || fim < inicio) return 0
  let n = 0
  for (let x = inicio; x <= fim; x = somarDias(x, 1)) n += horariosDoDia(horarios, x).length
  return n
}

// "Quarta: 08:30, 12:00", um item por dia.
export function textoHorarios(horarios) {
  return diasDaSemana.filter(([d]) => horarios?.[d]?.length).map(([d, nome]) => `${nome}: ${horarios[d].join(', ')}`)
}
