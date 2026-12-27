import { localText } from '../../localization/utils/localText.js'
export function readPassword(data) {
  const password = data.get('password')
  if (password !== data.get('confirmPassword')) throw new Error(localText("Passwords do not match.", 'Паролі не збігаються.'))
  return password
}

export function passwordChecks(password) {
  return {
    length: password.length >= 12,
    letters: /\p{Lu}/u.test(password) && /\p{Ll}/u.test(password),
    number: /\d/.test(password),
    symbol: /[^\p{L}\d\s]/u.test(password),
  }
}
