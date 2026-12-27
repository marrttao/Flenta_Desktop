import { localText } from '../../localization/utils/localText.js'
export function parseAmount(value) {
  const normalized = String(value).trim().replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) throw new Error(localText("Enter an amount with up to two decimal places.", 'Вкажіть суму з точністю до двох знаків після коми.'))
  const amount = Number(normalized)
  if (!Number.isFinite(amount) || amount <= 0 || amount > 10_000_000_000) {
    throw new Error(localText("The amount must be positive and at most 10,000,000,000.", 'Сума має бути більшою за 0 і не перевищувати 10 000 000 000 ₴.'))
  }
  return amount
}

export const money = (amount) => new Intl.NumberFormat(localText('en-US', 'uk-UA'), {
  style: 'currency', currency: 'UAH', maximumFractionDigits: 2,
}).format(amount)

function messages() {
  return {
    'otp.cancelled': localText("Confirmation cancelled. No payment was made.", 'Підтвердження скасовано. Кошти не переказано.'),
    'otp.locked': localText("Attempt limit reached. Start the operation again for a new code.", 'Спроби вичерпано. Повторіть операцію для отримання нового коду.'),
    'otp.expired': localText("Invalid or expired code. Please try again.", 'Код недійсний або термін дії минув. Повторіть операцію.'),
    'otp.rate_limited': localText("Too many requests. Please try again later.", 'Забагато запитів на підтвердження. Спробуйте пізніше.'),
    'banking.not_configured': localText("Banking is not configured.", 'Банківський API ще не налаштований. Потрібні PostgreSQL, міграції та ключ шифрування карток.'),
    'banking.unavailable': localText("Banking is temporarily unavailable. Try again.", 'Банківська база тимчасово недоступна. Спробуйте ще раз.'),
    'banking.storage_unavailable': localText("Banking storage is temporarily unavailable. Retry the same operation or refresh.", 'Банківська база тимчасово недоступна. Повторіть цю саму операцію або оновіть дані.'),
    'banking.not_found': localText("Account or card not found.", 'Рахунок або картку не знайдено серед доступних вам даних.'),
    'account.insufficient_funds': localText("Insufficient funds including fees.", 'На рахунку недостатньо коштів з урахуванням комісії.'),
    'transfer.recipient_not_found': localText("The recipient account was not found in this sandbox.", 'Рахунок одержувача не знайдено в цій пісочниці.'),
    'transfer.same_account': localText("Choose another recipient account.", 'Оберіть інший рахунок одержувача.'),
    'transaction.key_reused': localText("The operation key is already in use.", 'Ключ операції вже використано для іншого запиту.'),
    'card.closed': localText("A closed card cannot be reactivated.", 'Закриту картку не можна активувати повторно.'),
    'card.unavailable': localText("Card details require an active, unexpired card.", 'Реквізити доступні лише для активної непростроченої картки.'),
    'auth.provider_unavailable': localText('Authentication service is temporarily unavailable.', 'Сервіс автентифікації тимчасово недоступний.'),
    'auth.not_configured': localText('Authentication service is unavailable.', 'Сервіс автентифікації недоступний.'),
    'auth.current_password_required': localText('Enter your current password.', 'Введи поточний пароль.'),
    'auth.invalid_current_password': localText('The current password is incorrect.', 'Поточний пароль неправильний.'),
    'auth.rate_limited': localText('Too many requests. Try again in a minute.', 'Забагато запитів. Спробуй за хвилину.'),
    'auth.invalid_mfa_code': localText('Incorrect or expired code. Enter the current code from your authenticator app.', 'Код неправильний або застарів. Введи поточний код із застосунку автентифікатора.'),
    'auth.mfa_unavailable': localText('Authenticator setup is turned off on the server.', 'Підключення автентифікатора вимкнено на сервері.'),
    'auth.mfa_limit': localText('Too many authenticators. Remove an unused one first.', 'Забагато автентифікаторів. Спершу видали зайвий.'),
    'auth.session_missing': localText('This session has already ended.', 'Цю сесію вже завершено.'),
    'auth.sessions_unavailable': localText('Session history is unavailable.', 'Історія сесій недоступна.'),
    'auth.invalid_credentials': localText("Incorrect password or invalid session.", 'Неправильний пароль або недійсна сесія.'),
  }
}

export function bankingError(error) {
  return messages()[error.code] || error.message || localText("Could not complete the operation.", 'Не вдалося виконати операцію.')
}

export const transactionKind = { TopUp: 'Поповнення', InternalTransfer: 'Між рахунками', IbanTransfer: 'Переказ за IBAN' }
export const statusName = { Active: 'Активна', Blocked: 'Заблокована', Closed: 'Закрита', Completed: 'Виконано', Rejected: 'Відхилено', Pending: 'В обробці' }
