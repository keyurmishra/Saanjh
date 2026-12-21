import { redirect } from 'next/navigation'
import { getAccess } from '@/lib/access'

export default async function ShopIndex() {
  const access = await getAccess()
  redirect(access?.shops.length ? `/shop/${access.shops[0].id}` : '/shop/login')
}
