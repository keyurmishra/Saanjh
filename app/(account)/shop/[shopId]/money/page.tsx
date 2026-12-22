import { ActionForm } from '@/components/account/action-form'
import { requireShop } from '@/lib/access'
import { saveBankDetails } from '@/lib/actions'
import { COMMISSION_ON } from '@/lib/features'
import { day, rupees } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export default async function MoneyPage({ params }: { params: Promise<{ shopId: string }> }) {
  const { shop } = await requireShop((await params).shopId, true)
  const supabase = await createClient()
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString()
  const [sales, terms, payouts, bank] = await Promise.all([
    supabase.from('order_commissions').select('commission, shop_amount, orders!inner(status, closed_at)')
      .eq('shop_id', shop.id).eq('orders.status', 'picked_up').gte('orders.closed_at', since),
    supabase.from('shop_terms').select('commission_rate').eq('shop_id', shop.id).single(),
    supabase.from('payouts').select('id, period_start, period_end, amount, reference').eq('shop_id', shop.id)
      .order('period_end', { ascending: false }).limit(12),
    supabase.from('shop_bank_details').select('pan, account_name, account_number, ifsc, verified_at').eq('shop_id', shop.id).maybeSingle(),
  ])
  const failed = [sales, terms, payouts, bank].find((r) => r.error)
  if (failed) throw new Error(failed.error!.message)
  const commission = sales.data!.reduce((sum, row) => sum + row.commission, 0)
  const yours = sales.data!.reduce((sum, row) => sum + row.shop_amount, 0)

  return (
    <>
      <section>
        <h2>Last 30 days</h2>
        <div className="stats">
          <div><b>{sales.data!.length}</b>orders picked up</div>
          <div><b>{rupees(yours + commission)}</b>paid by customers</div>
          {COMMISSION_ON && <div><b>{rupees(commission)}</b>Saanjh commission</div>}
          {COMMISSION_ON && <div><b>{rupees(yours)}</b>your share</div>}
        </div>
        <p className="muted">Customers pay you at the counter.{COMMISSION_ON && ` Your commission rate is ${Number(terms.data!.commission_rate)}%.`}</p>
      </section>
      {COMMISSION_ON && payouts.data!.length > 0 && (
        <section>
          <h2>Payouts</h2>
          <div className="scroll"><table>
            <thead><tr><th>Period</th><th>Amount</th><th>Reference</th></tr></thead>
            <tbody>{payouts.data!.map((payout) => (
              <tr key={payout.id}><td>{day(payout.period_start)} to {day(payout.period_end)}</td><td>{rupees(payout.amount)}</td><td>{payout.reference}</td></tr>
            ))}</tbody>
          </table></div>
        </section>
      )}
      <section>
        <h2>PAN and bank account</h2>
        <p className="muted">{!bank.data ? 'Needed before your shop can open.' : bank.data.verified_at ? 'Checked by the Saanjh team.' : 'Waiting for the Saanjh team to check.'} Your staff and other shops cannot see this.</p>
        <ActionForm action={saveBankDetails} submit="Save" hidden={{ shop: shop.id }} className="fields">
          <label>PAN<input name="pan" required pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]" title="Like ABCDE1234F" maxLength={10} defaultValue={bank.data?.pan} /></label>
          <label>Account holder name<input name="account_name" required minLength={2} maxLength={120} defaultValue={bank.data?.account_name} /></label>
          <label>Account number<input name="account_number" inputMode="numeric" required pattern="[0-9]{9,18}" title="9 to 18 digits" defaultValue={bank.data?.account_number} /></label>
          <label>IFSC<input name="ifsc" required pattern="[A-Za-z]{4}0[A-Za-z0-9]{6}" title="11 characters, on your cheque book" maxLength={11} defaultValue={bank.data?.ifsc} /></label>
        </ActionForm>
      </section>
    </>
  )
}
