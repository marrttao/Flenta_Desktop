import type { WorkspaceText } from '../../workspace/model/useWorkspaceText'

export interface AccountSettings { phone: string; defaultCurrency: string; transactionNotifications: boolean }

export function currencyNames(t: WorkspaceText['text']): Record<string, string> {
  return { UAH: t('Ukrainian hryvnia', 'українська гривня'), USD: t('US dollar', 'долар США'), EUR: t('Euro', 'євро'), GBP: t('British pound', 'британський фунт'), PLN: t('Polish złoty', 'польський злотий') }
}
