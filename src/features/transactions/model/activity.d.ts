import type { Transaction } from '../../dashboard/model/useDashboard'
export type Direction = 'incoming' | 'outgoing' | 'internal'
export interface ActivityEntry { direction: Direction; amount: number }
export interface Category { kind: string; amount: number; share: number }
export interface ActivitySummary { spent: number; received: number; categories: Category[]; income: { row: Transaction; amount: number }[] }
export interface Period { from: string; through: string }
export function activityEntry(row: Transaction, ownAccountIds: Set<string>, currency: string): ActivityEntry | null
export function matchesQuery(parts: unknown[], query: string): boolean
export function summarize(rows: Transaction[], ownAccountIds: Set<string>, currency: string): ActivitySummary
export function monthPeriods(monthsBack: number, now?: Date): { current: Period; previous: Period }
export function shortDate(value: string): string
export function change(current: number, previous: number): number | null
