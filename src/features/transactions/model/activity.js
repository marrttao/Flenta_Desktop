// Account activity as seen from the user's own accounts, one currency at a time.
const SPENDING = new Set(['Purchase', 'MobileTopUp', 'LoanRepayment', 'CashWithdrawal', 'IbanTransfer', 'CardTransfer', 'InternalTransfer'])
const INCOME = new Set(['TopUp', 'IbanTransfer', 'CardTransfer', 'InternalTransfer'])

/** Direction and amount of a transaction in `currency`, or null when it does not touch that currency. */
export function activityEntry(row, ownAccountIds, currency) {
  const fromOwn = Boolean(row.sourceAccountId && ownAccountIds.has(row.sourceAccountId))
  const toOwn = Boolean(row.destinationAccountId && ownAccountIds.has(row.destinationAccountId))
  const received = row.destinationCurrency && row.receivedAmount != null
    ? { currency: row.destinationCurrency, amount: row.receivedAmount } : { currency: row.currency, amount: row.amount }
  if (fromOwn && toOwn && row.currency === received.currency) return row.currency === currency ? { direction: 'internal', amount: row.amount } : null
  if (fromOwn && row.currency === currency) return { direction: 'outgoing', amount: row.amount }
  if (toOwn && received.currency === currency) return { direction: 'incoming', amount: received.amount }
  if (!fromOwn && !toOwn && row.currency === currency) return { direction: row.kind === 'SavingsWithdrawal' ? 'incoming' : 'outgoing', amount: row.amount }
  return null
}

export function matchesQuery(parts, query) {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  const compact = needle.replace(/\s/g, '')
  return parts.some(part => {
    const value = String(part ?? '').toLowerCase()
    return value.includes(needle) || value.replace(/\s/g, '').includes(compact)
  })
}

/** Completed spending by operation kind and completed income, largest first. */
export function summarize(rows, ownAccountIds, currency) {
  const categories = new Map()
  const income = []
  let spent = 0, received = 0
  for (const row of rows) {
    if (row.status !== 'Completed') continue
    const entry = activityEntry(row, ownAccountIds, currency)
    if (!entry) continue
    if (entry.direction === 'outgoing' && SPENDING.has(row.kind)) {
      spent += entry.amount
      categories.set(row.kind, (categories.get(row.kind) ?? 0) + entry.amount)
    } else if (entry.direction === 'incoming' && INCOME.has(row.kind)) {
      received += entry.amount
      income.push({ row, amount: entry.amount })
    }
  }
  return {
    spent, received, income,
    categories: [...categories].map(([kind, amount]) => ({ kind, amount, share: spent ? amount / spent : 0 })).sort((a, b) => b.amount - a.amount),
  }
}

const iso = date => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')

/** The current or previous calendar month up to today's day, with the same days of the month before it. */
export function monthPeriods(monthsBack, now = new Date()) {
  const period = back => {
    const first = new Date(now.getFullYear(), now.getMonth() - back, 1)
    const lastDay = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
    return { from: iso(first), through: iso(new Date(first.getFullYear(), first.getMonth(), Math.min(now.getDate(), lastDay))) }
  }
  return { current: period(monthsBack), previous: period(monthsBack + 1) }
}

/** "2026-11-14" → "14.11.2026" */
export const shortDate = value => value.slice(0, 10).split('-').reverse().join('.')

/** Relative change in percent, or null when there is nothing to compare with. */
export function change(current, previous) { return previous > 0 ? (current - previous) / previous * 100 : null }
