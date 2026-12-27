import test from 'node:test'
import assert from 'node:assert/strict'
import { activityEntry, change, monthPeriods, summarize } from '../src/features/transactions/model/activity.js'
import { passwordChecks } from '../src/features/auth/components/passwords.js'

const own = new Set(['uah', 'usd'])
const row = (kind, amount, extra) => ({ kind, amount, currency: 'UAH', status: 'Completed', sourceAccountId: null, destinationAccountId: null, ...extra })

test('activity direction follows the own accounts and the selected currency', () => {
  const exchange = row('Exchange', 4524, { sourceAccountId: 'uah', destinationAccountId: 'usd', destinationCurrency: 'USD', receivedAmount: 100 })
  assert.deepEqual(activityEntry(exchange, own, 'UAH'), { direction: 'outgoing', amount: 4524 })
  assert.deepEqual(activityEntry(exchange, own, 'USD'), { direction: 'incoming', amount: 100 })
  assert.equal(activityEntry(exchange, own, 'EUR'), null)
})

test('analytics counts completed spending and income, but not exchanges or rejected payments', () => {
  const result = summarize([
    row('Purchase', 300, { sourceAccountId: 'uah' }), row('CardTransfer', 100, { sourceAccountId: 'uah' }),
    row('Purchase', 999, { sourceAccountId: 'uah', status: 'Rejected' }), row('TopUp', 500, { destinationAccountId: 'uah' }),
    row('Exchange', 50, { sourceAccountId: 'uah', destinationAccountId: 'usd', destinationCurrency: 'USD', receivedAmount: 1 }),
  ], own, 'UAH')
  assert.equal(result.spent, 400)
  assert.equal(result.received, 500)
  assert.deepEqual(result.categories, [{ kind: 'Purchase', amount: 300, share: .75 }, { kind: 'CardTransfer', amount: 100, share: .25 }])
})

test('month comparison clamps to the length of a shorter previous month', () => {
  assert.deepEqual(monthPeriods(0, new Date(2026, 2, 31)), { current: { from: '2026-03-01', through: '2026-03-31' }, previous: { from: '2026-02-01', through: '2026-02-28' } })
  assert.equal(change(10, 0), null)
  assert.equal(change(150, 100), 50)
})

test('password checks report each requirement', () => {
  assert.deepEqual(passwordChecks('Short1!'), { length: false, letters: true, number: true, symbol: true })
  assert.deepEqual(passwordChecks('довгийпарольбезцифр'), { length: true, letters: false, number: false, symbol: false })
})
