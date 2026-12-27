import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useDashboard, type Card, type DashboardModel } from '../../dashboard/model/useDashboard'
import { useResource } from '../../workspace/model/useResource'
import type { IdentityData } from '../../profile/model/identity'
import { lastDigits } from '../../banking/utils/transactionLabel'
import { parseAmount, bankingError } from '../../banking/utils/banking.js'
import { WorkspaceLayout } from '../../workspace/ui/WorkspaceLayout'
import { EmptyState, Feedback } from '../../workspace/ui/WorkspaceControls'
import { Icon } from '../../workspace/ui/Icon'
import { FlowIcon } from '../../workspace/ui/FlowIcon'
import ui from '../../workspace/ui/Workspace.module.css'
import { useCardPreferences, type CardArtwork } from '../model/cardPreferences'
import { CardPasswordDialog, CloseCardDialog, TestPurchaseDialog, type CardSecrets } from './CardDialogs'
import { CardFace } from './CardFace'
import styles from './CardFlow.module.css'

type Preferences = ReturnType<typeof useCardPreferences>
interface Flow { m: DashboardModel; card: Card; holder: string; balance: string; preferences: Preferences; to: (path: string) => string; face: (options?: { type?: string; artwork?: CardArtwork }) => ReactNode }

function CardFlow({ children }: { children: (flow: Flow) => ReactNode }) {
  const m = useDashboard()
  const t = m.text
  const [params] = useSearchParams()
  const card = m.cards.find(c => c.id === params.get('card')) ?? m.cards.find(c => c.status !== 'Closed') ?? m.cards[0]
  const identity = useResource<IdentityData | null>('/api/profile/identity')
  const preferences = useCardPreferences(m.user?.id, card?.id)
  if (!card) return <WorkspaceLayout section="cards" back={{ to: '/cards', label: t('Cards', 'Картки') }} title={t('Cards', 'Картки')} subtitle={t('Your everyday spending, in one place.', 'Усі щоденні витрати в одному місці.')}>
    <Feedback error={m.error}/>
    {m.loaded ? <section className={ui.panel}><EmptyState icon={<Icon name="card"/>} title={t('No cards yet', 'Карток поки немає')}>{t('Create a card on the Cards page first.', 'Спочатку створи картку на сторінці «Картки».')}</EmptyState></section>
      : !m.error && <p role="status">{t('Loading your cards…', 'Завантажуємо картки…')}</p>}
  </WorkspaceLayout>
  const account = m.accounts.find(a => a.id === card.accountId)
  const holder = (identity.state.status === 'ready' ? identity.state.data?.fullName : undefined) || m.user?.displayName || '—'
  const balance = account ? m.money(account.balance, account.currency) : '—'
  return children({ m, card, holder, balance, preferences, to: path => `${path}?card=${card.id}`,
    face: options => <CardFace card={card} holder={holder} balance={balance} balanceLabel={t('Balance', 'Баланс')} artwork={preferences.artwork} {...options}/> })
}

function Page({ title, subtitle, back, children }: { title: string; subtitle: string; back: { to: string; label: string }; children: ReactNode }) {
  return <WorkspaceLayout section="cards" title={title} subtitle={subtitle} back={back}>{children}</WorkspaceLayout>
}

const backToCards = (t: DashboardModel['text']) => ({ to: '/cards', label: t('Cards', 'Картки') })
const backToSettings = ({ m, to }: Flow) => ({ to: to('/cards/settings'), label: m.text('Card settings', 'Налаштування картки') })

function Result({ flow, title, subtitle }: { flow: Flow; title: string; subtitle: string }) {
  return <Page title={title} subtitle={subtitle} back={backToSettings(flow)}>
    <section className={styles.panel} role="status"><h2>{title}</h2>
      <Link className={`${ui.action} ${styles.w258}`} style={{ marginTop: 26 }} to={flow.to('/cards/settings')}>{flow.m.text('Back to card settings', 'До налаштувань картки')}</Link>
    </section>
  </Page>
}

function SwitchRow({ title, description, checked, disabled, onChange }: { title: string; description: string; checked: boolean; disabled?: boolean; onChange: (value: boolean) => void }) {
  return <div className={styles.row}>
    <span className={styles.rowIcon}><FlowIcon name="eye-off"/></span>
    <span className={styles.rowText}><strong>{title}</strong><small>{description}</small></span>
    <button type="button" role="switch" aria-checked={checked} aria-label={title} className={styles.toggle} disabled={disabled} onClick={() => onChange(!checked)}/>
  </div>
}

