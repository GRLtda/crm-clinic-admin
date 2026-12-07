/** Texto do tempo de atraso (dias de calendário, calculados pela API). */
export function overdueLabel(overdue) {
  if (!overdue || overdue.days == null) return ''
  const days = Number(overdue.days)
  if (days <= 0) return 'Atrasado desde hoje'
  return `Atrasado há ${days} ${days === 1 ? 'dia' : 'dias'}`
}

/** Variante curta para chips: "há 5 dias". */
export function overdueShort(days) {
  if (days == null) return ''
  const n = Number(days)
  if (n <= 0) return 'desde hoje'
  return `há ${n} ${n === 1 ? 'dia' : 'dias'}`
}
