import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ActionForm } from '@/components/account/action-form'
import { Header } from '@/components/account/header'
import { getAccess } from '@/lib/access'
import { reserve } from '@/lib/actions'
import { pickupWindow, rupees } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

type Row = {
  id: string; title: string; description: string; veg: boolean; photo: string | null; menu_value: number; price: number
  qty_left: number; paused: boolean; pickup_from: string; pickup_till: string; shops: { name: string; address: string }
}

export default async function ReservePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const [{ data: item }, access] = await Promise.all([
    supabase.from('listings')
      .select('id, title, description, veg, photo, menu_value, price, qty_left, paused, pickup_from, pickup_till, shops!inner(name, address)')
      .eq('id', id).maybeSingle().overrideTypes<Row, { merge: false }>(),
    getAccess(),
  ])
  if (!item) notFound()
  // Shop staff and admins can also open food that is paused or over.
  const ended = item.paused || new Date(item.pickup_till) <= new Date()
  return (
    <>
      <Header />
      <main className="narrow">
        <section>
          {item.photo && <div className="pic"><img src={`/images/food/${item.photo}.jpg`} alt="" /></div>}
          <h1>{item.title}</h1>
          <p className="muted">{item.shops.name}, {item.shops.address}</p>
          {item.description && <p>{item.description}</p>}
          <p>{item.veg ? 'Veg' : 'Non-veg'} · {item.qty_left} left · Pickup {pickupWindow(item.pickup_from, item.pickup_till)}</p>
          <p><span className="price">{rupees(item.price)}</span> each, <s>{rupees(item.menu_value)}</s></p>
        </section>
        {ended ? <p className="note">This is not on sale right now.</p> : item.qty_left === 0 ? <p className="note">This just sold out.</p> : access ? (
          <ActionForm action={reserve} submit="Reserve" hidden={{ listing: item.id }} className="stack">
            <label>Your name<input name="name" autoComplete="name" required maxLength={80} defaultValue={access.name ?? ''} /></label>
            <label>How many<input name="qty" type="number" inputMode="numeric" min={1} max={item.qty_left} defaultValue={1} required /></label>
            <p className="muted">You pay at the shop. The shop sees your first name and pickup code, not your phone number.</p>
          </ActionForm>
        ) : (
          <Link className="btn" href={`/login?next=/tonight/${item.id}`}>Log in to reserve</Link>
        )}
      </main>
    </>
  )
}
