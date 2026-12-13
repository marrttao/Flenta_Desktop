import { localText } from '../../localization/utils/localText.js'
export function readPassword(data) {
  const password = data.get('password')
  if (password !== data.get('confirmPassword')) throw new Error(localText("Passwords do not match.", 'Паролі не збігаються.'))
  return password
}
