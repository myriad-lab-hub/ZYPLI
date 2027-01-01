'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { SESSION_SECONDS, signIn } from '@/lib/auth'
import { db } from '@/lib/db'
import { COOKIE, requestInfo } from '@/lib/session'
import { UserError } from '@/lib/validate'

export type State = { error: string; username: string }

export async function login(_: State, form: FormData): Promise<State> {
  const username = String(form.get('username') ?? '')
  let token: string
  try {
    token = await signIn(db(), username, String(form.get('password') ?? ''), (await requestInfo()).ip)
  } catch (error) {
    if (error instanceof UserError) return { error: error.message, username }
    console.error(error)
    return { error: 'Something went wrong. Please try again.', username }
  }
  ;(await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: SESSION_SECONDS,
  })
  redirect('/')
}
