import { ActionForm } from '@/components/account/action-form'
import { requireShop } from '@/lib/access'
import { addShopMember, removeShopMember } from '@/lib/actions'
import { ROLE_LABEL, showPhone } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export default async function TeamPage({ params }: { params: Promise<{ shopId: string }> }) {
  const { access, shop } = await requireShop((await params).shopId, true)
  const supabase = await createClient()
  const { data: team, error } = await supabase.from('shop_members')
    .select('id, name, phone, role, user_id').eq('shop_id', shop.id).order('created_at')
  if (error) throw new Error(error.message)
  return (
    <>
      <section>
        <h2>Who can open this shop</h2>
        <p className="muted">Staff can list food and check pickup codes. Owners can also change prices, bank details and this list.</p>
        <div className="scroll"><table>
          <thead><tr><th>Name</th><th>Phone</th><th>Role</th><th>Logged in</th><th></th></tr></thead>
          <tbody>{team.map((person) => (
            <tr key={person.id}>
              <td>{person.name}</td><td>{showPhone(person.phone)}</td><td>{ROLE_LABEL[person.role]}</td>
              <td>{person.user_id ? 'Yes' : 'Not yet'}</td>
              <td>{person.phone === access.phone ? 'You' : <ActionForm action={removeShopMember} submit="Remove" quiet hidden={{ member: person.id }} />}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </section>
      <section>
        <h2>Add someone</h2>
        <ActionForm action={addShopMember} submit="Add" hidden={{ shop: shop.id }} className="fields" clearOnDone>
          <label>Name<input name="name" required maxLength={80} /></label>
          <label>Mobile number<input name="phone" type="tel" inputMode="numeric" required /></label>
          <label>Role<select name="role"><option value="staff">Staff</option><option value="owner">Owner</option></select></label>
        </ActionForm>
      </section>
    </>
  )
}
