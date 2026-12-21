import Link from 'next/link'
import { Header } from '@/components/account/header'
import { LoginForm } from '@/components/account/login-form'

export const metadata = { title: 'Log in | Saanjh' }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  return (
    <>
      <Header />
      <main className="narrow">
        <section>
          <h1>Log in</h1>
          <p className="muted">Reserve tonight&apos;s food and see your pickup codes.</p>
          <LoginForm door="customer" next={typeof next === 'string' ? next : ''} />
        </section>
        <p className="muted">Selling on Saanjh? <Link className="link" href="/shop/login">Shop login</Link></p>
      </main>
    </>
  )
}
