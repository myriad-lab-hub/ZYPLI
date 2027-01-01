import { db } from '@/lib/db'
import { listLinks } from '@/lib/links'
import { requestInfo, requireUser } from '@/lib/session'
import { logout } from './actions'
import Shortener from './shortener'

export default async function Home() {
  const user = await requireUser()
  const links = await listLinks(db(), String(user.id))
  const { host } = await requestInfo()

  return (
    <main>
      <form className="account" action={logout}>
        <span>Signed in as <strong>{user.username}</strong></span>
        <button>Sign out</button>
      </form>
      <h1>Make your links shorter and smarter.</h1>
      <p className="lead">Turn long URLs into short, memorable links that are easy to share and manage.</p>
      <Shortener links={links} host={host} />
    </main>
  )
}
