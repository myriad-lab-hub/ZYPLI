const RESERVED = new Set(['api', 'about', 'admin', 'contact', 'dashboard', 'faq', 'links', 'login', 'logout', 'privacy', 'terms'])

/** Returns the normalised URL, or throws a message safe to show the user. */
export function cleanUrl(input: string, ownHost: string): string {
  let text = input.trim()
  if (!text) throw new UserError('Paste a URL first.')
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) text = `https://${text}`

  let url: URL
  try {
    url = new URL(text)
  } catch {
    throw new UserError('That does not look like a web address.')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new UserError('Only http and https links work.')
  if (url.username || url.password) throw new UserError('Links with a username or password are not allowed.')
  if (!url.hostname.includes('.')) throw new UserError('That does not look like a web address.')
  if (url.host.toLowerCase() === ownHost.toLowerCase()) throw new UserError('That is already a ZYPLI link.')
  if (url.href.length > 2048) throw new UserError('That URL is too long.')
  return url.href
}

export function cleanAlias(input: string): string {
  const alias = input.trim().toLowerCase()
  if (!/^[a-z0-9_-]{3,32}$/.test(alias)) throw new UserError('Alias must be 3–32 letters, numbers, - or _.')
  if (RESERVED.has(alias)) throw new UserError('That alias is reserved.')
  return alias
}

export class UserError extends Error {}
