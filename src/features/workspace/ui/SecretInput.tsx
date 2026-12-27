import { useState, type InputHTMLAttributes } from 'react'
import { useWorkspaceText } from '../model/useWorkspaceText'
import { Icon } from './Icon'
import { FlowIcon } from './FlowIcon'
import styles from './SecretInput.module.css'

/** Password input with the show/hide button from the design. */
export function SecretInput({ label, id, ...input }: InputHTMLAttributes<HTMLInputElement> & { label: string; id: string }) {
  const { text: t } = useWorkspaceText()
  const [visible, setVisible] = useState(false)
  return <div className={styles.field}><label htmlFor={id}>{label}</label>
    <span className={styles.surface}><input id={id} {...input} type={visible ? 'text' : 'password'}/>
      <button type="button" aria-label={visible ? t('Hide password', 'Приховати пароль') : t('Show password', 'Показати пароль')} aria-pressed={visible} onClick={() => setVisible(value => !value)}>{visible ? <Icon name="eye" size={20}/> : <FlowIcon name="eye-off"/>}</button></span>
  </div>
}