function LinkRow({ to, title, description }: { to: string; title: string; description: string }) {
  return <Link className={styles.row} to={to}><span className={styles.rowText}><strong>{title}</strong><small>{description}</small></span><Icon name="arrow" size={18}/></Link>
}

export function CardSettingsPage() {
  const [dialog, setDialog] = useState<'close' | 'purchase' | null>(null)
  return <CardFlow>{flow => {
    const { m, card, preferences, to, face } = flow
    const t = m.text
    const blocked = card.status === 'Blocked'
    const state = blocked && preferences.hidden ? t('Blocked and hidden', 'Заблоковано й приховано') : blocked ? t('Blocked', 'Заблоковано') : preferences.hidden ? t('Hidden', 'Приховано') : ''
    const open = (next: 'close' | 'purchase') => { m.clearFeedback(); setDialog(next) }
    return <Page title={t('Card settings', 'Налаштування картки') + (state ? ` · ${state}` : '')} back={backToCards(t)}
      subtitle={t('Manage spending, security and delivery for your virtual debit card.', 'Керуй витратами, безпекою та доставкою для віртуальної дебетової картки.')}>
      {!dialog && <Feedback error={m.error} notice={m.notice}/>}
      <div className={styles.columns}>
        <div>
          <section className={styles.panel}><h2>{t('Spending and security', 'Витрати та безпека')}</h2>
            <div className={styles.rows}>
              <LinkRow to={to('/cards/pin')} title={t('Change PIN', 'Змінити PIN')} description={t('Set or replace your four-digit card PIN.', 'Встанови або заміни чотиризначний PIN.')}/>
              <SwitchRow title={t('Block card', 'Заблокувати картку')} description={t('Temporarily pause card payments.', 'Тимчасово зупинити оплати карткою.')} checked={blocked} disabled={m.disabled || card.adminFrozen || card.status === 'Closed'}
                onChange={value => void m.run(() => m.bank.changeCard(card.id, value ? 'block' : 'unblock'), value ? t('Card frozen.', 'Картку заморожено.') : t('Card unfrozen.', 'Картку розморожено.'))}/>
              <SwitchRow title={t('Hide card', 'Приховати картку')} description={t('Hide the card without blocking payments.', 'Приховати картку, не блокуючи оплати.')} checked={preferences.hidden} onChange={hidden => preferences.save({ hidden })}/>
              <LinkRow to={to('/cards/order')} title={t('Order a physical card', 'Замовити фізичну картку')} description={t('Visa Debit · Delivery within Ukraine', 'Visa Debit · Доставка по Україні')}/>
            </div>
            <Link className={`${ui.action} ${styles.w248}`} to={to('/cards/limits')}>{t('Manage spending limits', 'Керувати лімітами')}</Link>
          </section>
          <section className={`${styles.panel} ${styles.danger}`}><h2>{t('More actions', 'Інші дії')}</h2>
            <p className={styles.note}>{t('Try a sandbox payment or close this card permanently.', 'Спробуй тестову оплату або закрий картку назавжди.')}</p>
            <div className={styles.buttons}>
              <button type="button" className={`${ui.outline} ${styles.w224}`} disabled={m.disabled || card.adminFrozen || card.status !== 'Active'} onClick={() => open('purchase')}>{t('Test purchase', 'Тестова покупка')}</button>
              <button type="button" className={`${ui.buttonDanger} ${styles.w224}`} disabled={m.disabled || card.status === 'Closed'} onClick={() => open('close')}>{t('Close card', 'Закрити картку')}</button>
            </div>
          </section>
        </div>
        <aside className={styles.aside}>{face()}
          <h2>{t('Daily limits', 'Денні ліміти')}</h2>
          <p className={styles.text}>{t('Online payments', 'Онлайн-платежі')}  ·  {m.money(preferences.onlineLimit, 'UAH')}</p>
          <p className={styles.text}>{t('In-store purchases', 'Покупки в магазинах')}  ·  {m.money(preferences.storeLimit, 'UAH')}</p>
          <p className={styles.text} style={{ fontSize: 12 }}>{t('Daily limits are a demo and are not enforced.', 'Денні ліміти демонстраційні та не застосовуються.')}</p>
        </aside>
      </div>
      {dialog === 'close' && <CloseCardDialog model={m} card={card} onClose={() => setDialog(null)}/>}
      {dialog === 'purchase' && <TestPurchaseDialog model={m} card={card} onClose={() => setDialog(null)}/>}
    </Page>
  }}</CardFlow>
}

