export const rendererOrigin = 'http://127.0.0.1:5191'
export const verificationOrigin = 'https://verify.didit.me'

export function trusted(url, expected = rendererOrigin) {
  const target = URL.parse(url)
  return target?.origin === expected && !target.username && !target.password &&
    (target.protocol === 'http:' || target.protocol === 'https:')
}

export function backendOrigin(value = 'http://127.0.0.1:5080') {
  const url = URL.parse(value)
  const local = url?.protocol === 'http:' && url.hostname === '127.0.0.1'
  if (!url || (!local && url.protocol !== 'https:') || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash || url.origin === rendererOrigin) {
    throw new Error('FLENTA_DESKTOP_API must be an HTTPS origin or an HTTP origin on 127.0.0.1.')
  }
  return url.origin
}

export function navigate(contents, event, direction) {
  if (!contents || contents.isDestroyed() || event.sender !== contents ||
      !event.senderFrame || event.senderFrame !== contents.mainFrame ||
      !trusted(event.senderFrame.url)) return false
  const history = contents.navigationHistory
  if (direction === 'back' && history.canGoBack()) history.goBack()
  else if (direction === 'forward' && history.canGoForward()) history.goForward()
  else return false
  return true
}
