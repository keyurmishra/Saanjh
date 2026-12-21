import Link from 'next/link'
import { Header } from '@/components/account/header'
import { clock, percentOff, rupees } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export const metadata = { title: "Tonight's food | Saanjh" }

type Row = {
  id: string; title: string; description: string; veg: boolean; menu_value: number; price: number
  qty_left: number; pickup_from: string; pickup_till: string; shops: { name: string; area: string }
}

export default async function TonightPage() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('listings')
    .select('id, title, description, veg, menu_value, price, qty_left, pickup_from, pickup_till, shops!inner(name, area)')
    .eq('shops.status', 'approved').eq('paused', false).gt('qty_left', 0).gt('pickup_till', new Date().toISOString())
    .order('pickup_till').limit(60).overrideTypes<Row[], { merge: false }>()
  if (error) throw new Error(error.message)

  return (
    <>
      <Header />
      <main>
        <section>
          <h1>Tonight&apos;s food</h1>
          <p className="muted">Reserve here, pay at the shop when you collect.</p>
        </section>
        {data.length === 0 && <p className="note">Nothing is listed right now. Most shops add food in the evening.</p>}
        <div className="cards">
          {data.map((item) => (
            <article className="panel" key={item.id}>
              <h3>{item.title}</h3>
              <p className="muted">{item.shops.name}, {item.shops.area}</p>
              {item.description && <p>{item.description}</p>}
              <p>{item.veg ? 'Veg' : 'Non-veg'} · {item.qty_left} left · Pickup {clock(item.pickup_from)} to {clock(item.pickup_till)}</p>
              <div className="row">
                <span><span className="price">{rupees(item.price)}</span> <s>{rupees(item.menu_value)}</s> {percentOff(item.menu_value, item.price)}% off</span>
                <Link className="btn" href={`/tonight/${item.id}`}>Reserve</Link>
              </div>
            </article>
          ))}
        </div>
      </main>
    </>
  )
}
