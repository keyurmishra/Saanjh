import { ActionForm } from '@/components/account/action-form'
import { Refresher } from '@/components/account/refresher'
import { requireShop } from '@/lib/access'
import { changeListing, markNotCollected, markPickedUp, postListing } from '@/lib/actions'
import { clock, day, pickupWindow, rupees, STATUS_LABEL } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export default async function ShopTonight({ params }: { params: Promise<{ shopId: string }> }) {
  const { shop } = await requireShop((await params).shopId)
  const supabase = await createClient()
  const now = new Date()
  const [bags, listings, waiting, recent] = await Promise.all([
    supabase.from('bag_types').select('id, title, price').eq('shop_id', shop.id).eq('active', true).order('created_at'),
    supabase.from('listings').select('id, title, price, qty_total, qty_left, pickup_from, pickup_till, paused')
      .eq('shop_id', shop.id).gt('pickup_till', now.toISOString()).order('pickup_till'),
    supabase.from('orders').select('id, title, qty, total, customer_first_name, pickup_till')
      .eq('shop_id', shop.id).eq('status', 'reserved').order('pickup_till'),
    supabase.from('orders').select('id, title, qty, total, customer_first_name, status, closed_at')
      .eq('shop_id', shop.id).neq('status', 'reserved').order('closed_at', { ascending: false }).limit(10),
  ])
  const failed = [bags, listings, waiting, recent].find((r) => r.error)
  if (failed) throw new Error(failed.error!.message)

  return (
    <>
      <Refresher />
      <section>
        <h2>Waiting for pickup</h2>
        {waiting.data!.length === 0 && <p className="muted">No orders are waiting.</p>}
        <div className="cards">
          {waiting.data!.map((order) => (
            <article className="panel" key={order.id}>
              <h3>{order.customer_first_name}</h3>
              <p>{order.title}{order.qty > 1 && ` × ${order.qty}`}. Collect <b>{rupees(order.total)}</b></p>
              <p className="muted">By {clock(order.pickup_till)}</p>
              <ActionForm action={markPickedUp} submit="Hand over" hidden={{ order: order.id }} className="line">
                <label>Customer&apos;s code<input name="code" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} title="4 digits" autoComplete="off" required /></label>
              </ActionForm>
              {new Date(order.pickup_till) < now && (
                <ActionForm action={markNotCollected} submit="Not collected" quiet hidden={{ order: order.id }} className="line" />
              )}
            </article>
          ))}
        </div>
      </section>

      {shop.status === 'approved' && (
        <section>
          <h2>List food</h2>
          {bags.data!.length === 0 ? (
            <p className="note">{shop.role === 'owner' ? 'First add a bag and its price under Bags and prices.' : 'Ask the owner to add a bag and its price first.'}</p>
          ) : (
            <ActionForm action={postListing} submit="List it" className="fields">
              <label>Bag
                <select name="bag" required>
                  {bags.data!.map((bag) => <option key={bag.id} value={bag.id}>{bag.title}, {rupees(bag.price)}</option>)}
                </select>
              </label>
              <label>How many<input name="qty" type="number" inputMode="numeric" min={1} max={50} defaultValue={3} required /></label>
              <label>Pickup from (empty for now)<input name="from" type="time" /></label>
              <label>Pickup till<input name="till" type="time" required /></label>
              <label className="check wide"><input name="safe" type="checkbox" required />This food is fresh and safe to eat.</label>
            </ActionForm>
          )}
        </section>
      )}

      <section>
        <h2>On sale now</h2>
        {listings.data!.length === 0 && <p className="muted">Nothing is on sale.</p>}
        <div className="cards">
          {listings.data!.map((item) => (
            <article className="panel" key={item.id}>
              <h3>{item.title}</h3>
              <p>{item.qty_left} of {item.qty_total} left at {rupees(item.price)}</p>
              <p className="muted">Pickup {pickupWindow(item.pickup_from, item.pickup_till)}{item.paused && ', paused'}</p>
              <ActionForm action={changeListing} submit="Update" quiet hidden={{ listing: item.id }} className="line">
                <label>Bags left<input key={item.qty_left} name="qty_left" type="number" min={0} max={item.qty_total} defaultValue={item.qty_left} required /></label>
              </ActionForm>
              <ActionForm action={changeListing} submit={item.paused ? 'Put back on sale' : 'Pause'} quiet className="line"
                hidden={{ listing: item.id, paused: String(!item.paused) }} />
            </article>
          ))}
        </div>
      </section>

      {recent.data!.length > 0 && (
        <section>
          <h2>Recent orders</h2>
          <div className="scroll"><table>
            <thead><tr><th>Customer</th><th>Bag</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>{recent.data!.map((order) => (
              <tr key={order.id}>
                <td>{order.customer_first_name}</td><td>{order.title}{order.qty > 1 && ` × ${order.qty}`}</td>
                <td>{rupees(order.total)}</td><td>{STATUS_LABEL[order.status]}</td><td>{day(order.closed_at)}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </section>
      )}
    </>
  )
}
