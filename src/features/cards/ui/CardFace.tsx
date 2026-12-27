import type { Card } from '../../dashboard/model/useDashboard'
import { lastDigits } from '../../banking/utils/transactionLabel'
import { flowMark } from '../../workspace/ui/flowIconPaths'
import type { CardArtwork } from '../model/cardPreferences'
import styles from './CardFlow.module.css'

interface Props { card: Card; holder: string; balance: string; balanceLabel: string; type?: string; artwork?: CardArtwork }

/** Card preview used across the card management screens (Figma: Original / Minimal card preview, 370×196). */
export function CardFace({ card, holder, balance, balanceLabel, type = 'Visa · Debit', artwork = 'original' }: Props) {
  return <div className={`${styles.face} ${artwork === 'minimal' ? styles.minimal : ''}`}>
    <div className={styles.faceTop}>
      <span className={styles.faceLogo}><svg width="22" height="20" viewBox="0 0 22 20" fill="currentColor" aria-hidden="true"><path d={flowMark}/></svg>flenta</span>
      <span>{type}</span>
    </div>
    <div className={styles.faceNumber}>{`••••  ••••  ••••  ${lastDigits(card.maskedNumber)}`}</div>
    <div className={styles.faceHolder}>{holder.toUpperCase()}</div>
    <div className={styles.faceBottom}><span>{balanceLabel}</span><strong>{balance}</strong></div>
  </div>
}
