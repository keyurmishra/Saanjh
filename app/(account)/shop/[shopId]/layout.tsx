import { Header } from '@/components/account/header'
import { BranchPicker, Tabs } from '@/components/account/nav'
import { requireShop } from '@/lib/access'

export const metadata = { title: 'My shop | Saanjh' }

export default async function ShopLayout({ children, params }: { children: React.ReactNode; params: Promise<{ shopId: string }> }) {
  const { shopId } = await params
  const { access, shop } = await requireShop(shopId)
  const base = `/shop/${shop.id}`
  return (
    <>
      <Header area={shop.role === 'owner' ? 'Shop owner' : 'Shop staff'} />
      <main>
        <section>
          <div className="row">
            <h1>{shop.name}</h1>
            {access.shops.length > 1 && <BranchPicker shops={access.shops} current={shop.id} />}
          </div>
          <p className="muted">{shop.area}</p>
          {shop.status === 'pending' && <p className="note">Your shop is waiting for approval.{shop.role === 'owner' && ' Add your PAN and bank details under Money, so the Saanjh team can check them.'}</p>}
          {shop.status === 'suspended' && <p className="note">This shop is suspended and hidden from customers. You can still complete waiting pickups. Please contact the Saanjh team.</p>}
          <Tabs tabs={[
            { href: base, label: 'Tonight' },
            ...(shop.role === 'owner' ? [
              { href: `${base}/prices`, label: 'Bags and prices' },
              { href: `${base}/team`, label: 'Team' },
              { href: `${base}/money`, label: 'Money' },
            ] : []),
          ]} />
        </section>
        {children}
      </main>
    </>
  )
}
