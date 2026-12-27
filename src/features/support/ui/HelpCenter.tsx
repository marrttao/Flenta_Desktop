import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/providers/authContext'
import { OnboardingLayout } from '../../auth/ui/Onboarding'
import styles from '../../auth/ui/Onboarding.module.css'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { FlowIcon } from '../../workspace/ui/FlowIcon'
import { Icon } from '../../workspace/ui/Icon'
import { faq, type FaqTopic } from './supportCopy'
import { SupportRequests } from './SupportRequests'

/** Help for visitors and for clients who have not finished identity verification yet. */
export function HelpCenter({ initialQuery }: { initialQuery: string }) {
  const { text: t } = useWorkspaceText()
  const { user } = useAuth()
  const [query, setQuery] = useState(initialQuery)
  const [topic, setTopic] = useState<FaqTopic>('cards')
  const topics: [FaqTopic, string, string][] = [['cards', t('Cards', 'Картки'), t('Cards and accounts', 'Картки та рахунки')], ['transfers', t('Payments', 'Платежі'), t('Payments and transfers', 'Платежі та перекази')], ['account', t('Security', 'Безпека'), t('Account and security', 'Обліковий запис і безпека')]]
  const needle = query.trim().toLowerCase()
  const entries = faq.filter(entry => needle ? [...entry.question, ...entry.answer].some(part => part.toLowerCase().includes(needle)) : entry.topic === topic)
  return <OnboardingLayout title={t('Help center', 'Центр допомоги')} back="/">
    <div className={styles.help}>
      <div className={styles.intro}><p className={styles.eyebrow}>{t('We’re here for you', 'Ми поруч')}</p><h1>{t('How can we help?', 'Чим допомогти?')}</h1><p className={styles.lead}>{t('Find an answer or get in touch with our team.', 'Знайди відповідь або звернися до нашої команди.')}</p></div>
      <div className={styles.helpGrid}>
        <section className={styles.helpPanel}>
          <label className={styles.surface}><Icon name="search" size={20}/><span className={styles.srOnly}>{t('Search for answers', 'Пошук відповідей')}</span><input type="search" value={query} maxLength={100} placeholder={t('Search for answers', 'Пошук відповідей')} onChange={event => setQuery(event.target.value)}/></label>
          <div className={styles.tabs} role="group" aria-label={t('Topics', 'Теми')}>{topics.map(([id, label]) => <button key={id} type="button" aria-pressed={!needle && topic === id} onClick={() => { setTopic(id); setQuery('') }}>{label}</button>)}</div>
          <h2>{needle ? t('Search results', 'Результати пошуку') : topics.find(([id]) => id === topic)?.[2]}</h2>
          {entries.map((entry, index) => <details key={entry.id} className={styles.faq} name="help-faq" open={index === 0}><summary>{t(...entry.question)}<FlowIcon name="chevron-down"/></summary><p>{t(...entry.answer)}</p></details>)}
          {!entries.length && <p className={styles.note} role="status">{t('Nothing found. Try another word.', 'Нічого не знайдено. Спробуй інше слово.')}</p>}
        </section>
        {user ? <div className={styles.stack}><SupportRequests/></div> : <section className={styles.contact}>
          <div className={styles.contactCard}><FlowIcon name="message-chat-circle"/><div><strong>{t('Still need help?', 'Потрібна допомога?')}</strong><p>{t('Log in to chat with our team.', 'Увійди, щоб написати нашій команді.')}</p></div></div>
          <Link className={styles.primary} to="/auth/sign-in">{t('Chat with us', 'Написати нам')}<FlowIcon name="arrow-right"/></Link>
        </section>}
      </div>
    </div>
  </OnboardingLayout>
}
