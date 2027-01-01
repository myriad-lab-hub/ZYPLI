'use client'

import { AlertDialog } from '@base-ui/react/alert-dialog'
import { useState, useTransition, type FormEvent } from 'react'
import { toast } from 'sonner'
import type { Link } from '@/lib/links'
import { create, remove, update, type Result } from './actions'

const fields = (form: HTMLFormElement) => {
  const data = new FormData(form)
  return { url: String(data.get('url')), alias: String(data.get('alias')) }
}

export default function Shortener({ links, host }: { links: Link[]; host: string }) {
  const [pending, start] = useTransition()
  const [editing, setEditing] = useState<string | null>(null)
  const [fresh, setFresh] = useState<string | null>(null)

  function act(work: () => Promise<Result>, done: (code: string) => void) {
    start(async () => {
      const result = await work().catch((): Result => ({ ok: false, error: 'No connection. Please try again.' }))
      if (result.ok) done(result.code)
      else toast.error(result.error)
    })
  }

  function shorten(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    act(() => create(fields(form)), (code) => {
      form.reset()
      setFresh(code)
      toast.success('Short link created')
    })
  }

  function save(event: FormEvent<HTMLFormElement>, code: string) {
    event.preventDefault()
    const input = fields(event.currentTarget)
    act(() => update(code, input), () => {
      setEditing(null)
      toast.success('Saved')
    })
  }

  async function copy(code: string) {
    try {
      await navigator.clipboard.writeText(`${location.origin}/${code}`)
      toast.success('Copied')
    } catch {
      toast.error('Could not copy. Select the link and copy it.')
    }
  }

  return (
    <>
      <form className="card" onSubmit={shorten}>
        <label>
          Long URL
          <input name="url" inputMode="url" autoComplete="off" placeholder="Paste your long URL here..." required />
        </label>
        <label>
          <span>Custom alias <span className="hint">(optional)</span></span>
          <input name="alias" autoComplete="off" autoCapitalize="none" placeholder="my-link" maxLength={32} />
        </label>
        <button className="primary" disabled={pending}>Shorten URL</button>
      </form>

      <h2>Your links</h2>
      <p className="hint">Saved to this browser. Clearing cookies removes your access to edit them.</p>
      {links.length === 0 && <p className="empty">No links yet. Shorten your first one above.</p>}
      <ul>
        {links.map(({ code, url }) => (
          <li key={code} className={code === fresh ? 'card fresh' : 'card'}>
            {editing === code ? (
              <form onSubmit={(event) => save(event, code)}>
                <label>
                  Destination
                  <input name="url" defaultValue={url} inputMode="url" required autoFocus />
                </label>
                <label>
                  <span>Alias <span className="hint">(changing it breaks the old short link)</span></span>
                  <input name="alias" defaultValue={code} autoCapitalize="none" maxLength={32} required />
                </label>
                <div className="actions">
                  <button className="primary" disabled={pending}>Save</button>
                  <button type="button" onClick={() => setEditing(null)}>Cancel</button>
                </div>
              </form>
            ) : (
              <>
                <a className="short" href={`/${code}`} target="_blank" rel="noreferrer">{host}/{code}</a>
                <p className="long">{url}</p>
                <div className="actions">
                  <button type="button" onClick={() => copy(code)}>Copy</button>
                  <button type="button" onClick={() => setEditing(code)}>Edit</button>
                  <DeleteButton
                    name={`${host}/${code}`}
                    disabled={pending}
                    onConfirm={() => act(() => remove(code), () => toast.success('Deleted'))}
                  />
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}

function DeleteButton({ name, disabled, onConfirm }: { name: string; disabled: boolean; onConfirm: () => void }) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger className="danger" disabled={disabled}>Delete</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="backdrop" />
        <AlertDialog.Popup className="dialog">
          <AlertDialog.Title>Delete this link?</AlertDialog.Title>
          <AlertDialog.Description>{name} will stop working. This cannot be undone.</AlertDialog.Description>
          <div className="actions">
            <AlertDialog.Close>Cancel</AlertDialog.Close>
            <AlertDialog.Close className="danger" onClick={onConfirm}>Delete</AlertDialog.Close>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
