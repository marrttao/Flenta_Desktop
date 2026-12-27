import test from 'node:test'
import assert from 'node:assert/strict'
import { authenticatorUri, groupedSecret } from '../src/features/settings/model/authenticator.js'

const secret = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP'

test('the setup link keeps the account and secret intact', () => {
  const uri = authenticatorUri(secret, 'anna+bank@example.com')
  assert.ok(uri.startsWith('otpauth://totp/Flenta:anna%2Bbank%40example.com?'))
  assert.deepEqual(Object.fromEntries(new URL(uri).searchParams), { secret, issuer: 'Flenta', algorithm: 'SHA1', digits: '6', period: '30' })
})

test('the manual key is grouped without losing characters', () => {
  assert.equal(groupedSecret(secret), 'JBSW Y3DP EHPK 3PXP JBSW Y3DP EHPK 3PXP')
})
