import { ActionForm } from '@/components/account/action-form'
import { requireShop } from '@/lib/access'
import { saveBagType } from '@/lib/actions'
import { PHOTOS } from '@/lib/photos'
import { createClient } from '@/lib/supabase/server'

type Bag = { id: string; title: string; description: string; veg: boolean; photo: string | null; menu_value: number; price: number; active: boolean }

function Fields({ bag }: { bag?: Bag }) {
  return (
    <>
      <label>Name<input name="title" required minLength={2} maxLength={80} defaultValue={bag?.title} /></label>
      <label>Type
        <select name="veg" defaultValue={String(bag?.veg ?? true)}><option value="true">Veg</option><option value="false">Non-veg</option></select>
      </label>
      <label>Menu value (₹)<input name="menu_value" type="number" inputMode="numeric" min={50} max={20000} required defaultValue={bag?.menu_value} /></label>
      <label>Your price (₹)<input name="price" type="number" inputMode="numeric" min={19} required defaultValue={bag?.price} /></label>
      <label>Picture
        <select name="photo" defaultValue={bag?.photo ?? ''}>
          <option value="">No picture</option>
          {Object.entries(PHOTOS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <label className="wide">What is inside<input name="description" maxLength={400} defaultValue={bag?.description} /></label>
      {bag && <label className="check wide"><input name="active" type="checkbox" defaultChecked={bag.active} />Staff can list this bag</label>}
    </>
  )
}

export default async function PricesPage({ params }: { params: Promise<{ shopId: string }> }) {
  const { shop } = await requireShop((await params).shopId, true)
  const supabase = await createClient()
  const { data: bags, error } = await supabase.from('bag_types')
    .select('id, title, description, veg, photo, menu_value, price, active').eq('shop_id', shop.id).order('created_at')
  if (error) throw new Error(error.message)
  return (
    <>
      <section>
        <h2>Your bags</h2>
        <p className="muted">Staff choose from these when they list food. A new price applies to the next listing, not to food already on sale.</p>
        {bags.map((bag) => (
          <div className="panel" key={bag.id}>
            <ActionForm action={saveBagType} submit="Save" quiet hidden={{ id: bag.id }} className="fields"><Fields bag={bag} /></ActionForm>
          </div>
        ))}
      </section>
      <section>
        <h2>Add a bag</h2>
        <ActionForm action={saveBagType} submit="Add" hidden={{ shop: shop.id }} className="fields" clearOnDone><Fields /></ActionForm>
      </section>
    </>
  )
}
