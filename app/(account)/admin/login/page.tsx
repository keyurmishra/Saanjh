import { Header } from '@/components/account/header'
import { LoginForm } from '@/components/account/login-form'
import { getAccess } from '@/lib/access'
import { showPhone } from '@/lib/format'

export const metadata = { title: 'Team login | Saanjh', robots: { index: false } }

export default async function AdminLoginPage() {
  const access = await getAccess()
  return (
    <>
      <Header area="Saanjh team" />
      <main className="narrow">
        <section>
          <h1>Team login</h1>
          {access && !access.admin_role && <p className="note">{showPhone(access.phone)} does not have access here.</p>}
          <LoginForm door="admin" />
        </section>
      </main>
    </>
  )
}