function LimitControl({ name, label, value, max, format, onChange }: { name: string; label: string; value: number; max: number; format: string; onChange: (value: number) => void }) {
  return <div className={styles.limit}>
    <label className={styles.field}>{label}<input name={name} inputMode="decimal" required value={value || ''} onChange={event => { const next = Number(event.target.value.replace(/\D/g, '')); if (next <= max) onChange(next) }}/></label>
    <input className={styles.slider} type="range" min={0} max={max} step={100} value={value} aria-label={label} style={{ '--progress': `${value / max * 100}%` } as CSSProperties} onChange={event => onChange(Number(event.target.value))}/>
    <p className={styles.small}>{format}</p>
  </div>
}

function LimitsForm({ flow, onSaved }: { flow: Flow; onSaved: () => void }) {
  const { m, card, preferences } = flow
  const t = m.text
  const [online, setOnline] = useState(preferences.onlineLimit)
  const [store, setStore] = useState(preferences.storeLimit)
  const currency = m.accounts.find(a => a.id === card.accountId)?.currency ?? 'UAH'
  return <form className={styles.panel} onSubmit={async event => {
    event.preventDefault()
    const monthly = new FormData(event.currentTarget).get('monthly')
    const saved = await m.run(async () => {
      const monthlyLimit = parseAmount(monthly)
      if (monthlyLimit !== card.monthlyLimit) await m.request('/api/cards/' + card.id + '/settings', { method: 'PUT', body: {
        onlinePayments: card.onlinePayments, contactlessPayments: card.contactlessPayments, cashWithdrawals: card.cashWithdrawals, monthlyLimit } })
    }, '')
    if (saved) { preferences.save({ onlineLimit: online, storeLimit: store }); onSaved() }
  }}>
    <fieldset className={styles.form} disabled={m.disabled || card.status === 'Closed'}>
      <p className={styles.note}>{t('Daily limits (demo, not enforced)', 'Денні ліміти (демо, не застосовуються)')} · •••• {lastDigits(card.maskedNumber)}</p>
      <LimitControl name="online" label={t('Online payments', 'Онлайн-платежі')} value={online} max={20000} onChange={setOnline} format={`${t('Maximum', 'Максимум')} ${m.money(20000, 'UAH')}`}/>
      <LimitControl name="store" label={t('In-store purchases', 'Покупки в магазинах')} value={store} max={40000} onChange={setStore} format={`${t('Maximum', 'Максимум')} ${m.money(40000, 'UAH')}`}/>
      <label className={styles.field}>{t('Monthly spending limit', 'Місячний ліміт витрат')} ({currency})<input name="monthly" inputMode="decimal" required defaultValue={card.monthlyLimit}/></label>
      <p className={styles.note}>{t('The monthly limit is enforced for every card payment. Your available balance still applies.', 'Місячний ліміт діє для кожної оплати карткою. Доступний баланс також враховується.')}</p>
    </fieldset>
    <button className={`${ui.action} ${styles.w246} ${styles.right}`} disabled={m.disabled || card.status === 'Closed'}>{m.busy ? t('Saving…', 'Зберігаємо…') : t('Save limits', 'Зберегти ліміти')}</button>
  </form>
}

export function CardLimitsPage() {
  const [saved, setSaved] = useState(false)
  return <CardFlow>{flow => {
    const t = flow.m.text
    if (saved) return <Result flow={flow} title={t('Limits saved', 'Ліміти збережено')} subtitle={t('Your monthly limit is active. The daily limits are for demonstration only.', 'Місячний ліміт діє. Денні ліміти лише демонстраційні.')}/>
    return <Page title={t('Spending limits', 'Ліміти витрат')} back={backToSettings(flow)} subtitle={t('Set daily limits for online payments and in-store purchases.', 'Встанови денні ліміти для онлайн-платежів і покупок у магазинах.')}>
      <Feedback error={flow.m.error}/><LimitsForm key={flow.card.id} flow={flow} onSaved={() => setSaved(true)}/>
    </Page>
  }}</CardFlow>
}

