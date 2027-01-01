'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { cookies, headers } from 'next/headers'
import { db } from '@/lib/db'
import * as links from '@/lib/links'
import { UserError } from '@/lib/validate'

export type Result = { ok: true; code: string } | { ok: false; error: string }

async function visitor() {
  const jar = await cookies()
  let owner = jar.get('owner')?.value
  if (!owner) {
    owner = randomUUID()
    jar.set('owner', owner, {
      httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 24 * 400,
    })
  }
  const h = await headers()
  const ip = h.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
  return { owner, ip, host: h.get('host') ?? '' }
}

async function run(work: () => Promise<string>): Promise<Result> {
  try {
    const code = await work()
    revalidatePath('/')
    return { ok: true, code }
  } catch (error) {
    if (error instanceof UserError) return { ok: false, error: error.message }
    console.error(error)
    return { ok: false, error: 'Something went wrong. Please try again.' }
  }
}

export async function create(input: { url: string; alias: string }) {
  return run(async () => {
    const { owner, ip, host } = await visitor()
    return links.createLink(db(), owner, ip, input, host)
  })
}

export async function update(code: string, input: { url: string; alias: string }) {
  return run(async () => {
    const { owner, ip, host } = await visitor()
    return links.updateLink(db(), owner, ip, code, input, host)
  })
}

export async function remove(code: string) {
  return run(async () => {
    const { owner } = await visitor()
    await links.deleteLink(db(), owner, code)
    return code
  })
}
