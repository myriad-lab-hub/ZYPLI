import { cookies, headers } from 'next/headers'
import { db } from '@/lib/db'
import { listLinks } from '@/lib/links'
import Shortener from './shortener'

export default async function Home() {
  const owner = (await cookies()).get('owner')?.value
  const links = owner ? await listLinks(db(), owner) : []
  const host = (await headers()).get('host') ?? ''

  return (
    <main>
      <h1>Make your links shorter and smarter.</h1>
      <p className="lead">Turn long URLs into short, memorable links that are easy to share and manage.</p>
      <Shortener links={links} host={host} />
    </main>
  )
}
