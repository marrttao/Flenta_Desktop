import { useState } from 'react'
import { useResource } from '../../workspace/model/useResource'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { Feedback } from '../../workspace/ui/WorkspaceControls'
import type { IdentityData, KycItem } from '../model/workflowTypes'
import styles from './AdminDesk.module.css'

interface Evidence { verificationId: string; ownerId: string; providerSessionId: string | null; identity: IdentityData | null; documents: { frontImage: string | null; backImage: string | null } | null }

export function AdminKycReview({ item, onDecision }: { item: KycItem; onDecision: (approved: boolean, reason: string) => void }) {
  const { text: t, locale } = useWorkspaceText()
  const { state, reload } = useResource<Evidence>('/api/admin/kyc/' + item.id + '/evidence')
  const [reason, setReason] = useState('')
  const submitted = new Date(item.createdAt).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' })
  const header = (name: string) => <header><h2>{name}</h2><p className={styles.muted}>#{item.ownerId.slice(-4)} · {t('Submitted', 'Подано')} {submitted} UTC</p></header>
  if (state.status !== 'ready') return <section className={`${styles.panel} ${styles.review}`}>{header(item.displayName)}
    {state.status === 'error' ? <><Feedback error={state.error}/><button type="button" className={styles.outline} onClick={reload}>{t('Retry', 'Повторити')}</button></> : <p role="status">{t('Loading identity evidence…', 'Завантажуємо дані перевірки…')}</p>}</section>
  const { identity, documents } = state.data
  const facts: [string, string | null | undefined][] = [[t('Full legal name', 'Повне ім’я'), identity?.fullName], [t('Tax ID (RNOKPP)', 'РНОКПП'), identity?.taxNumber], [t('Date of birth', 'Дата народження'), identity?.dateOfBirth], [t('Document number', 'Номер документа'), identity?.documentNumber], [t('Country', 'Країна'), identity?.country], [t('Provider · attempt', 'Провайдер · спроба'), `${item.provider} · ${item.attempt}`]]
  const reasons = [t('The document image is unclear', 'Зображення документа нечітке'), t('The document is not valid', 'Документ недійсний'), t('Data does not match the profile', 'Дані не збігаються з профілем'), t('The face check did not pass', 'Перевірку обличчя не пройдено')]
  return <section className={`${styles.panel} ${styles.review}`}>{header(identity?.fullName || item.displayName)}
    <div className={styles.documents}>{(['frontImage', 'backImage'] as const).map((side, index) => {
      const label = index === 0 ? t('Front side', 'Лицьовий бік') : t('Back side', 'Зворотний бік')
      const image = documents?.[side]
      return <figure key={side}><figcaption>{label}</figcaption>{image ? <a href={image} target="_blank" rel="noreferrer"><img src={image} alt={`${label} · ${t('identity document', 'документ')}`} referrerPolicy="no-referrer"/></a> : <p>{t('This image is not returned by the provider.', 'Провайдер не повернув це зображення.')}</p>}</figure>
    })}</div>
    <h3>{t('Extracted data', 'Розпізнані дані')}</h3>
    <dl className={styles.facts}>{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value || '—'}</dd></div>)}</dl>
    <p className={styles.match} data-ok={Boolean(identity)}>{identity ? t('Identity data confirmed by the provider', 'Дані особи підтверджено провайдером') : t('No approved identity data. Ask the client to resubmit.', 'Підтверджених даних немає. Потрібне повторне подання.')}</p>
    <label className={styles.field}>{t('Rejection reason', 'Причина відхилення')}<select value={reason} onChange={event => setReason(event.target.value)}><option value="">{t('Select a reason if rejecting', 'Обери причину для відхилення')}</option>{reasons.map(value => <option key={value}>{value}</option>)}</select></label>
    <div className={styles.pair}><button type="button" className={styles.approve} disabled={!identity || !documents?.frontImage} onClick={() => onDecision(true, '')}>{t('Approve KYC', 'Схвалити KYC')}</button>
      <button type="button" className={styles.reject} onClick={() => onDecision(false, reason)}>{t('Reject KYC', 'Відхилити KYC')}</button></div>
    <p className={styles.muted}>{t('Decisions are recorded in the audit log.', 'Рішення записуються до журналу дій.')}<br/>{t('Images are temporary provider links and are not stored.', 'Зображення — тимчасові посилання провайдера, вони не зберігаються.')}</p>
  </section>
}
