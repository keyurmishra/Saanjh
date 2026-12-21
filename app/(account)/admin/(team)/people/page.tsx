import { ActionForm } from '@/components/account/action-form'
import { requireAdmin } from '@/lib/access'
import { addAdmin, removeAdmin } from '@/lib/actions'
import { clock, day, ROLE_LABEL, showPhone } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export default async function AdminPeople() {
  const { access } = await requireAdmin('super_admin')
  const supabase = await createClient()
  const [admins, log] = await Promise.all([
    supabase.from('admins').select('id, name, phone, role').order('created_at'),
    supabase.from('admin_log').select('id, admin_name, action, details, created_at, shops(name)').order('id', { ascending: false }).limit(50),
  ])
  const failed = [admins, log].find((r) => r.error)
  if (failed) throw new Error(failed.error!.message)
  return (
    <>
      <section>
        <h1>Team</h1>
        <div className="scroll"><table>
          <thead><tr><th>Name</th><th>Phone</th><th>Role</th><th></th></tr></thead>
          <tbody>{admins.data!.map((person) => (
            <tr key={person.id}>
              <td>{person.name}</td><td>{showPhone(person.phone)}</td><td>{ROLE_LABEL[person.role]}</td>
              <td>{person.phone === access.phone ? 'You' : <ActionForm action={removeAdmin} submit="Remove" quiet hidden={{ admin: person.id }} />}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </section>
      <section>
        <h2>Add an admin</h2>
        <p className="muted">Operations approves and suspends shops. Support handles complaints and cancellations and never sees bank details. Super admin can do everything, including this page.</p>
        <ActionForm action={addAdmin} submit="Add" className="fields" clearOnDone>
          <label>Name<input name="name" required maxLength={80} /></label>
          <label>Mobile number<input name="phone" type="tel" inputMode="numeric" required /></label>
          <label>Role<select name="role"><option value="support">Support</option><option value="operations">Operations</option><option value="super_admin">Super admin</option></select></label>
        </ActionForm>
      </section>
      <section>
        <h2>What admins did</h2>
        <div className="scroll"><table>
          <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Shop</th><th>Details</th></tr></thead>
          <tbody>{log.data!.map((entry) => (
            <tr key={entry.id}>
              <td>{day(entry.created_at)}, {clock(entry.created_at)}</td><td>{entry.admin_name}</td>
              <td>{entry.action.replaceAll('_', ' ')}</td><td>{([entry.shops].flat()[0] as { name: string } | undefined)?.name}</td>
              <td>{Object.entries(entry.details as Record<string, unknown>).map(([key, value]) => `${key}: ${value}`).join(', ')}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </section>
    </>
  )
}
