import { ActionForm } from '@/components/account/action-form'
import { requireAdmin } from '@/lib/access'
import { resolveComplaint, supportCancelOrder } from '@/lib/actions'
import { clock, day, rupees, showPhone, STATUS_LABEL } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export default async function AdminOrders() {
  const { role } = await requireAdmin()
  const canHelp = role !== 'operations'
  const supabase = await createClient()
  const [complaints, orders] = await Promise.all([
    supabase.from('complaints').select('id, message, created_at, customer_id, orders(title, shop_name, total)')
      .is('resolved_at', null).order('created_at').limit(50),
    supabase.from('orders').select('id, title, shop_name, customer_first_name, customer_id, qty, total, status, created_at')
      .order('created_at', { ascending: false }).limit(50),
  ])
  const failed = [complaints, orders].find((r) => r.error)
  if (failed) throw new Error(failed.error!.message)
  const ids = [...new Set([...complaints.data!, ...orders.data!].map((row) => row.customer_id).filter(Boolean))]
  const { data: people } = await supabase.from('profiles').select('id, phone').in('id', ids)
  const phone = new Map(people?.map((person) => [person.id, showPhone(person.phone)]))

  return (
    <>
      <section>
        <h1>Complaints</h1>
        {complaints.data!.length === 0 && <p className="muted">Nothing is open.</p>}
        <div className="cards">
          {complaints.data!.map((item) => {
            const order = [item.orders].flat()[0]
            return (
              <article className="panel" key={item.id}>
                <h3>{order?.shop_name}</h3>
                <p className="muted">{order?.title}, {rupees(order?.total ?? 0)}, {day(item.created_at)}</p>
                <p>{item.message}</p>
                <p className="muted">Customer: {phone.get(item.customer_id) ?? 'account deleted'}</p>
                {canHelp && (
                  <ActionForm action={resolveComplaint} submit="Settle" quiet hidden={{ complaint: item.id }} className="stack">
                    <label>Reply the customer will see<textarea name="resolution" rows={2} required minLength={2} maxLength={1000} /></label>
                  </ActionForm>
                )}
              </article>
            )
          })}
        </div>
      </section>
      <section>
        <h2>Latest orders</h2>
        <div className="scroll"><table>
          <thead><tr><th>When</th><th>Shop</th><th>Customer</th><th>Order</th><th>Status</th>{canHelp && <th></th>}</tr></thead>
          <tbody>{orders.data!.map((order) => (
            <tr key={order.id}>
              <td>{day(order.created_at)}, {clock(order.created_at)}</td><td>{order.shop_name}</td>
              <td>{order.customer_first_name}<br /><span className="muted">{phone.get(order.customer_id)}</span></td>
              <td>{order.title}{order.qty > 1 && ` × ${order.qty}`}, {rupees(order.total)}</td>
              <td><span className={`pill ${order.status}`}>{STATUS_LABEL[order.status]}</span></td>
              {canHelp && <td>{order.status === 'reserved' && (
                <details><summary>Cancel</summary>
                  <ActionForm action={supportCancelOrder} submit="Cancel order" quiet hidden={{ order: order.id }} className="stack">
                    <label>Reason<input name="reason" required minLength={3} /></label>
                  </ActionForm>
                </details>
              )}</td>}
            </tr>
          ))}</tbody>
        </table></div>
      </section>
    </>
  )
}
