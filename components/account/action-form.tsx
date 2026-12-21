'use client'

import { startTransition, useActionState, useEffect, useRef, type ReactNode } from 'react'
import type { FormState } from '@/lib/actions'

type Props = {
  action: (state: FormState, form: FormData) => Promise<FormState>
  submit: string
  children?: ReactNode
  hidden?: Record<string, string>
  className?: string
  quiet?: boolean
  clearOnDone?: boolean
}

export function ActionForm({ action, submit, children, hidden = {}, className = '', quiet, clearOnDone }: Props) {
  const [state, dispatch, busy] = useActionState(action, {})
  const ref = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (state.ok && clearOnDone) ref.current?.reset()
  }, [state, clearOnDone])

  return (
    <form
      ref={ref}
      action={dispatch}
      className={className}
      // React clears a form after its action. Submitting by hand keeps what was typed if there is an error.
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        startTransition(() => dispatch(form))
      }}
    >
      {Object.entries(hidden).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
      {children}
      <button className={quiet ? 'btn quiet' : 'btn'} disabled={busy}>{busy ? 'Please wait' : submit}</button>
      <p className={state.error ? 'msg bad' : 'msg'} role="status">{state.error ?? state.ok ?? ''}</p>
    </form>
  )
}
