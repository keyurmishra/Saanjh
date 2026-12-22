import { notFound } from 'next/navigation'
import { ActionForm } from '@/components/account/action-form'
import { requireAdmin } from '@/lib/access'
import { recordPayout, setCommission, setShopStatus } from '@/lib/actions'
import { COMMISSION_ON } from '@/lib/features'
import { ROLE_LABEL, showPhone, STATUS_LABEL } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export default async function AdminShop({ params }: { params: Promise<{ id: string }> }) {
  const { role } = await requireAdmin('super_admin', 'operations')
  const { id } = await params
  const supabase = await createClient()
  const { data: shop } = await supabase.from('shops').select('id, name, area, address, type, fssai_no, status').eq('id', id).maybeSingle()
  if (!shop) notFound()
  const [bank, terms, team] = await Promise.all([
    supabase.from('shop_bank_details').select('pan, account_name, account_number, ifsc, verified_at').eq('shop_id', id).maybeSingle(),
    supabase.from('shop_terms').select('commission_rate').eq('shop_id', id).single(),
    supabase.from('shop_members').select('id, name, phone, role').eq('shop_id', id).order('created_at'),
  ])
  const failed = [bank, terms, team].find((r) => r.error)
  if (failed) throw new Error(failed.error!.message)
  const needsCheck = shop.status !== 'approved' || !bank.data?.verified_at

  return (
    <>
      <section>
        <span className={`pill ${shop.status}`}>{STATUS_LABEL[shop.status]}</span>
        <h1>{shop.name}</h1>
        <p className="muted">{shop.address}</p>
      </section>
      <section>
        <h2>Check before approving</h2>
        <dl>
          <dt>FSSAI</dt><dd>{shop.fssai_no}</dd>
          {bank.data ? (
            <>
              <dt>PAN</dt><dd>{bank.data.pan}</dd>
              <dt>Account</dt><dd>{bank.data.account_name}, {bank.data.account_number}</dd>
              <dt>IFSC</dt><dd>{bank.data.ifsc}</dd>
            </>
          ) : <><dt>PAN, bank</dt><dd>The owner has not added these yet.</dd></>}
          {COMMISSION_ON && <><dt>Commission</dt><dd>{Number(terms.data!.commission_rate)}%</dd></>}
          {team.data!.map((person) => <div key={person.id} style={{ display: 'contents' }}><dt>{ROLE_LABEL[person.role]}</dt><dd>{person.name}, {showPhone(person.phone)}</dd></div>)}
        </dl>
        {shop.status === 'approved' && bank.data && !bank.data.verified_at && <p className="note">The owner changed the bank details after the last check. Call them before you confirm.</p>}
        {needsCheck && (
          <ActionForm action={setShopStatus} hidden={{ shop: shop.id, status: 'approved' }} className="line"
            submit={shop.status === 'approved' ? 'Confirm new details' : 'Approve shop'} />
        )}
        {shop.status !== 'suspended' && (
          <ActionForm action={setShopStatus} submit="Suspend shop" quiet hidden={{ shop: shop.id, status: 'suspended' }} className="line">
            <label>Reason for suspending<input name="reason" required minLength={3} /></label>
          </ActionForm>
        )}
      </section>
      {COMMISSION_ON && role === 'super_admin' && (
        <section>
          <h2>Commission and payouts</h2>
          <ActionForm action={setCommission} submit="Save rate" quiet hidden={{ shop: shop.id }} className="line">
            <label>Commission (%)<input name="rate" type="number" min={0} max={50} step="0.5" required defaultValue={Number(terms.data!.commission_rate)} /></label>
          </ActionForm>
          <ActionForm action={recordPayout} submit="Record payout" quiet hidden={{ shop: shop.id }} className="fields" clearOnDone>
            <label>From<input name="start" type="date" required /></label>
            <label>To<input name="end" type="date" required /></label>
            <label>Amount (₹)<input name="amount" type="number" min={1} required /></label>
            <label>Bank reference<input name="reference" required minLength={3} maxLength={80} /></label>
          </ActionForm>
          <p className="muted">This only writes down a payment you already made. It does not move money.</p>
        </section>
      )}
    </>
  )
}
