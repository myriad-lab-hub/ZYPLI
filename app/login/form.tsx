'use client'

import { useActionState } from 'react'
import { login } from './actions'

export default function LoginForm() {
  const [state, action, pending] = useActionState(login, { error: '', username: '' })

  return (
    <form className="card" action={action}>
      <label>
        Username
        <input
          name="username" defaultValue={state.username} autoComplete="username"
          autoCapitalize="none" autoCorrect="off" spellCheck={false} required
        />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" enterKeyHint="go" required />
      </label>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="primary" disabled={pending}>Sign in</button>
    </form>
  )
}
