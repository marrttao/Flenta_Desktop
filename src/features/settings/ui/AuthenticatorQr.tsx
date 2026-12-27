import { useEffect, useState } from 'react'
import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { authenticatorUri, groupedSecret } from '../model/authenticator.js'

/** The QR is drawn on this device: the secret is never sent to an image service. */
export function AuthenticatorQr({ secret, account }: { secret: string; account: string }) {
  const { text: t } = useWorkspaceText()
  const [image, setImage] = useState('')
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let active = true
    setImage(''); setFailed(false)
    import('qrcode').then(({ default: QRCode }) => QRCode.toDataURL(authenticatorUri(secret, account), { errorCorrectionLevel: 'M', width: 240, margin: 4 }))
      .then(value => { if (active) setImage(value) }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [secret, account])
  return <>
    <p>{t('In Google Authenticator tap “+”, choose “Scan a QR code” and point the camera here. Then enter the code it shows below.', 'У Google Authenticator натисни «+», обери «Сканувати QR-код» і наведи камеру сюди. Потім введи нижче код, який з’явиться.')}</p>
    {!failed && <div style={{ display: 'grid', placeItems: 'center', minHeight: 240, margin: '20px 0' }}>
      {image ? <img src={image} width={240} height={240} style={{ borderRadius: 12 }} alt={t('QR code for your authenticator app', 'QR-код для застосунку автентифікатора')}/> : <span role="status">{t('Preparing QR code…', 'Готуємо QR-код…')}</span>}
    </div>}
    <details open={failed}><summary style={{ cursor: 'pointer' }}>{t('Can’t scan? Enter the key manually', 'Не вдається відсканувати? Введи ключ вручну')}</summary>
      <p><code style={{ fontSize: 15, overflowWrap: 'anywhere' }}>{groupedSecret(secret)}</code></p>
      <p>{t('Choose the “Time based” key type. The key has no digits 0, 1, 8 or 9.', 'Обери тип ключа «За часом». У ключі немає цифр 0, 1, 8 та 9.')}</p></details>
    <p>{t('Keep the QR code and key private. If you close this window, remove the entry from the app and start again with a new code.', 'Нікому не показуй QR-код і ключ. Якщо закриєш це вікно, видали запис із застосунку й почни знову з новим кодом.')}</p>
  </>
}
