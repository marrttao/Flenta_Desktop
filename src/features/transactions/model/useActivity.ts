import { useMemo } from 'react'
import type { Account, Transaction } from '../../dashboard/model/useDashboard'
import { useResource } from '../../workspace/model/useResource'

/** All account activity of a period (the statement endpoint) together with the user's own accounts. */
export function useActivity(from: string, through: string) {
  const accounts = useResource<Account[]>('/api/accounts')
  const activity = useResource<Transaction[]>('/api/statements?' + new URLSearchParams({ from, through }), true)
  const list = accounts.state.status === 'ready' ? accounts.state.data : null
  const rows = activity.state.status === 'ready' ? activity.state.data : null
  const ownIds = useMemo(() => new Set((list ?? []).map(account => account.id)), [list])
  return {
    accounts: list ?? [], ownIds, rows: rows ?? [],
    ready: Boolean(list && rows),
    error: accounts.state.status === 'error' ? accounts.state.error : activity.state.status === 'error' ? activity.state.error : '',
    reload: () => { accounts.reload(); activity.reload() },
  }
}
