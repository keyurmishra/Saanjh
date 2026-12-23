import Link from 'next/link'
import { clock, percentOff, pickupWindow, rupees } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

type Row = {
  id: string; title: string; description: string; veg: boolean; photo: string | null; menu_value: number; price: number
  qty_left: number; pickup_from: string; pickup_till: string; shops: { name: string; area: string }
}

// Food on sale right now, soonest to end first.
export async function Listings({ limit = 60 }: { limit?: number }) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('listings')
    .select('id, title, description, veg, photo, menu_value, price, qty_left, pickup_from, pickup_till, shops!inner(name, area)')
    .eq('shops.status', 'approved').eq('paused', false).gt('qty_left', 0).gt('pickup_till', new Date().toISOString())
    .order('pickup_till').limit(limit).overrideTypes<Row[], { merge: false }>()
  if (error) throw new Error(error.message)
  if (!data.length) return <p className="note">Nothing is listed right now. Most shops add food in the evening.</p>

  return (
    <div className="cards">
      {data.map((item) => (
        <article className="food" key={item.id}>
          <Link className="pic" href={`/tonight/${item.id}`} tabIndex={-1} aria-hidden="true">
            {item.photo ? <img src={`/images/food/${item.photo}.jpg`} alt="" loading="lazy" /> : <span>{item.title}</span>}
            <b className="tag">{percentOff(item.menu_value, item.price)}% off</b>
          </Link>
          <h3>{item.title}</h3>
          <p className="muted">{item.shops.name}, {item.shops.area}</p>
          {item.description && <p>{item.description}</p>}
          <p>{item.veg ? 'Veg' : 'Non-veg'} · {item.qty_left} left · Pickup {new Date(item.pickup_from) > new Date() ? pickupWindow(item.pickup_from, item.pickup_till) : `till ${clock(item.pickup_till)}`}</p>
          <div className="row">
            <span><span className="price">{rupees(item.price)}</span> <s>{rupees(item.menu_value)}</s></span>
            <Link className="btn" href={`/tonight/${item.id}`} aria-label={`Reserve ${item.title} from ${item.shops.name}`}>Reserve</Link>
          </div>
        </article>
      ))}
    </div>
  )
}
