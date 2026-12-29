export function formatTicketNumber(value) {
  const code = String(value ?? '').replaceAll('-', '').toUpperCase()
  if (!code.startsWith('CG')) return value || 'Code indisponible'

  const characters = code.slice(2)
  if (characters.length !== 12) return value
  return `CG-${characters.slice(0, 4)}-${characters.slice(4, 8)}-${characters.slice(8, 12)}`
}

export function formatTicketAmount(value) {
  if (value === null || value === undefined || value === '') return 'Montant indisponible'
  const amount = Number(value)
  if (!Number.isFinite(amount)) return 'Montant indisponible'
  if (amount === 0) return 'Gratuit'
  return `${amount.toLocaleString('fr-FR')} FCFA`
}