export function CardPinPage() {
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  return <CardFlow>{flow => {
    const t = flow.m.text
    if (done) return <Result flow={flow} title={t('PIN updated', 'PIN оновлено')} subtitle={t('The demo PIN change is complete. No real PIN was changed.', 'Демонстрацію зміни PIN завершено. Справжній PIN не змінено.')}/>
    const field = (name: string, label: string) => <label className={styles.field}>{label}<input name={name} type="password" inputMode="numeric" autoComplete="off" pattern="[0-9]{4}" maxLength={4} required defaultValue="0000"/></label>
    return <Page title={t('Change PIN', 'Змінити PIN')} back={backToSettings(flow)} subtitle={t('Use the demo values to preview a PIN change.', 'Використай демо-значення, щоб переглянути зміну PIN.')}>
      <Feedback error={error}/>
      <form className={styles.panel} style={{ paddingTop: 30, paddingBottom: 58 }} onSubmit={event => {
        event.preventDefault(); const data = new FormData(event.currentTarget)
        if (data.get('next') === data.get('confirm')) setDone(true)
        else setError(t('The new PINs do not match.', 'Нові PIN не збігаються.'))
      }}>
        <div className={styles.form}>{field('current', t('Current PIN', 'Поточний PIN'))}{field('next', t('New PIN', 'Новий PIN'))}{field('confirm', t('Confirm new PIN', 'Підтвердь новий PIN'))}</div>
        <button className={`${ui.action} ${styles.w224}`} style={{ marginTop: 37 }}>{t('Update PIN', 'Оновити PIN')}</button>
      </form>
    </Page>
  }}</CardFlow>
}

export function CardOrderPage() {
  const [done, setDone] = useState(false)
  const settings = useResource<{ phone: string }>('/api/settings')
  return <CardFlow>{flow => {
    const t = flow.m.text
    if (done) return <Result flow={flow} title={t('Physical card order previewed', 'Перегляд замовлення завершено')} subtitle={t('No card was ordered. The delivery details are for demonstration only.', 'Картку не замовлено. Дані доставки лише демонстраційні.')}/>
    if (settings.state.status === 'loading') return <Page title={t('Order a physical card', 'Замовити фізичну картку')} back={backToSettings(flow)} subtitle={t('Loading…', 'Завантаження…')}>{null}</Page>
    const phone = settings.state.status === 'ready' ? settings.state.data.phone : ''
    return <Page title={t('Order a physical card', 'Замовити фізичну картку')} back={backToSettings(flow)} subtitle={t('Preview physical card delivery within Ukraine.', 'Переглянь доставку фізичної картки по Україні.')}>
      <form className={styles.panel} style={{ paddingTop: 24, paddingBottom: 60 }} onSubmit={event => { event.preventDefault(); setDone(true) }}>
        <div className={styles.form}>
          <label className={styles.field}>{t('Recipient', 'Одержувач')}<input required maxLength={120} autoComplete="name" defaultValue={flow.holder}/></label>
          <label className={styles.field}>{t('Phone number', 'Номер телефону')}<input required type="tel" maxLength={20} autoComplete="tel" defaultValue={phone}/></label>
          <label className={styles.field}>{t('Delivery address', 'Адреса доставки')}<input required maxLength={200} autoComplete="street-address" placeholder={t('Street, city, postal code', 'Вулиця, місто, індекс')}/></label>
        </div>
        <p className={styles.text} style={{ margin: '33px 0 46px' }}>{t('Delivery: 3–5 business days  ·  Fee:', 'Доставка: 3–5 робочих днів  ·  Комісія:')} {flow.m.money(0, 'UAH')}</p>
        <button className={`${ui.action} ${styles.w224}`}>{t('Place demo order', 'Оформити демо-замовлення')}</button>
      </form>
    </Page>
  }}</CardFlow>
}

export function CardDesignPage() {
  const navigate = useNavigate()
  return <CardFlow>{({ m, preferences, face }) => {
    const t = m.text
    const designs: [CardArtwork, string][] = [['original', t('Original', 'Оригінальний')], ['minimal', t('Minimal', 'Мінімальний')]]
    return <Page title={t('Card design', 'Дизайн картки') + (preferences.artwork === 'minimal' ? ` · ${designs[1][1]}` : '')} back={backToCards(t)}
      subtitle={t('Choose your virtual card artwork. Your card details do not change.', 'Обери вигляд віртуальної картки. Реквізити не зміняться.')}>
      <div className={styles.designs}>{designs.map(([artwork, name]) => <section key={artwork} className={styles.panel}><h2>{name}</h2>{face({ artwork })}
        <button type="button" aria-pressed={preferences.artwork === artwork} className={`${preferences.artwork === artwork ? ui.outline : ui.action} ${styles.w224}`} onClick={() => preferences.save({ artwork })}>
          {preferences.artwork === artwork ? t('Selected', 'Обрано') : t('Select design', 'Обрати дизайн')}</button>
      </section>)}</div>
      <button type="button" className={`${ui.action} ${styles.w224}`} onClick={() => navigate('/cards')}>{t('Done', 'Готово')}</button>
    </Page>
  }}</CardFlow>
}

