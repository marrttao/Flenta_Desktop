// Outside React the provider keeps the document language in sync with the user's choice.
export function localText(en, uk) {
  return globalThis.document?.documentElement?.lang === 'uk' ? uk : en
}
