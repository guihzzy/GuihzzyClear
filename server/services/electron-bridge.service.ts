/**
 * Bridge entre o processo Electron e o servidor Express.
 * O Electron registra funções aqui; o servidor as consome.
 */

type KaosSessionFn = (token: string) => Promise<string>

let _getKaosSessionCookies: KaosSessionFn | null = null

export function registerKaosSessionFn(fn: KaosSessionFn): void {
  _getKaosSessionCookies = fn
}

export async function getKaosSessionCookies(token: string): Promise<string> {
  if (!_getKaosSessionCookies) return ''
  return _getKaosSessionCookies(token)
}
