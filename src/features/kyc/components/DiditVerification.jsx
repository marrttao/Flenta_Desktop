import { useWorkspaceText } from '../../workspace/model/useWorkspaceText'
import { useEffect, useRef, useState } from 'react'

export function DiditVerification({ session, refresh }) {
  const { text: t } = useWorkspaceText()
  const [error, setError] = useState(false)
  const [qr, setQr] = useState(null)
  const phone = useRef(null)

  useEffect(() => {
    let active = true
    let sdk = null
    let closing = false
    const cameraFallback = () => {
      if (!active) return
      setError(true)
      if (!closing) { closing = true; sdk?.close() }
      requestAnimationFrame(() => { if (active) phone.current?.scrollIntoView({ block: 'center' }) })
    }
    import('@didit-protocol/sdk-web').then(({ DiditSdk }) => {
      if (!active) return
      sdk = DiditSdk.shared
      sdk.onComplete = (result) => {
        if (!active) return
        if (result.type === 'failed') cameraFallback()
        // SDK completion is only a request to refresh; the backend decides access.
        void refresh(true).catch(() => {})
      }
      sdk.onEvent = (event) => { if (event.type === 'didit:error') cameraFallback() }
      void sdk.startVerification({ url: session.url, configuration: {
        loggingEnabled: false, showCloseButton: true, showExitConfirmation: true, closeModalOnComplete: true,
      } }).catch(cameraFallback)
    }).catch(cameraFallback)
    import('qrcode').then(({ default: QRCode }) => QRCode.toDataURL(session.url, { errorCorrectionLevel: 'M', width: 220, margin: 2 }))
      .then((value) => { if (active) setQr(value) }).catch(() => {})
    return () => {
      active = false
      if (sdk) { sdk.onComplete = undefined; sdk.onEvent = undefined; sdk.destroy() }
    }
  }, [session.url, refresh])

  return <section aria-label={t("Didit verification", "Перевірка Didit")}>
    {error && <p role="alert">{t("Could not continue on this device. Use the QR code below to continue on your phone.", "Не вдалося продовжити перевірку на цьому пристрої. Можна продовжити на телефоні за QR нижче.")}</p>}
    <p>{t("Take a photo of your document and complete the face check using your webcam.", "У формі Didit сфотографуй документ і пройди перевірку обличчя вебкамерою.")}</p>
    <p><a href={session.url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{t("Open verification in a separate tab", "Відкрити перевірку в окремій вкладці")}</a></p>
    <details ref={phone} open={Boolean(error)}><summary>{t("Continue on your phone with a QR code", "Продовжити на телефоні через QR")}</summary>
      <p>{t("Scan the QR code with your phone camera to continue this verification without registering again.", "Відскануй QR камерою телефона. Відкриється та сама перевірка без повторної реєстрації у Flenta.")}</p>
      {qr ? <img src={qr} width="220" height="220" alt={t("QR code to continue Didit verification on your phone", "QR для продовження перевірки Didit на телефоні")} /> : <p>{t("Preparing QR code…", "Готуємо QR…")}</p>}
      <p>{t("Leave this page open. The status will update after verification.", "Залиш цю сторінку відкритою — статус оновиться після завершення перевірки.")}</p>
    </details>
  </section>
}
