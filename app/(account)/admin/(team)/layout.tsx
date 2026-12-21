import { Header } from '@/components/account/header'
import { Tabs } from '@/components/account/nav'
import { requireAdmin } from '@/lib/access'
import { ROLE_LABEL } from '@/lib/format'

export const metadata = { title: 'Admin | Saanjh', robots: { index: false } }

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { role } = await requireAdmin()
  return (
    <>
      <Header area={ROLE_LABEL[role]} />
      <main>
        <Tabs tabs={[
          { href: '/admin', label: 'Shops' },
          { href: '/admin/orders', label: 'Orders and complaints' },
          ...(role === 'super_admin' ? [{ href: '/admin/people', label: 'Team and log' }] : []),
        ]} />
        {children}
      </main>
    </>
  )
}
