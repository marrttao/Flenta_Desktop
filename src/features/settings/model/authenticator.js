/** Setup link understood by Google Authenticator and compatible apps. Supabase uses SHA-1, six digits and 30 seconds. */
export function authenticatorUri(secret, account) {
  return `otpauth://totp/Flenta:${encodeURIComponent(account)}?secret=${secret}&issuer=Flenta&algorithm=SHA1&digits=6&period=30`
}

/** Splits the key into groups of four so it can be typed without losing the place. */
export const groupedSecret = secret => secret.match(/.{1,4}/g)?.join(' ') ?? ''
