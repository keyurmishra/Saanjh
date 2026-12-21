import Link from 'next/link'
import { ActionForm } from '@/components/account/action-form'
import { requireAdmin } from '@/lib/access'
import { createShop } from '@/lib/actions'
import { STATUS_LABEL } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export default async function AdminShops() {
  const { role } = await requireAdmin()
  const supabase = await createClient()
  const { data: shops, error } = await supabase.from('shops').select('id, name, area, type, status').order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  const order = ['pending', 'suspended', 'approved']
  shops.sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status))
  return (
    <>
      <section>
        <h1>Shops</h1>
        <div className="scroll"><table>
          <thead><tr><th>Shop</th><th>Area</th><th>Type</th><th>Status</th></tr></thead>
          <tbody>{shops.map((shop) => (
            <tr key={shop.id}>
              <td>{role === 'support' ? shop.name : <Link href={`/admin/shops/${shop.id}`}>{shop.name}</Link>}</td>
              <td>{shop.area}</td><td>{shop.type}</td>
              <td><span className={`pill ${shop.status}`}>{STATUS_LABEL[shop.status]}</span></td>
            </tr>
          ))}</tbody>
        </table></div>
      </section>
      {role !== 'support' && (
        <section>
          <h2>Add a shop</h2>
          <p className="muted">For another branch of the same business, add it again with the same owner number.</p>
          <ActionForm action={createShop} submit="Add shop" className="fields" clearOnDone>
            <label>Shop name<input name="name" required minLength={2} maxLength={80} /></label>
            <label>Type
              <select name="type"><option value="bakery">Bakery</option><option value="cafe">Cafe</option><option value="restaurant">Restaurant</option><option value="other">Other</option></select>
            </label>
            <label>Area<input name="area" required minLength={2} maxLength={80} /></label>
            <label className="wide">Full address<input name="address" required minLength={5} maxLength={300} /></label>
            <label>FSSAI number<input name="fssai_no" inputMode="numeric" pattern="[0-9]{14}" title="14 digits" required /></label>
            <label>Owner&apos;s name<input name="owner_name" required maxLength={80} /></label>
            <label>Owner&apos;s mobile<input name="owner_phone" type="tel" inputMode="numeric" required /></label>
          </ActionForm>
        </section>
      )}
    </>
  )
}
