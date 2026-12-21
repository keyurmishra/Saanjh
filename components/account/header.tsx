import Link from 'next/link'
import { signOut } from '@/lib/actions'
import { getAccess } from '@/lib/access'

export async function Header({ area }: { area?: string }) {
  const access = await getAccess()
  return (
    <header className="top">
      <Link href="/" className="word">saanjh<i>.</i></Link>
      {area && <span className="area">{area}</span>}
      <div className="grow" />
      {access ? (
        <>
          <Link href="/tonight">Tonight</Link>
          <Link href="/orders">My bags</Link>
          {access.shops.length > 0 && <Link href="/shop">My shop</Link>}
          {access.admin_role && <Link href="/admin">Admin</Link>}
          <form action={signOut}><button className="link">Log out</button></form>
        </>
      ) : (
        <>
          <Link href="/tonight">Tonight</Link>
          <Link href="/login">Log in</Link>
        </>
      )}
    </header>
  )
}
