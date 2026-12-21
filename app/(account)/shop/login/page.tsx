import { Header } from '@/components/account/header'
import { LoginForm } from '@/components/account/login-form'
import { getAccess } from '@/lib/access'
import { showPhone } from '@/lib/format'

export const metadata = { title: 'Shop login | Saanjh' }

export default async function ShopLoginPage() {
  const access = await getAccess()
  return (
    <>
      <Header area="Shops" />
      <main className="narrow">
        <section>
          <h1>Shop login</h1>
          {access && !access.shops.length && (
            <p className="note">{showPhone(access.phone)} is not on any shop&apos;s team. Ask the shop owner to add this number, or log in with another one.</p>
          )}
          <p className="muted">For owners and staff. Use the number your shop is registered with.</p>
          <LoginForm door="shop" />
        </section>
      </main>
    </>
  )
}