export function CardWalletsPage() {
  const [wallet, setWallet] = useState('')
  const navigate = useNavigate()
  return <CardFlow>{({ m, card, face }) => {
    const t = m.text
    if (wallet) return <WorkspaceLayout section="cards" title={`${wallet} ${t('simulation', '· симуляція')}`} back={{ to: '/cards', label: t('Cards', 'Картки') }}
      subtitle={t('No real wallet is connected and your card details were not shared.', 'Справжній гаманець не під’єднано, реквізити картки не передавалися.')}>
      <section className={styles.panel} role="status"><h2>{t('Connection simulated', 'Підключення змодельовано')}</h2>
        <p className={styles.text} style={{ margin: '10px 0 29px' }}>{wallet} · {t('Visa debit ending in', 'Дебетова Visa, що закінчується на')} {lastDigits(card.maskedNumber)}</p>
        <div className={styles.buttons}><button type="button" className={`${ui.action} ${styles.w224}`} onClick={() => navigate('/cards')}>{t('Done', 'Готово')}</button>
          <button type="button" className={`${ui.outline} ${styles.w224}`} onClick={() => setWallet('')}>{t('Digital wallets', 'Цифрові гаманці')}</button></div>
      </section>
    </WorkspaceLayout>
    return <Page title={t('Digital wallets', 'Цифрові гаманці')} back={backToCards(t)} subtitle={t('Preview Apple Pay and Google Pay on your virtual card.', 'Переглянь Apple Pay і Google Pay для віртуальної картки.')}>
      <div className={styles.columns}>
        <section className={styles.panel} style={{ minHeight: 354 }}><h2>{t('Connect a wallet', 'Під’єднати гаманець')}</h2>
          <p className={styles.text} style={{ margin: '16px 0 38px' }}>{t('This is a simulation. No wallet will be connected.', 'Це симуляція. Гаманець не буде під’єднано.')}</p>
          <div style={{ display: 'grid', gap: 25, justifyItems: 'start' }}>
            <button type="button" className={`${ui.action} ${styles.w248}`} onClick={() => setWallet('Apple Pay')}>{t('Simulate Apple Pay', 'Змоделювати Apple Pay')}</button>
            <button type="button" className={`${ui.outline} ${styles.w248}`} onClick={() => setWallet('Google Pay')}>{t('Simulate Google Pay', 'Змоделювати Google Pay')}</button>
          </div>
        </section>
        <aside className={styles.aside} style={{ paddingTop: 20, paddingBottom: 20 }}>{face()}</aside>
      </div>
    </Page>
  }}</CardFlow>
}

export function CardTypePage() {
  const [physical, setPhysical] = useState(false)
  const [network, setNetwork] = useState<'Visa' | 'Mastercard'>('Visa')
  const navigate = useNavigate()
  return <CardFlow>{({ m, face }) => {
    const t = m.text
    const type = physical ? t('Physical', 'Фізична') : t('Virtual', 'Віртуальна')
    const changed = physical || network !== 'Visa'
    const option = (active: boolean, label: string, select: () => void) => <button type="button" aria-pressed={active} className={`${active ? ui.action : ui.outline} ${styles.w224}`} onClick={select}>{label}</button>
    return <Page title={t('Card type & network', 'Тип і платіжна система') + (changed ? ` · ${type} · ${network}` : '')} back={backToCards(t)}
      subtitle={t('Choose a card type and payment network to preview.', 'Обери тип картки та платіжну систему для перегляду.')}>
      <div className={styles.columns}>
        <section className={styles.panel} style={{ paddingBottom: 30 }}><h2>{t('Card type', 'Тип картки')}</h2>
          <div className={styles.buttons} style={{ margin: '13px 0 33px' }}>{option(!physical, t('Virtual debit', 'Віртуальна дебетова'), () => setPhysical(false))}{option(physical, t('Physical debit', 'Фізична дебетова'), () => setPhysical(true))}</div>
          <h2>{t('Payment network', 'Платіжна система')}</h2>
          <div className={styles.buttons} style={{ margin: '13px 0 36px' }}>{option(network === 'Visa', 'Visa', () => setNetwork('Visa'))}{option(network === 'Mastercard', 'Mastercard', () => setNetwork('Mastercard'))}</div>
          <button type="button" className={`${ui.outline} ${styles.w224}`} onClick={() => navigate('/cards')}>{t('Done', 'Готово')}</button>
        </section>
        <aside className={styles.aside} style={{ paddingBottom: 36 }}><h2>{type} · {network}</h2>{face({ type: `${network} · Debit` })}</aside>
      </div>
    </Page>
  }}</CardFlow>
}

