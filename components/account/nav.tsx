'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

export function Tabs({ tabs }: { tabs: { href: string; label: string }[] }) {
  const path = usePathname()
  return (
    <nav className="tabs">
      {tabs.map((tab) => (
        <Link key={tab.href} href={tab.href} aria-current={path === tab.href ? 'page' : undefined}>{tab.label}</Link>
      ))}
    </nav>
  )
}

export function BranchPicker({ shops, current }: { shops: { id: string; name: string; area: string }[]; current: string }) {
  const router = useRouter()
  const path = usePathname()
  return (
    <label className="picker">Branch
      <select value={current} onChange={(event) => router.push(path.replace(current, event.target.value))}>
        {shops.map((shop) => <option key={shop.id} value={shop.id}>{shop.name}, {shop.area}</option>)}
      </select>
    </label>
  )
}
