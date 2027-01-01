import { redirect } from 'next/navigation'
import { currentUser } from '@/lib/session'
import LoginForm from './form'

export default async function Login() {
  if (await currentUser()) redirect('/')
  return (
    <main className="narrow">
      <h1>Sign in</h1>
      <p className="lead">This is a private link shortener. Ask its owner for an account.</p>
      <LoginForm />
    </main>
  )
}