function DetailsPanel({ flow }: { flow: Flow }) {
  const { m, card, holder, face } = flow
  const t = m.text
  const [secrets, setSecrets] = useState<CardSecrets | null>(null)
  const [shown, setShown] = useState({ number: false, cvv: false })
  const [asking, setAsking] = useState<'number' | 'cvv' | null>(null)
  useEffect(() => {
    if (!secrets) return
    const timeout = window.setTimeout(() => { setSecrets(null); setShown({ number: false, cvv: false }) }, 60_000)
    return () => window.clearTimeout(timeout)
  }, [secrets])
  const available = !card.adminFrozen && card.status === 'Active'
  const toggle = (part: 'number' | 'cvv') => { if (secrets) setShown(value => ({ ...value, [part]: !value[part] })); else setAsking(part) }
  const lastDay = new Date(card.expiryYear, card.expiryMonth, 0).getDate()
  const reveal = (part: 'number' | 'cvv', show: string, hide: string) => <button type="button" className={`${ui.outline} ${styles.workspaceReveal}`} disabled={!available} onClick={() => toggle(part)}>{shown[part] ? hide : show}<FlowIcon name="arrow-right"/></button>
  return <section className={styles.panel} style={{ paddingTop: 20, paddingBottom: 31 }}>
    <div className={styles.form} style={{ gap: 20 }}>
      <p className={styles.note}>{t('Only reveal your details in a private place.', 'Показуй реквізити лише там, де їх ніхто не бачить.')}</p>
      {face()}
      <div className={styles.box}><small>{t('Card number', 'Номер картки')}</small><strong>{secrets && shown.number ? secrets.number.replace(/(.{4})/g, '$1 ').trim() : `•••• •••• •••• ${lastDigits(card.maskedNumber)}`}</strong></div>
      {reveal('number', t('Reveal card number', 'Показати номер картки'), t('Hide card number', 'Приховати номер картки'))}
      <p className={styles.pair}><span>{t('Expires', 'Дійсна до')} {lastDay}.{String(card.expiryMonth).padStart(2, '0')}.{card.expiryYear}</span><span>CVV  {secrets && shown.cvv ? secrets.cvv : '•••'}</span></p>
      {reveal('cvv', t('Reveal CVV', 'Показати CVV'), t('Hide CVV', 'Приховати CVV'))}
      <div className={styles.box}><small>{t('Cardholder', 'Власник')}</small><strong>{holder}</strong></div>
      <p className={styles.small} aria-live="polite">{secrets ? t('These details will be hidden in 60 seconds.', 'Реквізити будуть приховані через 60 секунд.')
        : available ? t('Your card details are hidden and protected.', 'Реквізити картки приховано й захищено.') : t('Card details require an active, unexpired card.', 'Реквізити доступні лише для активної картки.')}</p>
    </div>
    {asking && <CardPasswordDialog card={card} text={t} onClose={() => setAsking(null)} onConfirm={async password => {
      try { setSecrets(await m.bank.requisites(card.id, password) as CardSecrets); setShown({ number: asking === 'number', cvv: asking === 'cvv' }); setAsking(null); return '' }
      catch (failure) { return bankingError(failure) }
    }}/>}
  </section>
}

export function CardDetailsPage() {
  return <CardFlow>{flow => {
    const t = flow.m.text
    return <Page title={t('Card details', 'Реквізити картки')} back={backToCards(t)} subtitle={`${t('Virtual card ending in', 'Віртуальна картка, що закінчується на')} ${lastDigits(flow.card.maskedNumber)}. ${t('Your password is required to reveal details.', 'Для показу реквізитів потрібен пароль.')}`}>
      <DetailsPanel key={flow.card.id} flow={flow}/>
    </Page>
  }}</CardFlow>
}
