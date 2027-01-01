import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { sessionUser, type User } from './auth.ts'
import { db } from './db.ts'

export const COOKIE = 'session'

export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value
  return token ? sessionUser(db(), token) : null
}

export async function requireUser() {
  return (await currentUser()) ?? redirect('/login')
}

export async function requestInfo() {
  const h = await headers()
  return { ip: h.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown', host: h.get('host') ?? '' }
}
