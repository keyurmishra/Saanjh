import Link from 'next/link'
import type { ReactNode } from 'react'

// A plain page for "not found" and errors. It must not need the database or a login.
export function MessagePage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <header className="top"><Link href="/" className="word">saanjh<i>.</i></Link></header>
      <main className="narrow">
        <section>
          <h1>{title}</h1>
          {children}
        </section>
      </main>
    </>
  )
}
