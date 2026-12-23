import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ActionForm } from '@/components/account/action-form'
import { Header } from '@/components/account/header'
import { Refresher } from '@/components/account/refresher'
import { getAccess } from '@/lib/access'
import { cancelMyOrder, raiseComplaint } from '@/lib/actions'
import { clock, day, rupees, STATUS_LABEL } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export const metadata = { title: 'My bags | Saanjh' }

export default async function OrdersPage() {
  const access = await getAccess()
  if (!access) redirect('/login?next=/orders')
  const supabase = await createClient()
  const { data: claims } = await supabase.auth.getClaims()
  // A shop owner can also read their shop's orders, so ask for this person's own ones only.
  const { data: orders, error } = await supabase.from('orders')
    .select('id, title, shop_name, qty, total, status, cancelled_by, pickup_code, pickup_from, pickup_till, complaints(message, resolution)')
    .eq('customer_id', claims!.claims.sub).order('created_at', { ascending: false }).limit(50)
  if (error) throw new Error(error.message)

  return (
    <>
      <Header />
      {orders.some((order) => order.status === 'reserved') && <Refresher />}
      <main>
        <h1>My bags</h1>
        {orders.length === 0 && <p className="note">You have not reserved anything yet. <Link className="link" href="/tonight">See tonight&apos;s food</Link></p>}
        <div className="cards">
          {orders.map((order) => {
            const complaint = [order.complaints].flat()[0] as { message: string; resolution: string | null } | undefined
            const waiting = order.status === 'reserved'
            return (
              <article className="panel" key={order.id}>
                <span className={`pill ${order.status}`}>{order.cancelled_by === 'support' ? 'Cancelled by Saanjh' : STATUS_LABEL[order.status]}</span>
                <h3>{order.title}{order.qty > 1 && ` × ${order.qty}`}</h3>
                <p className="muted">{order.shop_name}, {day(order.pickup_from)}, {clock(order.pickup_from)} to {clock(order.pickup_till)}</p>
                {waiting && <p className="code" aria-label="Pickup code">{order.pickup_code}</p>}
                <p>{waiting ? `Pay ${rupees(order.total)} at the shop` : rupees(order.total)}</p>
                {waiting && new Date(order.pickup_till) > new Date() && (
                  <ActionForm action={cancelMyOrder} submit="Cancel" quiet hidden={{ order: order.id }} className="line" />
                )}
                {complaint ? (
                  <p className="note">{complaint.resolution ? `Our reply: ${complaint.resolution}` : 'Our team is looking into your problem.'}</p>
                ) : (
                  <details>
                    <summary>Report a problem</summary>
                    <ActionForm action={raiseComplaint} submit="Send" quiet hidden={{ order: order.id }} className="stack">
                      <label>What went wrong?<textarea name="message" rows={3} minLength={5} maxLength={1000} required /></label>
                    </ActionForm>
                  </details>
                )}
              </article>
            )
          })}
        </div>
      </main>
    </>
  )
}
