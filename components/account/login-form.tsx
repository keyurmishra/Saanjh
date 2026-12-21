'use client'

import { startTransition, useActionState, useState } from 'react'
import { checkCode, sendCode } from '@/lib/actions'

export function LoginForm({ door, next = '' }: { door: 'customer' | 'shop' | 'admin'; next?: string }) {
  const [sent, send, sending] = useActionState(sendCode, {})
  const [checked, check, checking] = useActionState(checkCode, {})
  const [editing, setEditing] = useState(false)
  const phone = editing ? undefined : sent.phone

  if (!phone) {
    return (
      <form className="stack" action={send} onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        startTransition(() => { setEditing(false); send(form) })
      }}>
        <label>Mobile number
          <span className="phone"><i>+91</i><input name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" required autoFocus defaultValue={sent.phone?.slice(2)} /></span>
        </label>
        <button className="btn" disabled={sending}>{sending ? 'Sending' : 'Send code'}</button>
        <p className="msg bad" role="status">{sent.error ?? ''}</p>
      </form>
    )
  }
  return (
    <form className="stack" action={check} onSubmit={(event) => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      startTransition(() => check(form))
    }}>
      <input type="hidden" name="phone" value={phone} />
      <input type="hidden" name="door" value={door} />
      <input type="hidden" name="next" value={next} />
      <label>Code sent to +91 {phone.slice(2)}
        <input name="code" className="code-input" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required autoFocus />
      </label>
      <button className="btn" disabled={checking}>{checking ? 'Checking' : 'Log in'}</button>
      <button type="button" className="link" onClick={() => setEditing(true)}>Use another number</button>
      <p className="msg bad" role="status">{checked.error ?? ''}</p>
    </form>
  )
}
